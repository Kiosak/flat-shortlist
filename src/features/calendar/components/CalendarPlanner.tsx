'use client';

import { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  MapPin,
  Navigation,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useAdmin } from '@/components/AdminProvider';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { DateTimePicker } from '@/components/ui/date-time-picker';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { ApartmentSummary } from '@/domain/apartment';
import type { CalendarEvent } from '@/domain/calendar';
import {
  buildIcs,
  googleMapsDayRouteUrl,
  googleMapsDirectionsUrl,
  haversineKm,
  localDayKey,
  parseIcs,
  type RouteEndpoint,
} from '@/lib/ics';
import { calendarApi, downloadIcsFile } from '../api';

function formatTime(iso: string, locale: string): string {
  return new Date(iso).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
}

function formatDayHeading(key: string, locale: string): string {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(locale, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

function resolveEndpoint(ev: CalendarEvent, apt?: ApartmentSummary): RouteEndpoint {
  if (apt) {
    return {
      lat: apt.lat,
      lng: apt.lng,
      label: [apt.street, apt.district].filter(Boolean).join(', ') || apt.title,
    };
  }
  return {
    lat: ev.lat,
    lng: ev.lng,
    label: ev.location,
  };
}

export function CalendarPlanner({
  initialEvents,
  apartments,
}: {
  initialEvents: CalendarEvent[];
  apartments: ApartmentSummary[];
}) {
  const { isAdmin } = useAdmin();
  const DAYS_PER_PAGE = 10;
  const locale = useLocale();
  const t = useTranslations('calendar');
  const tApt = useTranslations('apartment');
  const tTable = useTranslations('table');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [events, setEvents] = useState(initialEvents);
  const [selectedDay, setSelectedDay] = useState<Date | null>(null);
  const [page, setPage] = useState(1);
  const [showAdd, setShowAdd] = useState(false);
  const [title, setTitle] = useState('');
  const [startsAt, setStartsAt] = useState('');
  const [apartmentId, setApartmentId] = useState<string>('none');
  const [location, setLocation] = useState('');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const aptMap = useMemo(() => new Map(apartments.map((a) => [a.id, a])), [apartments]);

  const markedDays = useMemo(() => new Set(events.map((ev) => localDayKey(ev.startsAt))), [events]);

  const groupedDays = useMemo(() => {
    const filterKey = selectedDay ? localDayKey(selectedDay) : null;
    const sorted = [...events]
      .filter((ev) => (filterKey ? localDayKey(ev.startsAt) === filterKey : true))
      .sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime());
    const map = new Map<string, CalendarEvent[]>();
    for (const ev of sorted) {
      const k = localDayKey(ev.startsAt);
      const list = map.get(k) ?? [];
      list.push(ev);
      map.set(k, list);
    }
    return [...map.entries()];
  }, [events, selectedDay]);

  const totalPages = Math.max(1, Math.ceil(groupedDays.length / DAYS_PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const pagedDays = groupedDays.slice((safePage - 1) * DAYS_PER_PAGE, safePage * DAYS_PER_PAGE);

  const selectedAptLabel =
    apartmentId === 'none'
      ? t('noApartment')
      : (aptMap.get(apartmentId)?.title ?? aptMap.get(apartmentId)?.street ?? tApt('untitled'));

  function handleApartmentSelect(val: string) {
    setApartmentId(val);
    const apt = aptMap.get(val);
    if (apt) {
      if (!title.trim()) setTitle(apt.title ?? tApt('untitled'));
      if (!location.trim()) {
        setLocation([apt.street, apt.district].filter(Boolean).join(', '));
      }
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !startsAt) return;
    setBusy(true);
    setStatusMsg(null);
    try {
      const apt = apartmentId !== 'none' ? aptMap.get(apartmentId) : undefined;
      const created = await calendarApi.create({
        title: title.trim(),
        startsAt,
        apartmentId: apt?.id ?? null,
        location: location.trim() || null,
        lat: apt?.lat ?? null,
        lng: apt?.lng ?? null,
        notes: notes.trim() || null,
      });
      setEvents((prev) => [...prev, created]);
      setTitle('');
      setStartsAt('');
      setApartmentId('none');
      setLocation('');
      setNotes('');
      setShowAdd(false);
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Failed to save event');
    } finally {
      setBusy(false);
    }
  }

  async function handleImportIcs(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    setStatusMsg(null);
    try {
      const text = await file.text();
      const parsed = parseIcs(text);
      if (parsed.length === 0) {
        setStatusMsg(t('importEmpty'));
        return;
      }
      await calendarApi.bulkCreate(parsed);
      setEvents(await calendarApi.list());
      setStatusMsg(t('importSuccess', { count: parsed.length }));
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Failed to import .ics');
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(id: string) {
    setBusy(true);
    setStatusMsg(null);
    try {
      await calendarApi.remove(id);
      setEvents((prev) => prev.filter((ev) => ev.id !== id));
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Failed to delete event');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-xl font-medium tracking-tight text-foreground sm:text-2xl">
            {t('heading')}
          </h1>
          <p className="text-sm text-muted-foreground">{t('subtitle')}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {events.length > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => downloadIcsFile('krk-map-viewings.ics', buildIcs(events))}
            >
              <Download className="h-4 w-4" strokeWidth={1.5} />
              {t('exportIcs')}
            </Button>
          )}
          {isAdmin && (
            <>
              <input
                ref={fileInputRef}
                type="file"
                accept=".ics,text/calendar"
                className="hidden"
                onChange={handleImportIcs}
              />
              <Button
                variant="outline"
                size="sm"
                disabled={busy}
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload className="h-4 w-4" strokeWidth={1.5} />
                {t('importIcs')}
              </Button>
              <Button size="sm" disabled={busy} onClick={() => setShowAdd((v) => !v)}>
                <Plus className="h-4 w-4" strokeWidth={1.5} />
                {t('addEvent')}
              </Button>
            </>
          )}
        </div>
      </div>

      {statusMsg && (
        <div className="rounded-lg border bg-card px-4 py-3 text-sm text-foreground">
          {statusMsg}
        </div>
      )}

      {showAdd && isAdmin && (
        <form onSubmit={handleCreate} className="space-y-4 rounded-xl border bg-card p-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="min-w-0 space-y-1.5">
              <Label htmlFor="ev-apt">{t('linkApartment')}</Label>
              <Select value={apartmentId} onValueChange={(v) => v && handleApartmentSelect(v)}>
                <SelectTrigger id="ev-apt" className="w-full">
                  <SelectValue>{selectedAptLabel}</SelectValue>
                </SelectTrigger>
                <SelectContent className="min-w-80 max-w-md">
                  <SelectItem value="none">{t('noApartment')}</SelectItem>
                  {apartments.map((a) => (
                    <SelectItem key={a.id} value={a.id}>
                      {a.title ?? a.street ?? a.url}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="min-w-0 space-y-1.5">
              <Label htmlFor="ev-start">{t('startsAt')}</Label>
              <DateTimePicker id="ev-start" value={startsAt} onChange={setStartsAt} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ev-title">{t('eventTitle')}</Label>
              <Input
                id="ev-title"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ev-location">{t('location')}</Label>
              <Input
                id="ev-location"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="ev-notes">{t('notes')}</Label>
              <Input id="ev-notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setShowAdd(false)}>
              {t('cancel')}
            </Button>
            <Button type="submit" size="sm" disabled={busy || !startsAt}>
              {t('save')}
            </Button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[auto_1fr] lg:items-start">
        <aside className="rounded-xl border bg-card p-4">
          <Calendar
            selected={selectedDay}
            markedDays={markedDays}
            onSelect={(day) => {
              setSelectedDay((prev) =>
                prev && localDayKey(prev) === localDayKey(day) ? null : day,
              );
              setPage(1);
            }}
          />
          {selectedDay && (
            <button
              type="button"
              onClick={() => {
                setSelectedDay(null);
                setPage(1);
              }}
              className="mt-3 w-full rounded-md border py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              {t('showAllDays')}
            </button>
          )}
        </aside>

        <div className="min-w-0">
          {groupedDays.length === 0 ? (
            <div className="rounded-xl border bg-card p-8 text-center text-sm text-muted-foreground">
              {t('empty')}
            </div>
          ) : (
            <div className="space-y-6">
              {pagedDays.map(([day, dayEvents]) => (
                <section key={day} className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2
                      suppressHydrationWarning
                      className="flex items-center gap-2 text-sm font-medium text-muted-foreground"
                    >
                      <CalendarIcon className="h-4 w-4" strokeWidth={1.5} />
                      {formatDayHeading(day, locale)}
                    </h2>
                    <div className="flex items-center gap-3">
                      {(() => {
                        const dayUrl = googleMapsDayRouteUrl(
                          dayEvents.map((ev) =>
                            resolveEndpoint(
                              ev,
                              ev.apartmentId ? aptMap.get(ev.apartmentId) : undefined,
                            ),
                          ),
                        );
                        return dayUrl ? (
                          <a
                            href={dayUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-medium text-foreground hover:underline"
                          >
                            <Navigation className="h-3.5 w-3.5" strokeWidth={1.5} />
                            {t('openInGoogleMaps')}
                            <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.5} />
                          </a>
                        ) : null;
                      })()}
                      <Link
                        href={`/map?date=${day}`}
                        className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
                      >
                        <MapPin className="h-3.5 w-3.5" strokeWidth={1.5} />
                        {t('dayOnMap')}
                      </Link>
                    </div>
                  </div>

                  <div className="space-y-2">
                    {dayEvents.map((ev, idx) => {
                      const apt = ev.apartmentId ? aptMap.get(ev.apartmentId) : undefined;
                      const prevEv = idx > 0 ? dayEvents[idx - 1] : null;
                      const prevApt = prevEv?.apartmentId
                        ? aptMap.get(prevEv.apartmentId)
                        : undefined;
                      const fromEp = prevEv ? resolveEndpoint(prevEv, prevApt) : null;
                      const toEp = resolveEndpoint(ev, apt);
                      const routeUrl = fromEp ? googleMapsDirectionsUrl(fromEp, toEp) : null;
                      const distKm =
                        fromEp?.lat != null &&
                        fromEp?.lng != null &&
                        toEp.lat != null &&
                        toEp.lng != null
                          ? haversineKm(
                              { lat: fromEp.lat, lng: fromEp.lng },
                              { lat: toEp.lat, lng: toEp.lng },
                            )
                          : null;

                      return (
                        <div key={ev.id} className="space-y-2">
                          {routeUrl && prevEv && (
                            <div className="flex items-center gap-2 pl-4 text-xs text-muted-foreground">
                              <Navigation className="h-4 w-4" strokeWidth={1.5} />
                              <span suppressHydrationWarning className="tabular-nums">
                                {formatTime(prevEv.startsAt, locale)} →{' '}
                                {formatTime(ev.startsAt, locale)}
                              </span>
                              {distKm != null && (
                                <span className="tabular-nums">· {distKm.toFixed(1)} km</span>
                              )}
                              <a
                                href={routeUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 font-medium text-foreground hover:underline"
                              >
                                {t('routeFromPrev')}
                                <ExternalLink className="h-4 w-4" strokeWidth={1.5} />
                              </a>
                            </div>
                          )}

                          <div className="flex flex-wrap items-start justify-between gap-3 rounded-xl border bg-card p-4">
                            <div className="min-w-0 flex-1 space-y-1">
                              <div className="flex items-center gap-2">
                                <span
                                  suppressHydrationWarning
                                  className="shrink-0 text-sm font-medium tabular-nums text-foreground"
                                >
                                  {formatTime(ev.startsAt, locale)}
                                </span>
                                {apt ? (
                                  <Link
                                    href={`/apartments/${apt.id}`}
                                    className="min-w-0 truncate font-medium text-foreground hover:underline"
                                  >
                                    {ev.title}
                                  </Link>
                                ) : (
                                  <span className="min-w-0 truncate font-medium text-foreground">
                                    {ev.title}
                                  </span>
                                )}
                                {apt && (
                                  <Badge variant="secondary" className="shrink-0">
                                    {t('viewingBadge')}
                                  </Badge>
                                )}
                              </div>
                              {(ev.location || apt?.street || apt?.district) && (
                                <div className="text-xs text-muted-foreground">
                                  {ev.location ??
                                    [apt?.street, apt?.district].filter(Boolean).join(', ')}
                                </div>
                              )}
                              {ev.notes && (
                                <p className="text-xs text-muted-foreground">{ev.notes}</p>
                              )}
                            </div>

                            <div className="flex items-center gap-1">
                              {apt && (
                                <Link
                                  href={`/map?focus=${apt.id}`}
                                  className={buttonVariants({ variant: 'ghost', size: 'icon-sm' })}
                                  aria-label={t('openMap')}
                                >
                                  <MapPin className="h-4 w-4" strokeWidth={1.5} />
                                </Link>
                              )}
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                aria-label={t('exportOne')}
                                onClick={() =>
                                  downloadIcsFile(`event-${ev.id}.ics`, buildIcs([ev]))
                                }
                              >
                                <Download className="h-4 w-4" strokeWidth={1.5} />
                              </Button>
                              {isAdmin && (
                                <Button
                                  variant="ghost"
                                  size="icon-sm"
                                  disabled={busy}
                                  aria-label={t('delete')}
                                  onClick={() => handleDelete(ev.id)}
                                >
                                  <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                                </Button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              ))}
              <div className="flex items-center justify-between border-t pt-4 text-xs text-muted-foreground">
                <span className="tabular-nums">
                  {tTable('pageOf', { page: safePage, total: totalPages })}
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="icon-sm"
                    disabled={safePage <= 1}
                    aria-label="Previous page"
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    <ChevronLeft className="h-4 w-4" strokeWidth={1.5} />
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon-sm"
                    disabled={safePage >= totalPages}
                    aria-label="Next page"
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  >
                    <ChevronRight className="h-4 w-4" strokeWidth={1.5} />
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
