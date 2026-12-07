import 'server-only';
import { z } from 'zod';
import {
  ADVERTISER_TYPES,
  APARTMENT_STATUSES,
  HEATING_TYPES,
  type ApartmentPatch,
} from '@/domain/apartment';
import { ValidationError } from '@/server/errors';
import { isSafeHttpUrl } from './ssrf';

export { isSafeHttpUrl };

const nullableNum = z.number().finite().nullable();
const nullableInt = z.number().finite().transform(Math.round).nullable();
const nullableStr = z.string().nullable();
const nullableBool = z.boolean().nullable();

const apartmentFields = {
  title: nullableStr,
  district: nullableStr,
  street: nullableStr,
  description: nullableStr,
  userNotes: nullableStr,
  utilitiesNote: nullableStr,
  commissionNote: nullableStr,
  contact: nullableStr,
  availableFrom: nullableStr,
  heating: z.enum(HEATING_TYPES).nullable(),
  advertiserType: z.enum(ADVERTISER_TYPES).nullable(),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  price: nullableInt,
  adminFee: nullableInt,
  currency: z.string().trim().min(1).max(10),
  mediaFee: nullableInt,
  electricityFee: nullableInt,
  gasFee: nullableInt,
  deposit: nullableInt,
  commissionFee: nullableInt,
  totalMonthly: nullableInt,
  areaM2: nullableNum,
  rooms: nullableInt,
  floor: nullableInt,
  totalFloors: nullableInt,
  elevator: nullableBool,
  petsAllowed: nullableBool,
  kidsAllowed: nullableBool,
  balcony: nullableBool,
  garden: nullableBool,
  cellar: nullableBool,
  parking: nullableBool,
  duplex: nullableBool,
  furnished: nullableBool,
  isTop: z.boolean(),
  status: z.enum(APARTMENT_STATUSES),
  questions: z.array(z.string()),
};

const createStructuredSchema = z
  .object(apartmentFields)
  .partial()
  .extend({
    url: z
      .string()
      .trim()
      .url('Valid URL is required')
      .refine(isSafeHttpUrl, 'Only public http/https URLs are allowed'),
    rawNote: z.string().optional(),
    autoScrape: z.boolean().optional().default(false),
  })
  .strict();

export type CreateStructuredInput = z.infer<typeof createStructuredSchema>;

const patchSchema = z
  .object(apartmentFields)
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'No valid fields to update',
  });

export function parseCreate(body: unknown): { data: CreateStructuredInput; scrape: boolean } {
  const data = createStructuredSchema.parse(body);
  return { data, scrape: data.autoScrape };
}

export function parsePatch(body: unknown): ApartmentPatch {
  return patchSchema.parse(body);
}

export async function readJson(req: Request): Promise<unknown> {
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== 'object') {
    throw new ValidationError('Expected JSON object body');
  }
  return body;
}
