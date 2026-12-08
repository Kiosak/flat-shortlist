import 'server-only';
import {
  detectSource,
  type Apartment,
  type ApartmentDraft,
  type ApartmentPatch,
  type ApartmentSummary,
} from '@/domain/apartment';
import { DEFAULT_MAP_CENTER } from '@/config/geo.config';
import type { CreateStructuredInput } from '@/server/http/apartment.validation';
import { apartmentRepository as repo } from '@/server/db/apartment.repository';
import { scrapeListing } from '@/server/scraper/scrape-listing';
import { geocodeAddress } from '@/server/scraper/geocode';
import { removeCachedImages } from '@/server/scraper/image-cache';
import { NotFoundError } from '@/server/errors';
import { runScrapeSync } from './scrape-sync';

async function getOrThrow(id: string): Promise<Apartment> {
  const apt = await repo.findById(id);
  if (!apt) throw new NotFoundError(`Apartment ${id} not found`);
  return apt;
}

export const apartmentService = {
  async list(): Promise<Apartment[]> {
    return repo.findAll();
  },

  async listSummaries(): Promise<ApartmentSummary[]> {
    return repo.findAllSummaries();
  },

  get: getOrThrow,

  async createStructured(input: CreateStructuredInput): Promise<Apartment> {
    const { url, rawNote, autoScrape, ...rest } = input;
    const draft: ApartmentDraft = {
      ...(rest as Partial<ApartmentDraft>),
      url,
      source: detectSource(url),
      rawNote: rawNote?.trim() || url,
      lat: (rest.lat as number | undefined) ?? DEFAULT_MAP_CENTER.lat,
      lng: (rest.lng as number | undefined) ?? DEFAULT_MAP_CENTER.lng,
      scrapeStatus: autoScrape ? 'pending' : 'success',
    };
    return repo.upsert(draft);
  },

  async update(id: string, patch: ApartmentPatch): Promise<Apartment> {
    const apt = await repo.update(id, patch);
    if (!apt) throw new NotFoundError(`Apartment ${id} not found`);
    return apt;
  },

  async remove(id: string): Promise<void> {
    const apt = await getOrThrow(id);
    await repo.delete(id);
    await removeCachedImages(apt.images);
  },

  async startScrape(id: string): Promise<{ apartment: Apartment; started: boolean }> {
    const updated = await repo.markPendingIfIdle(id);
    if (updated) return { apartment: updated, started: true };
    return { apartment: await getOrThrow(id), started: false };
  },

  /** Pulls title/description/photos/coords from the listing site. Failure is recorded, not thrown. */
  async scrape(id: string): Promise<Apartment | null> {
    return runScrapeSync(id, {
      repo,
      scrapeListing,
      geocodeAddress,
      removeCachedImages,
    });
  },
};
