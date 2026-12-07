'use client';

import { AdvancedMarker, useMap } from '@vis.gl/react-google-maps';
import { Check, Home, Move, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatArea, formatLocation, formatPrice } from '@/features/apartments/format';
import { primaryImage, type Apartment } from '@/domain/apartment';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { useAdmin } from '@/components/AdminProvider';

const RING_DELAY_MS = 500;
const UNLOCK_DELAY_MS = 2_000;

type LatLng = { lat: number; lng: number };

type Props = {
  apartment: Apartment;
  hovered: boolean;
  onHover: (hovered: boolean) => void;
  onSelect: () => void;
  onMove: (pos: LatLng) => void;
};

export function ApartmentMarker({ apartment: a, hovered, onHover, onSelect, onMove }: Props) {
  const { isAdmin } = useAdmin();
  const t = useTranslations('apartment');
  const map = useMap();
  const thumb = primaryImage(a);

  const [showRing, setShowRing] = useState(false);
  const [editing, setEditing] = useState(false);
  const [pointerHeld, setPointerHeld] = useState(false);
  const [dragPos, setDragPos] = useState<LatLng | null>(null);

  const markerRef = useRef<HTMLDivElement>(null);
  const ringTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const unlockTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const suppressClick = useRef(false);

  // Delta-based drag refs (prevents jump when grabbing anywhere on the pill)
  const dragOriginPointer = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const dragOriginPos = useRef<LatLng>({ lat: a.lat, lng: a.lng });
  const latestPos = useRef<LatLng>({ lat: a.lat, lng: a.lng });

  const clearTimers = useCallback(() => {
    if (ringTimer.current) clearTimeout(ringTimer.current);
    if (unlockTimer.current) clearTimeout(unlockTimer.current);
    ringTimer.current = null;
    unlockTimer.current = null;
    setShowRing(false);
  }, []);

  useEffect(() => clearTimers, [clearTimers]);

  const commitMove = useCallback(() => {
    setEditing(false);
    setPointerHeld(false);
    setDragPos(null);
    map?.setOptions({ draggable: true });
    if (latestPos.current.lat !== a.lat || latestPos.current.lng !== a.lng) {
      onMove(latestPos.current);
    }
  }, [a.lat, a.lng, map, onMove]);

  const cancelMove = useCallback(() => {
    setEditing(false);
    setPointerHeld(false);
    setDragPos(null);
    latestPos.current = { lat: a.lat, lng: a.lng };
    map?.setOptions({ draggable: true });
  }, [a.lat, a.lng, map]);

  // Delta-based dragging while pointer is held down in editing mode
  useEffect(() => {
    if (!editing || !pointerHeld || !map) return;

    map.setOptions({ draggable: false });

    function onPointerMove(e: PointerEvent) {
      if (!map) return;
      const bounds = map.getBounds();
      const div = map.getDiv();
      if (!bounds || !div) return;

      const rect = div.getBoundingClientRect();
      const ne = bounds.getNorthEast();
      const sw = bounds.getSouthWest();

      const dx = e.clientX - dragOriginPointer.current.x;
      const dy = e.clientY - dragOriginPointer.current.y;

      const dLng = (dx / rect.width) * (ne.lng() - sw.lng());
      const dLat = -(dy / rect.height) * (ne.lat() - sw.lat());

      const next = {
        lat: dragOriginPos.current.lat + dLat,
        lng: dragOriginPos.current.lng + dLng,
      };
      latestPos.current = next;
      setDragPos(next);
    }

    function onPointerUp() {
      setPointerHeld(false);
      map?.setOptions({ draggable: true });
    }

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp, { once: true });
    window.addEventListener('pointercancel', onPointerUp, { once: true });

    return () => {
      map.setOptions({ draggable: true });
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
    };
  }, [editing, pointerHeld, map]);

  // Keyboard (Enter = save, Escape = cancel) & click-outside (= save) while in editing mode
  useEffect(() => {
    if (!editing) return;

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Enter') {
        e.preventDefault();
        commitMove();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        cancelMove();
      }
    }

    function onOutsidePointerDown(e: PointerEvent) {
      if (markerRef.current && !markerRef.current.contains(e.target as Node)) {
        commitMove();
      }
    }

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('pointerdown', onOutsidePointerDown, true);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('pointerdown', onOutsidePointerDown, true);
    };
  }, [editing, commitMove, cancelMove]);

  function handlePointerDown(e: React.PointerEvent) {
    e.stopPropagation();
    if (!isAdmin) return;

    if (editing) {
      dragOriginPointer.current = { x: e.clientX, y: e.clientY };
      dragOriginPos.current = latestPos.current;
      setPointerHeld(true);
      return;
    }

    suppressClick.current = false;
    dragOriginPointer.current = { x: e.clientX, y: e.clientY };
    dragOriginPos.current = { lat: a.lat, lng: a.lng };
    latestPos.current = { lat: a.lat, lng: a.lng };

    ringTimer.current = setTimeout(() => {
      setShowRing(true);
    }, RING_DELAY_MS);

    unlockTimer.current = setTimeout(() => {
      setShowRing(false);
      suppressClick.current = true;
      setEditing(true);
      setPointerHeld(true);
    }, UNLOCK_DELAY_MS);
  }

  function handlePointerEnd() {
    if (!editing) clearTimers();
  }

  function handleClick() {
    if (suppressClick.current) {
      suppressClick.current = false;
      return;
    }
    if (editing) return;
    onSelect();
  }

  const isFav = a.status === 'favorite';
  const pillStyle = isFav
    ? 'border-amber-200 bg-amber-500 text-white'
    : a.isTop
      ? 'border-white bg-rose-600 text-white'
      : 'border-slate-200 bg-white text-slate-900';

  const arrowStyle = isFav
    ? 'border-t-amber-500'
    : a.isTop
      ? 'border-t-rose-600'
      : 'border-t-white';

  return (
    <AdvancedMarker
      position={dragPos ?? { lat: a.lat, lng: a.lng }}
      onClick={handleClick}
      zIndex={editing ? 60 : hovered ? 50 : a.isTop ? 20 : 10}
    >
      <div
        ref={markerRef}
        onMouseEnter={() => onHover(true)}
        onMouseLeave={() => {
          onHover(false);
          handlePointerEnd();
        }}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        className={cn(
          'relative flex flex-col items-center transition-transform select-none touch-none',
          editing
            ? pointerHeld
              ? 'cursor-grabbing scale-110'
              : 'cursor-grab scale-110'
            : hovered
              ? 'cursor-pointer scale-110'
              : 'cursor-pointer hover:scale-105',
          a.status === 'rejected' && 'opacity-50',
        )}
      >
        {/* Save / Cancel mini toolbar when in editing mode */}
        {editing && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute bottom-full mb-2 flex items-center gap-1 rounded-full border bg-white p-1 shadow-lg"
          >
            <button
              type="button"
              onClick={commitMove}
              title="Save (Enter)"
              className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-600 text-white hover:bg-emerald-700"
            >
              <Check className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={cancelMove}
              title="Cancel (Esc)"
              className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-200 text-slate-700 hover:bg-slate-300"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Main Marker Pill */}
        <div
          className={cn(
            'relative flex items-center gap-1.5 rounded-full border-2 p-1 pr-2.5 shadow-lg',
            pillStyle,
            editing && 'ring-4 ring-sky-400/60',
          )}
        >
          {/* Thumbnail / Icon + Circular Hold Progress Ring */}
          <div className="relative h-8 w-8 shrink-0">
            {editing ? (
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-sky-500 text-white">
                <Move className="h-4 w-4" />
              </div>
            ) : thumb ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={thumb}
                  alt="thumb"
                  className="h-8 w-8 rounded-full bg-slate-200 object-cover"
                />
              </>
            ) : (
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-600">
                <Home className="h-4 w-4" />
              </div>
            )}

            {showRing && (
              <svg
                viewBox="0 0 32 32"
                className="pointer-events-none absolute -inset-1 h-10 w-10 -rotate-90"
              >
                <circle
                  cx="16"
                  cy="16"
                  r="14"
                  fill="none"
                  stroke="rgba(15,23,42,0.2)"
                  strokeWidth="3"
                />
                <circle
                  cx="16"
                  cy="16"
                  r="14"
                  fill="none"
                  stroke="#0EA5E9"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeDasharray="88"
                  strokeDashoffset="88"
                  className="animate-marker-hold"
                />
              </svg>
            )}
          </div>

          <span className="whitespace-nowrap text-xs font-bold">
            {formatPrice(a.price, a.currency)}
          </span>
        </div>

        {/* Bottom Pin Pointer Arrow */}
        <div
          className={cn(
            '-mt-px h-0 w-0 border-x-[6px] border-t-[7px] border-x-transparent drop-shadow-sm',
            arrowStyle,
          )}
        />

        {/* Hover Mini Tooltip */}
        {hovered && !showRing && !editing && (
          <div className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-2 w-60 -translate-x-1/2 rounded-lg border bg-white p-2.5 text-slate-900 shadow-xl">
            <div className="mb-1 truncate text-xs font-semibold">{formatLocation(a)}</div>
            <div className="flex flex-wrap gap-x-2 text-xs text-slate-600">
              <span>{formatArea(a.areaM2)}</span>
              {a.rooms != null && <span>{t('roomsShort', { count: a.rooms })}</span>}
              {a.floor != null && (
                <span>
                  {a.floor === 0 ? t('groundFloor') : t('floorShort', { floor: a.floor })}
                </span>
              )}
              {a.elevator && <span>{t('elevator')}</span>}
              {a.petsAllowed && <span>🐾</span>}
            </div>
          </div>
        )}
      </div>
    </AdvancedMarker>
  );
}
