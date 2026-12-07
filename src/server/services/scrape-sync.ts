import type { Apartment, ApartmentPatch } from '../../domain/apartment.ts';
import type { ScrapedListing } from '../scraper/scrape-listing.ts';

export interface ScrapeSyncDeps {
  repo: {
    findById(id: string): Promise<Apartment | null>;
    update(id: string, patch: ApartmentPatch): Promise<Apartment | null>;
    updateIfVersion(
      id: string,
      expectedVersion: number,
      patch: ApartmentPatch,
    ): Promise<Apartment | null>;
  };
  scrapeListing(url: string, apartmentId?: string): Promise<ScrapedListing>;
  geocodeAddress(address: {
    street?: string | null;
    district?: string | null;
  }): Promise<{ lat: number; lng: number } | null>;
  removeCachedImages(paths: string[]): Promise<void>;
}

function buildScrapeSuccessPatch(
  s: ScrapedListing,
  apt: Apartment,
  geocoded: { lat: number; lng: number } | null,
  now: string,
): ApartmentPatch {
  const nextImages = s.localImages.length ? s.localImages : apt.images;
  return {
    title: s.title ?? apt.title,
    description: s.description ?? apt.description,
    rawContent: s.rawContent,
    price: s.price ?? apt.price,
    currency: s.currency ?? apt.currency,
    district: s.district ?? apt.district,
    street: s.street ?? apt.street,
    images: nextImages,
    remoteImages: s.images.length ? s.images : apt.remoteImages,
    lat: s.lat ?? geocoded?.lat ?? apt.lat,
    lng: s.lng ?? geocoded?.lng ?? apt.lng,
    adminFee: s.adminFee ?? apt.adminFee,
    mediaFee: s.mediaFee ?? apt.mediaFee,
    electricityFee: s.electricityFee ?? apt.electricityFee,
    gasFee: s.gasFee ?? apt.gasFee,
    utilitiesNote: s.utilitiesNote ?? apt.utilitiesNote,
    deposit: s.deposit ?? apt.deposit,
    commissionFee: s.commissionFee ?? apt.commissionFee,
    commissionNote: s.commissionNote ?? apt.commissionNote,
    totalMonthly: s.totalMonthly ?? apt.totalMonthly,
    areaM2: s.areaM2 ?? apt.areaM2,
    rooms: s.rooms ?? apt.rooms,
    floor: s.floor ?? apt.floor,
    totalFloors: s.totalFloors ?? apt.totalFloors,
    heating: s.heating ?? apt.heating,
    availableFrom: s.availableFrom ?? apt.availableFrom,
    advertiserType: s.advertiserType ?? apt.advertiserType,
    contact: s.contact ?? apt.contact,
    elevator: s.elevator ?? apt.elevator,
    petsAllowed: s.petsAllowed ?? apt.petsAllowed,
    kidsAllowed: s.kidsAllowed ?? apt.kidsAllowed,
    furnished: s.furnished ?? apt.furnished,
    balcony: s.balcony ?? apt.balcony,
    garden: s.garden ?? apt.garden,
    cellar: s.cellar ?? apt.cellar,
    parking: s.parking ?? apt.parking,
    duplex: s.duplex ?? apt.duplex,
    scrapeStatus: 'success',
    scrapeError: null,
    lastScrapedAt: now,
  };
}

/**
 * Runs a listing scrape and persists scraper-owned fields.
 * If a concurrent user edit bumps `version` mid-scrape, re-reads the latest row
 * and retries so scraped data is preserved and `scrapeStatus` never stays stuck at `pending`.
 */
export async function runScrapeSync(
  id: string,
  deps: ScrapeSyncDeps,
): Promise<Apartment | null> {
  const apt = await deps.repo.findById(id);
  if (!apt) return null;
  const now = new Date().toISOString();

  try {
    const s = await deps.scrapeListing(apt.url, apt.id);
    const geocoded =
      s.lat == null || s.lng == null
        ? await deps.geocodeAddress({
            street: s.street ?? apt.street,
            district: s.district ?? apt.district,
          })
        : null;

    let baseApt = apt;
    let updated = await deps.repo.updateIfVersion(
      id,
      baseApt.version,
      buildScrapeSuccessPatch(s, baseApt, geocoded, now),
    );

    if (!updated) {
      const latest = await deps.repo.findById(id);
      if (!latest) return null;
      baseApt = latest;
      const retryPatch = buildScrapeSuccessPatch(s, baseApt, geocoded, now);
      updated =
        (await deps.repo.updateIfVersion(id, baseApt.version, retryPatch)) ??
        (await deps.repo.update(id, retryPatch));
    }

    if (updated && s.localImages.length > 0) {
      const keep = new Set(updated.images);
      const obsolete = baseApt.images.filter((p) => !keep.has(p));
      await deps.removeCachedImages(obsolete);
    }

    return updated;
  } catch (err) {
    return deps.repo.update(id, {
      scrapeStatus: 'failed',
      scrapeError: err instanceof Error ? err.message : String(err),
      lastScrapedAt: now,
    });
  }
}
