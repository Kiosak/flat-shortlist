import 'server-only';
import type { CalendarEvent as PrismaCalendarEvent, Prisma } from '@prisma/client';
import type { CalendarEvent, CalendarEventDraft, CalendarEventPatch } from '@/domain/calendar';
import { ValidationError } from '@/server/errors';
import { prisma } from './client';

function toDomain(row: PrismaCalendarEvent): CalendarEvent {
  return {
    ...row,
    startsAt: row.startsAt.toISOString(),
    endsAt: row.endsAt ? row.endsAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

async function createOne(
  tx: Prisma.TransactionClient,
  draft: CalendarEventDraft,
): Promise<CalendarEvent> {
  const data = {
    apartmentId: draft.apartmentId ?? null,
    title: draft.title,
    location: draft.location ?? null,
    lat: draft.lat ?? null,
    lng: draft.lng ?? null,
    startsAt: new Date(draft.startsAt),
    endsAt: draft.endsAt ? new Date(draft.endsAt) : null,
    notes: draft.notes ?? null,
    externalUid: draft.externalUid ?? null,
  };

  try {
    if (data.externalUid) {
      const row = await tx.calendarEvent.upsert({
        where: { externalUid: data.externalUid },
        create: data,
        update: {
          title: data.title,
          location: data.location,
          startsAt: data.startsAt,
          endsAt: data.endsAt,
          notes: data.notes,
          ...(draft.apartmentId !== undefined ? { apartmentId: data.apartmentId } : {}),
          ...(draft.lat !== undefined ? { lat: data.lat } : {}),
          ...(draft.lng !== undefined ? { lng: data.lng } : {}),
        },
      });
      return toDomain(row);
    }

    const row = await tx.calendarEvent.create({ data });
    return toDomain(row);
  } catch (err) {
    if ((err as { code?: string }).code === 'P2003') {
      throw new ValidationError('Referenced apartment not found');
    }
    throw err;
  }
}

export const calendarRepository = {
  async findAll(): Promise<CalendarEvent[]> {
    const rows = await prisma.calendarEvent.findMany({
      orderBy: [{ startsAt: 'asc' }],
    });
    return rows.map(toDomain);
  },

  async findByDateRange(from: Date, to: Date): Promise<CalendarEvent[]> {
    const rows = await prisma.calendarEvent.findMany({
      where: {
        startsAt: { gte: from, lt: to },
      },
      orderBy: [{ startsAt: 'asc' }],
    });
    return rows.map(toDomain);
  },

  async findByApartmentId(apartmentId: string): Promise<CalendarEvent[]> {
    const rows = await prisma.calendarEvent.findMany({
      where: { apartmentId },
      orderBy: [{ startsAt: 'asc' }],
    });
    return rows.map(toDomain);
  },

  async createManyAndLink(drafts: CalendarEventDraft[]): Promise<CalendarEvent[]> {
    return prisma.$transaction(async (tx) => {
      const created: CalendarEvent[] = [];
      for (const draft of drafts) {
        created.push(await createOne(tx, draft));
      }

      const linkedIds = [
        ...new Set(drafts.map((d) => d.apartmentId).filter((id): id is string => Boolean(id))),
      ];
      if (linkedIds.length > 0) {
        await tx.apartment.updateMany({
          where: { id: { in: linkedIds }, status: 'new' },
          data: { status: 'contacted', version: { increment: 1 } },
        });
      }

      return created;
    });
  },

  async update(id: string, patch: CalendarEventPatch): Promise<CalendarEvent | null> {
    try {
      const row = await prisma.calendarEvent.update({
        where: { id },
        data: {
          ...patch,
          startsAt: patch.startsAt === undefined ? undefined : new Date(patch.startsAt),
          endsAt:
            patch.endsAt === undefined ? undefined : patch.endsAt ? new Date(patch.endsAt) : null,
        },
      });
      return toDomain(row);
    } catch (err) {
      const code = (err as { code?: string }).code;
      if (code === 'P2025') return null;
      if (code === 'P2003') throw new ValidationError('Referenced apartment not found');
      throw err;
    }
  },

  async delete(id: string): Promise<boolean> {
    try {
      await prisma.calendarEvent.delete({ where: { id } });
      return true;
    } catch (err) {
      if ((err as { code?: string }).code === 'P2025') return false;
      throw err;
    }
  },
};
