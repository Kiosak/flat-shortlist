export interface CalendarEvent {
  id: string;
  apartmentId: string | null;
  title: string;
  location: string | null;
  lat: number | null;
  lng: number | null;
  startsAt: string;
  endsAt: string | null;
  notes: string | null;
  externalUid: string | null;
  createdAt: string;
  updatedAt: string;
}

type SystemField = 'id' | 'createdAt' | 'updatedAt';
export type CalendarEventDraft = Partial<Omit<CalendarEvent, SystemField>> &
  Pick<CalendarEvent, 'title' | 'startsAt'>;
export type CalendarEventPatch = Partial<Omit<CalendarEvent, SystemField>>;
