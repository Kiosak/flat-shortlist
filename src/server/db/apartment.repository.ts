import 'server-only';
import type { Apartment as PrismaApartment } from '@prisma/client';
import type {
  AdvertiserType,
  Apartment,
  ApartmentDraft,
  ApartmentPatch,
  ApartmentStatus,
  ApartmentSummary,
  HeatingType,
  ListingSource,
  ScrapeStatus,
} from '@/domain/apartment';
import { prisma } from './client';

function toDomain(
  row: Omit<PrismaApartment, 'rawContent' | 'description'> & {
    rawContent?: string | null;
    description?: string | null;
  },
): Apartment {
  return {
    ...row,
    description: row.description ?? null,
    rawContent: row.rawContent ?? null,
    source: row.source as ListingSource,
    heating: row.heating as HeatingType | null,
    advertiserType: row.advertiserType as AdvertiserType | null,
    scrapeStatus: row.scrapeStatus as ScrapeStatus,
    status: row.status as ApartmentStatus,
    lastScrapedAt: row.lastScrapedAt ? row.lastScrapedAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function toPatchData(patch: ApartmentPatch) {
  return {
    ...patch,
    lastScrapedAt:
      patch.lastScrapedAt === undefined
        ? undefined
        : patch.lastScrapedAt
          ? new Date(patch.lastScrapedAt)
          : null,
  };
}

export const apartmentRepository = {
  async findAll(): Promise<Apartment[]> {
    const rows = await prisma.apartment.findMany({
      omit: { rawContent: true, description: true },
      orderBy: [{ isTop: 'desc' }, { createdAt: 'desc' }],
    });
    return rows.map(toDomain);
  },

  async findAllSummaries(): Promise<ApartmentSummary[]> {
    return prisma.apartment.findMany({
      select: {
        id: true,
        url: true,
        title: true,
        district: true,
        street: true,
        lat: true,
        lng: true,
      },
      orderBy: [{ isTop: 'desc' }, { createdAt: 'desc' }],
    });
  },

  async findById(id: string): Promise<Apartment | null> {
    const row = await prisma.apartment.findUnique({ where: { id } });
    return row ? toDomain(row) : null;
  },

  async upsert(draft: ApartmentDraft): Promise<Apartment> {
    const { url, ...rest } = draft;
    const row = await prisma.apartment.upsert({
      where: { url },
      create: {
        ...draft,
        lastScrapedAt: draft.lastScrapedAt ? new Date(draft.lastScrapedAt) : undefined,
      },
      update: {
        ...rest,
        scrapeStatus: draft.scrapeStatus === 'pending' ? 'pending' : undefined,
        lastScrapedAt: draft.lastScrapedAt ? new Date(draft.lastScrapedAt) : undefined,
        version: { increment: 1 },
      },
    });
    return toDomain(row);
  },

  async update(id: string, patch: ApartmentPatch): Promise<Apartment | null> {
    try {
      const row = await prisma.apartment.update({
        where: { id },
        data: { ...toPatchData(patch), version: { increment: 1 } },
      });
      return toDomain(row);
    } catch (err) {
      if ((err as { code?: string }).code === 'P2025') return null;
      throw err;
    }
  },

  /** Optimistic-locking update: applies only if the row still has expectedVersion. */
  async updateIfVersion(
    id: string,
    expectedVersion: number,
    patch: ApartmentPatch,
  ): Promise<Apartment | null> {
    try {
      const row = await prisma.apartment.update({
        where: { id, version: expectedVersion },
        data: { ...toPatchData(patch), version: { increment: 1 } },
      });
      return toDomain(row);
    } catch (err) {
      if ((err as { code?: string }).code === 'P2025') return null;
      throw err;
    }
  },

  /**
   * Atomically transitions scrapeStatus to 'pending' if idle or if a previous
   * 'pending' run is stale (e.g., serverless timeout or crash).
   */
  async markPendingIfIdle(id: string, staleAfterMs = 2 * 60 * 1000): Promise<Apartment | null> {
    const staleBefore = new Date(Date.now() - staleAfterMs);
    try {
      const row = await prisma.apartment.update({
        where: {
          id,
          OR: [
            { scrapeStatus: { not: 'pending' } },
            { scrapeStatus: 'pending', updatedAt: { lt: staleBefore } },
          ],
        },
        data: { scrapeStatus: 'pending', scrapeError: null, version: { increment: 1 } },
      });
      return toDomain(row);
    } catch (err) {
      if ((err as { code?: string }).code === 'P2025') return null;
      throw err;
    }
  },

  async delete(id: string): Promise<boolean> {
    try {
      await prisma.apartment.delete({ where: { id } });
      return true;
    } catch (err) {
      if ((err as { code?: string }).code === 'P2025') return false;
      throw err;
    }
  },
};
