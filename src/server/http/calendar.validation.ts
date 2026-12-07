import 'server-only';
import { z } from 'zod';
import type { CalendarEventDraft, CalendarEventPatch } from '@/domain/calendar';

const nullableStr = z.string().nullable();
const latSchema = z.number().min(-90).max(90).nullable();
const lngSchema = z.number().min(-180).max(180).nullable();

const hasValidTimeRange = (data: { startsAt?: string; endsAt?: string | null }) =>
  !data.startsAt || !data.endsAt || new Date(data.endsAt) >= new Date(data.startsAt);

const eventDraftSchema = z
  .object({
    apartmentId: nullableStr.optional(),
    title: z.string().trim().min(1).max(300),
    location: nullableStr.optional(),
    lat: latSchema.optional(),
    lng: lngSchema.optional(),
    startsAt: z.iso.datetime(),
    endsAt: z.iso.datetime().nullable().optional(),
    notes: nullableStr.optional(),
    externalUid: nullableStr.optional(),
  })
  .strict()
  .refine(hasValidTimeRange, {
    message: 'endsAt must be after startsAt',
    path: ['endsAt'],
  });

const eventBulkSchema = z.object({
  events: z.array(eventDraftSchema).min(1).max(200),
});

const eventPatchSchema = z
  .object({
    apartmentId: nullableStr,
    title: z.string().trim().min(1).max(300),
    location: nullableStr,
    lat: latSchema,
    lng: lngSchema,
    startsAt: z.iso.datetime(),
    endsAt: z.iso.datetime().nullable(),
    notes: nullableStr,
  })
  .partial()
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'No valid fields to update',
  })
  .refine(hasValidTimeRange, {
    message: 'endsAt must be after startsAt',
    path: ['endsAt'],
  });

export function parseEventCreate(body: unknown): CalendarEventDraft[] {
  if (body && typeof body === 'object' && 'events' in body) {
    return eventBulkSchema.parse(body).events;
  }
  return [eventDraftSchema.parse(body)];
}

export function parseEventPatch(body: unknown): CalendarEventPatch {
  return eventPatchSchema.parse(body);
}
