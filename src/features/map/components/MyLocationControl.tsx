'use client';

import { useEffect, useState } from 'react';
import { AdvancedMarker, ControlPosition, MapControl, useMap } from '@vis.gl/react-google-maps';
import { LocateFixed } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DEFAULT_MAP_CENTER, DEFAULT_MAP_ZOOM, type LatLng } from '@/config/geo.config';

export function MyLocationControl() {
  const map = useMap();
  const [userPos, setUserPos] = useState<LatLng | null>(null);
  const [locating, setLocating] = useState(false);

  useEffect(() => {
    if (
      !map ||
      typeof navigator === 'undefined' ||
      !navigator.geolocation ||
      !navigator.permissions
    ) {
      return;
    }
    let active = true;
    const isDefaultZero = DEFAULT_MAP_CENTER.lat === 0 && DEFAULT_MAP_CENTER.lng === 0;
    void navigator.permissions
      .query({ name: 'geolocation' })
      .then((status) => {
        if (!active || status.state !== 'granted') return;
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            if (!active) return;
            const next = { lat: pos.coords.latitude, lng: pos.coords.longitude };
            setUserPos(next);
            if (isDefaultZero) {
              map.panTo(next);
              map.setZoom(DEFAULT_MAP_ZOOM);
            }
          },
          () => {},
          { maximumAge: 60_000, timeout: 8_000 },
        );
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [map]);

  function handleLocate() {
    if (!map || typeof navigator === 'undefined' || !navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const next = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setUserPos(next);
        map.panTo(next);
        map.setZoom(16);
        setLocating(false);
      },
      () => setLocating(false),
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 0 },
    );
  }

  return (
    <>
      {userPos && (
        <AdvancedMarker position={userPos} zIndex={5}>
          <div className="h-4 w-4 rounded-full border-2 border-white bg-sky-500 shadow-md ring-4 ring-sky-500/30" />
        </AdvancedMarker>
      )}
      <MapControl position={ControlPosition.RIGHT_BOTTOM}>
        <Button
          type="button"
          variant="secondary"
          size="icon"
          onClick={handleLocate}
          disabled={locating}
          title="My location"
          aria-label="My location"
          className="m-2.5 h-10 w-10 rounded-full shadow-md"
        >
          <LocateFixed className={locating ? 'h-4 w-4 animate-pulse' : 'h-4 w-4'} />
        </Button>
      </MapControl>
    </>
  );
}
