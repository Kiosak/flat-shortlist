import 'server-only';
import axios, { type AxiosResponse } from 'axios';
import { env } from '@/config/env';
import { scraperConfig as cfg } from '@/config/scraper.config';
import { assertSafeResolvedUrl } from '@/server/http/ssrf';
import { stripHtmlNoise } from './strip-html';

const BROWSER_HEADERS = {
  'User-Agent': cfg.userAgent,
  Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
  'Accept-Language': cfg.acceptLanguage,
};

const MAX_SAFE_REDIRECTS = 3;

async function getWithSafeRedirects<T>(
  url: string,
  config: Parameters<typeof axios.get<T>>[1],
): Promise<AxiosResponse<T>> {
  let current = url;
  for (let hop = 0; hop <= MAX_SAFE_REDIRECTS; hop++) {
    await assertSafeResolvedUrl(current);
    const res = await axios.get<T>(current, {
      ...config,
      maxRedirects: 0,
      validateStatus: () => true,
    });
    if (res.status >= 300 && res.status < 400 && typeof res.headers.location === 'string') {
      current = new URL(res.headers.location, current).toString();
      continue;
    }
    return res;
  }
  throw new Error('Too many redirects');
}

/** Direct HTTP HTML fetch used as fallback when Jina Reader is unavailable or skipped. */
export async function fetchHtml(url: string): Promise<string> {
  const res = await getWithSafeRedirects<string>(url, {
    headers: BROWSER_HEADERS,
    timeout: cfg.directTimeoutMs,
    responseType: 'text',
  });
  if (res.status < 200 || res.status >= 300 || typeof res.data !== 'string') {
    throw new Error(`Direct fetch failed (HTTP ${res.status})`);
  }
  if (cfg.blockMarkers.some((m) => res.data.includes(m))) {
    throw new Error('Direct fetch blocked by anti-bot protection');
  }
  return res.data;
}

/** Tries free Jina Reader API first (renders JS and returns clean Markdown). */
export async function fetchViaJina(url: string): Promise<string | null> {
  try {
    await assertSafeResolvedUrl(url);
    const res = await axios.get<string>(`https://r.jina.ai/${url}`, {
      headers: {
        Accept: 'text/markdown',
        'X-Return-Format': 'markdown',
        ...(env.jinaApiKey ? { Authorization: `Bearer ${env.jinaApiKey}` } : {}),
      },
      timeout: cfg.jinaTimeoutMs,
      responseType: 'text',
      validateStatus: (s) => s >= 200 && s < 300,
    });
    const text = typeof res.data === 'string' ? res.data.trim() : '';
    if (text.length < 100) return null;
    if (cfg.blockMarkers.some((m) => text.includes(m))) return null;
    return text;
  } catch {
    return null;
  }
}

export interface FetchedListingContent {
  content: string;
  rawHtml?: string;
}

/** Fetches listing via Jina Reader first, falling back to configured HTML providers. */
export async function fetchListingContent(url: string): Promise<FetchedListingContent> {
  const markdown = await fetchViaJina(url);
  if (markdown) {
    return { content: markdown };
  }
  const rawHtml = await fetchHtml(url);
  return {
    content: stripHtmlNoise(rawHtml),
    rawHtml,
  };
}

export async function fetchBinary(url: string): Promise<Buffer | null> {
  try {
    const res = await getWithSafeRedirects<ArrayBuffer>(url, {
      headers: { 'User-Agent': cfg.userAgent },
      timeout: cfg.imageTimeoutMs,
      responseType: 'arraybuffer',
    });
    if (res.status < 200 || res.status >= 300) return null;
    return Buffer.from(res.data);
  } catch {
    return null;
  }
}
