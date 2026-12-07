'use client';

import { useEffect, useRef, useState } from 'react';
import { useMap, useMapsLibrary } from '@vis.gl/react-google-maps';
import { MapPin, Search, X } from 'lucide-react';
import { useTranslations } from 'next-intl';

type Prediction = google.maps.places.PlacePrediction;

export function MapSearchBox() {
  const t = useTranslations('map');
  const map = useMap();
  const places = useMapsLibrary('places');
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const skipNextFetch = useRef(false);

  const [query, setQuery] = useState('');
  const [predictions, setPredictions] = useState<Prediction[]>([]);
  const [open, setOpen] = useState(false);

  // Close dropdown on click outside or Escape
  useEffect(() => {
    function onOutside(e: PointerEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }
    window.addEventListener('pointerdown', onOutside, true);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('pointerdown', onOutside, true);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  useEffect(() => {
    if (skipNextFetch.current) {
      skipNextFetch.current = false;
      return;
    }
    const trimmed = query.trim();
    if (!places || trimmed.length < 2) return;

    const timer = setTimeout(async () => {
      try {
        const bounds = map?.getBounds();
        const { suggestions } = await places.AutocompleteSuggestion.fetchAutocompleteSuggestions({
          input: trimmed,
          ...(bounds ? { locationBias: bounds } : {}),
        });
        const items = suggestions
          .map((s) => s.placePrediction)
          .filter((p): p is Prediction => p != null);
        setPredictions(items);
        setOpen(items.length > 0);
      } catch {
        setPredictions([]);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [places, map, query]);

  async function selectPrediction(prediction: Prediction) {
    skipNextFetch.current = true;
    setQuery(prediction.text.text);
    setPredictions([]);
    setOpen(false);
    inputRef.current?.blur();

    if (!map) return;
    const place = prediction.toPlace();
    await place.fetchFields({ fields: ['location', 'viewport'] });

    if (place.viewport) {
      map.fitBounds(place.viewport);
    } else if (place.location) {
      map.panTo({ lat: place.location.lat(), lng: place.location.lng() });
      map.setZoom(15);
    }
  }

  function handleChange(value: string) {
    setQuery(value);
    if (value.trim().length < 2) {
      setPredictions([]);
      setOpen(false);
    }
  }

  function clear() {
    skipNextFetch.current = true;
    setQuery('');
    setPredictions([]);
    setOpen(false);
    inputRef.current?.focus();
  }

  return (
    <div
      ref={containerRef}
      className="pointer-events-auto absolute inset-x-3 top-3 z-10 sm:left-4 sm:right-auto sm:w-80"
    >
      <div className="flex items-center gap-2 rounded-xl border bg-background/95 px-3 py-2 shadow-md backdrop-blur focus-within:ring-2 focus-within:ring-ring/30">
        <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => handleChange(e.target.value)}
          onFocus={() => predictions.length > 0 && setOpen(true)}
          placeholder={t('searchPlaceholder')}
          className="w-full bg-transparent text-base text-foreground placeholder:text-muted-foreground focus:outline-none sm:text-sm"
        />
        {query && (
          <button
            type="button"
            onClick={clear}
            aria-label={t('clearSearch')}
            className="rounded-full p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {open && predictions.length > 0 && (
        <ul className="mt-1.5 max-h-64 overflow-y-auto rounded-xl border bg-popover/98 py-1 shadow-lg backdrop-blur">
          {predictions.map((p) => (
            <li key={p.placeId}>
              <button
                type="button"
                onClick={() => selectPrediction(p)}
                className="group flex w-full items-start gap-2 px-3 py-2 text-left text-sm text-popover-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
              >
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground group-hover:text-accent-foreground" />
                <span className="line-clamp-2">{p.text.text}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
