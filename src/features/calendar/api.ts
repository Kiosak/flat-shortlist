import type { CalendarEvent, CalendarEventDraft, CalendarEventPatch } from '@/domain/calendar';
import { http } from '@/lib/http';

export const calendarApi = {
  list: () => http.get<CalendarEvent[]>('/events').then((r) => r.data),
  create: (body: CalendarEventDraft) =>
    http.post<CalendarEvent>('/events', body).then((r) => r.data),
  bulkCreate: (events: CalendarEventDraft[]) =>
    http.post<CalendarEvent | CalendarEvent[]>('/events', { events }).then((r) => r.data),
  update: (id: string, body: CalendarEventPatch) =>
    http.patch<CalendarEvent>(`/events/${id}`, body).then((r) => r.data),
  remove: (id: string) => http.delete(`/events/${id}`).then(() => undefined),
};

export function downloadIcsFile(filename: string, content: string) {
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
