import * as cheerio from 'cheerio';
import type { CheerioAPI } from 'cheerio';
import type { AdvertiserType, HeatingType } from '@/domain/apartment';

export interface ListingData {
  title?: string;
  description?: string;
  images: string[];
  price?: number;
  currency?: string;
  district?: string;
  street?: string;
  lat?: number;
  lng?: number;
  adminFee?: number;
  mediaFee?: number;
  electricityFee?: number;
  gasFee?: number;
  utilitiesNote?: string;
  deposit?: number;
  commissionFee?: number;
  commissionNote?: string;
  totalMonthly?: number;
  areaM2?: number;
  rooms?: number;
  floor?: number;
  totalFloors?: number;
  heating?: HeatingType;
  availableFrom?: string;
  advertiserType?: AdvertiserType;
  contact?: string;
  elevator?: boolean;
  petsAllowed?: boolean;
  kidsAllowed?: boolean;
  furnished?: boolean;
  balcony?: boolean;
  garden?: boolean;
  cellar?: boolean;
  parking?: boolean;
  duplex?: boolean;
}

const isHttp = (s: unknown): s is string => typeof s === 'string' && s.startsWith('http');

function parseJson<T>(text: string): T | null {
  try {
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}

function parseIntSafe(raw?: string): number | undefined {
  if (!raw) return undefined;
  const m = raw.replace(/\s+/g, '').match(/(\d+)/);
  return m ? parseInt(m[1], 10) : undefined;
}

function parseFloatSafe(raw?: string): number | undefined {
  if (!raw) return undefined;
  const m = raw.replace(/\s+/g, '').match(/(\d+(?:[.,]\d+)?)/);
  return m ? parseFloat(m[1].replace(',', '.')) : undefined;
}

/** Converts HTML description to readable plain text while preserving paragraphs and bullet points. */
function htmlToReadableText(raw: string): string {
  const withBreaks = raw
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|h[1-6])>/gi, '\n\n')
    .replace(/<li[^>]*>/gi, '\n• ')
    .replace(/<\/li>/gi, '');

  return cheerio
    .load(withBreaks)
    .text()
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** Generic OpenGraph tags — works on most listing sites. */
function fromOpenGraph($: CheerioAPI): Partial<ListingData> {
  const meta = (p: string) => $(`meta[property="${p}"]`).attr('content')?.trim();
  return {
    title: meta('og:title') || $('title').text().trim() || undefined,
    description: meta('og:description'),
    images: $('meta[property="og:image"]')
      .map((_, el) => $(el).attr('content')?.trim())
      .get()
      .filter(isHttp),
  };
}

type JsonLd = {
  description?: string;
  image?: unknown[];
  geo?: { latitude?: number; longitude?: number };
};

function fromJsonLd($: CheerioAPI): Partial<ListingData> {
  const out: Partial<ListingData> = { images: [] };
  $('script[type="application/ld+json"]').each((_, el) => {
    const data = parseJson<JsonLd | JsonLd[]>($(el).text());
    for (const item of [data ?? []].flat()) {
      if (item.description && item.description.length > (out.description?.length ?? 0)) {
        out.description = item.description;
      }
      const imgs = Array.isArray(item.image) ? item.image : item.image ? [item.image] : [];
      out.images!.push(...imgs.filter(isHttp));
      const lat = Number(item.geo?.latitude);
      const lng = Number(item.geo?.longitude);
      if (Number.isFinite(lat) && Number.isFinite(lng) && lat !== 0 && lng !== 0) {
        out.lat = lat;
        out.lng = lng;
      }
    }
  });
  return out;
}

/** OLX DOM: preserves real <br>/<p> description formatting and extracts parameter chips. */
function fromOlxDom($: CheerioAPI): Partial<ListingData> {
  const out: Partial<ListingData> = {};

  const descEl = $('[data-cy="ad_description"] > div, [data-cy="ad_description"] div').last();
  const descHtml = descEl.html();
  if (descHtml) {
    const cleaned = htmlToReadableText(descHtml);
    if (cleaned.length > 20) {
      out.description = cleaned;
    }
  }

  // OLX parameter chips (e.g. "Prywatne", "Winda: Tak", "Czynsz (dodatkowo): 1000 zł")
  const chips: string[] = [];
  $('ul li p, [data-testid="ad-parameters-container"] p').each((_, el) => {
    const txt = $(el).text().trim();
    if (txt) chips.push(txt);
  });

  for (const chip of chips) {
    const lower = chip.toLowerCase();
    if (lower === 'prywatne') out.advertiserType = 'private';
    else if (lower === 'firmowe') out.advertiserType = 'agency';
    else if (lower.startsWith('czynsz')) out.adminFee = parseIntSafe(chip);
    else if (lower.startsWith('powierzchnia')) out.areaM2 = parseFloatSafe(chip);
    else if (lower.startsWith('liczba pokoi')) out.rooms = parseIntSafe(chip);
    else if (lower.startsWith('poziom')) {
      out.floor = lower.includes('parter') ? 0 : parseIntSafe(chip);
    } else if (lower.startsWith('winda')) {
      out.elevator = lower.includes('tak') ? true : lower.includes('nie') ? false : undefined;
    } else if (lower.startsWith('zwierzęta') || lower.startsWith('zwierzeta')) {
      out.petsAllowed = lower.includes('tak') ? true : lower.includes('nie') ? false : undefined;
    } else if (lower.startsWith('umeblowane')) {
      out.furnished = lower.includes('tak') ? true : lower.includes('nie') ? false : undefined;
    }
  }

  return out;
}

type OtodomChar = { key?: string; value?: string; localizedValue?: string };
type OtodomAd = {
  description?: string;
  advertiserType?: string;
  images?: { large?: string; medium?: string }[];
  location?: { coordinates?: { latitude?: number; longitude?: number } };
  characteristics?: OtodomChar[];
};

function mapOtodomHeating(val?: string): HeatingType | undefined {
  if (!val) return undefined;
  const v = val.toLowerCase();
  if (v.includes('urban') || v.includes('miejsk')) return 'district';
  if (v.includes('gas') || v.includes('gaz')) return 'gas';
  if (v.includes('electr') || v.includes('elektr')) return 'electric';
  return 'other';
}

/** Otodom embeds the full ad and characteristics in Next.js page data. */
function fromOtodomNextData($: CheerioAPI): Partial<ListingData> {
  const rawNextData = $('#__NEXT_DATA__').text();
  if (!rawNextData) return {};

  const data = parseJson<{ props?: { pageProps?: { ad?: OtodomAd } } }>(rawNextData);
  const ad = data?.props?.pageProps?.ad;

  const coords = ad?.location?.coordinates;
  const images = (ad?.images ?? []).map((i) => i.large ?? i.medium).filter(isHttp);

  // Check Otodom mosaic gallery DOM if present
  if (images.length <= 1) {
    $('[data-cy^="mosaic-gallery-image-"]').each((_, el) => {
      const src = $(el).siblings('source').attr('srcset')?.trim() || $(el).attr('src')?.trim();
      if (isHttp(src)) images.push(src);
    });
  }

  // Fallback: extract CDN image URLs ONLY from this `ad` object (excludes agency/owner/similarAds)
  if (images.length <= 1 && ad) {
    const cleanAd = { ...(ad as Record<string, unknown>) };
    delete cleanAd.agency;
    delete cleanAd.owner;
    delete cleanAd.similarAds;
    const adJson = JSON.stringify(cleanAd);
    const matches = adJson.match(/https:\/\/[^"\\]+olxcdn\.com\/v1\/files\/[^"\\]+/g) ?? [];
    for (const m of matches) {
      if (!m.includes(';s=200x') && !m.includes(';s=100x')) {
        images.push(m);
      }
    }
  }

  const out: Partial<ListingData> = {
    description: ad?.description ? htmlToReadableText(ad.description) : undefined,
    images,
    lat: Number.isFinite(Number(coords?.latitude)) ? Number(coords?.latitude) : undefined,
    lng: Number.isFinite(Number(coords?.longitude)) ? Number(coords?.longitude) : undefined,
    advertiserType:
      ad?.advertiserType === 'private'
        ? 'private'
        : ad?.advertiserType === 'agency'
          ? 'agency'
          : undefined,
  };

  for (const c of ad?.characteristics ?? []) {
    const key = c.key;
    const val = c.value;
    if (!key || !val) continue;

    if (key === 'rent') out.adminFee = parseIntSafe(val);
    else if (key === 'deposit') out.deposit = parseIntSafe(val);
    else if (key === 'm') out.areaM2 = parseFloatSafe(val);
    else if (key === 'rooms_num') out.rooms = parseIntSafe(val);
    else if (key === 'floor_no') {
      out.floor = val.includes('ground') ? 0 : parseIntSafe(val);
    } else if (key === 'building_floors_num') out.totalFloors = parseIntSafe(val);
    else if (key === 'heating') out.heating = mapOtodomHeating(val);
    else if (key === 'free_from') out.availableFrom = val;
    else if (key === 'lift') out.elevator = val === 'y' || val === 'yes' || val === 'true';
    else if (key === 'furniture') out.furnished = val === 'y' || val === 'yes' || val === 'true';
    else if (key === 'balcony') out.balcony = true;
    else if (key === 'garden') out.garden = true;
    else if (key === 'basement') out.cellar = true;
    else if (key === 'garage') out.parking = true;
  }

  return out;
}

/** Normalizes OLX/Otodom image URLs by stripping size suffixes (;s=...) and query params for dedup. */
function imageKey(url: string): string {
  return url.split('?')[0].replace(/;s=\d+x\d+.*$/i, '');
}

function isSmallThumb(url: string): boolean {
  const m = url.match(/;s=(\d+)x(\d+)/i);
  return m ? parseInt(m[1], 10) < 400 : false;
}

/** Later extractors override earlier ones; images are merged and de-duplicated by base URL. */
export function extractListing(html: string, maxImages: number): ListingData {
  const $ = cheerio.load(html);
  const parts = [fromOpenGraph($), fromJsonLd($), fromOlxDom($), fromOtodomNextData($)];

  const merged: ListingData = { images: [] };
  const byKey = new Map<string, string>();

  for (const p of parts) {
    for (const [k, v] of Object.entries(p)) {
      if (k === 'images' || v === undefined) continue;
      (merged as unknown as Record<string, unknown>)[k] = v;
    }
    for (const img of p.images ?? []) {
      if (!isSmallThumb(img)) byKey.set(imageKey(img), img);
    }
  }

  merged.images = [...byKey.values()].slice(0, maxImages);
  return merged;
}
