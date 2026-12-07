import type { Apartment, ApartmentPatch } from '@/domain/apartment';
import { http } from '@/lib/http';

export type CreateApartmentPayload = ApartmentPatch & {
  url: string;
  rawNote?: string;
  autoScrape?: boolean;
};

/** Browser-side client for the apartments API. */
export const apartmentsApi = {
  list: () => http.get<Apartment[]>('/apartments').then((r) => r.data),
  get: (id: string) => http.get<Apartment>(`/apartments/${id}`).then((r) => r.data),
  create: (payload: CreateApartmentPayload) =>
    http.post<Apartment>('/apartments', payload).then((r) => r.data),
  update: (id: string, patch: ApartmentPatch) =>
    http.patch<Apartment>(`/apartments/${id}`, patch).then((r) => r.data),
  remove: (id: string) => http.delete<void>(`/apartments/${id}`).then(() => undefined),
  scrape: (id: string) => http.post<Apartment>(`/apartments/${id}/scrape`).then((r) => r.data),
};
