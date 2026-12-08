'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { Calendar, Download, Plus, Trash2, Upload } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { DateTimePicker } from '@/components/ui/date-time-picker';
import { Input } from '@/components/ui/input';
import type { Apartment } from '@/domain/apartment';
import type { CalendarEvent } from '@/domain/calendar';
import { calendarApi, downloadIcsFile } from '@/features/calendar/api';
import { buildIcs, parseIcs } from '@/lib/ics';

export function ApartmentViewingsCard({
  apartment,
  initialEvents,
}: {
  apartment: Apartment;
  initialEvents: CalendarEvent[];
}) {
  const locale = useLocale();
  const t = useTranslations('calendar');
  const tApt = useTranslations('apartment');

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [events, setEvents] = useState(initialEvents);
  const [startsAt, setStartsAt] = useState('');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!startsAt) return;
    setBusy(true);
    setError(null);
    try {
      const created = await calendarApi.create({
        apartmentId: apartment.id,
        title: apartment.title ?? tApt('untitled'),
        location: [apartment.street, apartment.district].filter(Boolean).join(', ') || null,
        lat: apartment.lat,
        lng: apartment.lng,
        startsAt,
        notes: notes.trim() || null,
      });
      setEvents((prev) => [...prev, created].sort((a, b) => a.startsAt.localeCompare(b.startsAt)));
      setStartsAt('');
      setNotes('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add viewing');
    } finally {
      setBusy(false);
    }
  }

  async function handleImportIcs(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const parsed = parseIcs(await file.text());
      if (parsed.length === 0) {
        setError(t('importEmpty'));
        return;
      }
      const fallbackLocation =
        [apartment.street, apartment.district].filter(Boolean).join(', ') || null;
      await calendarApi.bulkCreate(
        parsed.map((ev) => ({
          ...ev,
          apartmentId: apartment.id,
          location: ev.location ?? fallbackLocation,
          lat: ev.lat ?? apartment.lat,
          lng: ev.lng ?? apartment.lng,
        })),
      );
      const all = await calendarApi.list();
      setEvents(all.filter((ev) => ev.apartmentId === apartment.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to import .ics');
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(id: string) {
    setBusy(true);
    setError(null);
    try {
      await calendarApi.remove(id);
      setEvents((prev) => prev.filter((ev) => ev.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete viewing');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="overflow-visible">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="flex items-center gap-2 text-base">
          <Calendar className="h-4 w-4 text-muted-foreground" strokeWidth={1.5} />
          {tApt('viewingSection')}
        </CardTitle>
        <div className="flex items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".ics,text/calendar"
            className="hidden"
            onChange={handleImportIcs}
          />
          <div className="inline-flex items-center rounded-md border">
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              disabled={busy}
              title={t('importIcs')}
              aria-label={t('importIcs')}
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="h-3.5 w-3.5" strokeWidth={1.5} />
            </Button>
            {events.length > 0 && (
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                className="rounded-l-none border-l"
                title={t('exportIcs')}
                aria-label={t('exportIcs')}
                onClick={() =>
                  downloadIcsFile(`apartment-${apartment.id}-viewings.ics`, buildIcs(events))
                }
              >
                <Download className="h-3.5 w-3.5" strokeWidth={1.5} />
              </Button>
            )}
          </div>
          <Link
            href="/calendar"
            className="text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            {t('heading')}
          </Link>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {events.length > 0 && (
          <div className="divide-y divide-border rounded-lg border">
            {events.map((ev) => (
              <div key={ev.id} className="flex items-center justify-between gap-3 px-3 py-2">
                <Link
                  href="/calendar"
                  className="min-w-0 flex-1 space-y-0.5 transition-opacity hover:opacity-75"
                >
                  <div className="flex items-center gap-2">
                    <span
                      suppressHydrationWarning
                      className="shrink-0 text-sm font-medium tabular-nums text-foreground"
                    >
                      {new Date(ev.startsAt).toLocaleString(locale, {
                        weekday: 'short',
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                    {ev.title && (
                      <span className="truncate text-sm text-muted-foreground">{ev.title}</span>
                    )}
                  </div>
                  {ev.notes && (
                    <div className="truncate text-xs text-muted-foreground">{ev.notes}</div>
                  )}
                </Link>
                <div className="flex items-center gap-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={t('exportOne')}
                    onClick={() => downloadIcsFile(`viewing-${ev.id}.ics`, buildIcs([ev]))}
                  >
                    <Download className="h-4 w-4" strokeWidth={1.5} />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    disabled={busy}
                    aria-label={t('delete')}
                    onClick={() => handleDelete(ev.id)}
                  >
                    <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}

        <form onSubmit={handleAdd} className="flex flex-col gap-2 sm:flex-row">
          <DateTimePicker
            value={startsAt}
            onChange={setStartsAt}
            placeholder={t('startsAt')}
            className="sm:w-60"
          />
          <Input
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={tApt('viewingNote')}
            className="flex-1"
          />
          <Button type="submit" disabled={busy || !startsAt}>
            <Plus className="h-4 w-4" strokeWidth={1.5} />
            {t('addEvent')}
          </Button>
        </form>
        {error && <p className="text-xs text-destructive">{error}</p>}
      </CardContent>
    </Card>
  );
}
