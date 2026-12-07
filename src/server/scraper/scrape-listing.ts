import 'server-only';
import { env } from '@/config/env';
import { scraperConfig } from '@/config/scraper.config';
import { extractListingWithAi } from './extract-listing-ai';
import { extractListing, type ListingData } from './extract-listing';
import { fetchHtml, fetchListingContent } from './http';
import { cacheImages } from './image-cache';
import { stripHtmlNoise } from './strip-html';

export type ScrapedListing = ListingData & {
  localImages: string[];
  rawContent: string;
};

export async function scrapeListing(url: string, apartmentId?: string): Promise<ScrapedListing> {
  if (!env.geminiApiKey) {
    const html = await fetchHtml(url);
    const data = extractListing(html, scraperConfig.maxImages);
    const localImages = await cacheImages(data.images, apartmentId);
    return { ...data, localImages, rawContent: stripHtmlNoise(html) };
  }

  const fetched = await fetchListingContent(url);

  let data: ListingData;
  try {
    data = await extractListingWithAi(fetched.content, scraperConfig.maxImages);
  } catch (err) {
    // Fall back to classic HTML extractor if Gemini is unavailable (e.g. 503)
    try {
      const html = fetched.rawHtml ?? (await fetchHtml(url));
      data = extractListing(html, scraperConfig.maxImages);
    } catch {
      throw err;
    }
  }

  const localImages = await cacheImages(data.images, apartmentId);
  return { ...data, localImages, rawContent: fetched.content };
}
