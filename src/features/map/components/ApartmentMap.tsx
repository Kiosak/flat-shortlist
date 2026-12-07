'use client';

import { useState } from 'react';
import { APIProvider, ControlPosition, Map } from '@vis.gl/react-google-maps';
import { useTheme } from 'next-themes';
import { useTranslations } from 'next-intl';
import { DEFAULT_MAP_CENTER, DEFAULT_MAP_ZOOM } from '@/config/geo.config';
import type { Apartment } from '@/domain/apartment';
import type { CalendarEvent } from '@/domain/calendar';
import { useApartments } from '@/features/apartments/use-apartments';
import { ApartmentMarker } from './ApartmentMarker';
import { ApartmentSheet } from './ApartmentSheet';
import { DayRouteOverlay } from './DayRouteOverlay';
import { MapSearchBox } from './MapSearchBox';
import { MyLocationControl } from './MyLocationControl';

type Props = {
  initialApartments: Apartment[];
  initialFocusId?: string;
  routeDate?: string;
  dayEvents?: CalendarEvent[];
  apiKey: string;
  mapId?: string;
};

export default function ApartmentMap({
  initialApartments,
  initialFocusId,
  routeDate,
  dayEvents = [],
  apiKey,
  mapId,
}: Props) {
  const { resolvedTheme } = useTheme();
  const { apartments, busyId, update, scrape } = useApartments(initialApartments);
  const [selectedId, setSelectedId] = useState<string | null>(initialFocusId ?? null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const focused = initialFocusId ? apartments.find((a) => a.id === initialFocusId) : null;
  const initialCenter = focused ? { lat: focused.lat, lng: focused.lng } : DEFAULT_MAP_CENTER;
  const initialZoom = focused ? 16 : DEFAULT_MAP_ZOOM;
  const selected = apartments.find((a) => a.id === selectedId) ?? null;

  return (
    <div className="relative h-[calc(100dvh-3.5rem)] w-full overflow-hidden bg-muted">
      {apiKey ? (
        <APIProvider apiKey={apiKey}>
          <MapSearchBox />
          <Map
            defaultCenter={initialCenter}
            defaultZoom={initialZoom}
            mapId={mapId}
            colorScheme={resolvedTheme === 'dark' ? 'DARK' : 'LIGHT'}
            mapTypeControlOptions={{ position: ControlPosition.LEFT_BOTTOM }}
            gestureHandling="greedy"
            className="h-full w-full"
          >
            <MyLocationControl />
            {routeDate && dayEvents.length > 0 && (
              <DayRouteOverlay date={routeDate} events={dayEvents} apartments={apartments} />
            )}
            {apartments.map((a) => (
              <ApartmentMarker
                key={a.id}
                apartment={a}
                hovered={hoveredId === a.id}
                onHover={(h) => setHoveredId(h ? a.id : null)}
                onSelect={() => setSelectedId(a.id)}
                onMove={(pos) => update(a.id, pos)}
              />
            ))}
          </Map>
        </APIProvider>
      ) : (
        <MissingKeyNotice count={apartments.length} />
      )}

      <ApartmentSheet
        apartment={selected}
        scraping={busyId === selectedId}
        onClose={() => setSelectedId(null)}
        onScrape={() => selected && scrape(selected.id)}
        onStatusChange={(status) => selected && update(selected.id, { status })}
        onToggleTop={() => selected && update(selected.id, { isTop: !selected.isTop })}
      />
    </div>
  );
}

function MissingKeyNotice({ count }: { count: number }) {
  const t = useTranslations('map');
  return (
    <div className="flex h-full items-center justify-center p-6">
      <div className="max-w-md space-y-3 rounded-xl border bg-card p-6 text-center shadow-sm">
        <h2 className="text-lg font-semibold">{t('missingKeyTitle')}</h2>
        <p className="text-sm text-muted-foreground">{t('missingKeyBody')}</p>
        <p className="text-xs text-muted-foreground">{t('savedCount', { count })}</p>
      </div>
    </div>
  );
}
