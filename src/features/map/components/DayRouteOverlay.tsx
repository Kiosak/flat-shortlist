'use client';

import { useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useMap } from '@vis.gl/react-google-maps';
import { ExternalLink, Navigation, X } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { buttonVariants } from '@/components/ui/button';
import type { Apartment } from '@/domain/apartment';
import type { CalendarEvent } from '@/domain/calendar';
import { googleMapsDirectionsUrl, haversineKm, localDayKey } from '@/lib/ics';

interface StopPoint {
  event: CalendarEvent;
  lat: number;
  lng: number;
  label: string;
}

export function DayRouteOverlay({
  date,
  events,
  apartments,
}: {
  date: string;
  events: CalendarEvent[];
  apartments: Apartment[];
}) {
  const map = useMap();
  const locale = useLocale();
  const t = useTranslations('calendar');

  const stops = useMemo<StopPoint[]>(() => {
    const aptMap = new Map(apartments.map((a) => [a.id, a]));
    return events
      .filter((ev) => localDayKey(ev.startsAt) === date)
      .sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime())
      .map((ev) => {
        const apt = ev.apartmentId ? aptMap.get(ev.apartmentId) : undefined;
        const lat = apt?.lat ?? ev.lat;
        const lng = apt?.lng ?? ev.lng;
        if (lat == null || lng == null) return null;
        return {
          event: ev,
          lat,
          lng,
          label:
            ev.location ?? ([apt?.street, apt?.district].filter(Boolean).join(', ') || ev.title),
        };
      })
      .filter((s): s is StopPoint => s !== null);
  }, [apartments, date, events]);

  useEffect(() => {
    if (!map || stops.length < 2) return;

    const polyline = new google.maps.Polyline({
      path: stops.map((s) => ({ lat: s.lat, lng: s.lng })),
      geodesic: true,
      strokeOpacity: 0,
      strokeWeight: 2,
      icons: [
        {
          icon: {
            path: 'M 0,-1 0,1',
            strokeOpacity: 0.85,
            strokeColor: '#E11D48',
            scale: 3,
          },
          offset: '0',
          repeat: '12px',
        },
      ],
      map,
    });

    const bounds = new google.maps.LatLngBounds();
    for (const s of stops) bounds.extend({ lat: s.lat, lng: s.lng });
    map.fitBounds(bounds, 72);

    return () => {
      polyline.setMap(null);
    };
  }, [map, stops]);

  if (stops.length === 0) return null;

  return (
    <div className="absolute bottom-4 left-4 z-20 w-80 max-w-[calc(100vw-2rem)] rounded-xl border bg-card/95 p-4 shadow-md backdrop-blur">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-medium text-foreground">
          <Navigation className="h-4 w-4 text-[#E11D48]" strokeWidth={1.5} />
          <span className="tabular-nums">{date}</span>
        </div>
        <Link
          href="/map"
          className={buttonVariants({ variant: 'ghost', size: 'icon-xs' })}
          aria-label="Close"
        >
          <X className="h-4 w-4" strokeWidth={1.5} />
        </Link>
      </div>

      <div className="space-y-2">
        {stops.map((stop, idx) => {
          const prev = idx > 0 ? stops[idx - 1] : null;
          const legUrl = prev ? googleMapsDirectionsUrl(prev, stop) : null;
          const dist = prev ? haversineKm(prev, stop) : null;

          return (
            <div key={stop.event.id} className="space-y-1">
              {legUrl && (
                <a
                  href={legUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 pl-2 text-xs font-medium text-muted-foreground hover:text-foreground"
                >
                  <span className="tabular-nums">{dist?.toFixed(1)} km</span>
                  <span>·</span>
                  <span>{t('openInGoogleMaps')}</span>
                  <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.5} />
                </a>
              )}
              <div className="flex items-center justify-between gap-2 rounded-lg border bg-background px-2.5 py-1.5 text-xs">
                <span className="truncate font-medium text-foreground">
                  {idx + 1}. {stop.event.title}
                </span>
                <span
                  suppressHydrationWarning
                  className="shrink-0 tabular-nums text-muted-foreground"
                >
                  {new Date(stop.event.startsAt).toLocaleTimeString(locale, {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
