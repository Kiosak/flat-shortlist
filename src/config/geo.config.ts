export type LatLng = { lat: number; lng: number };

const FALLBACK_CENTER: LatLng = { lat: 0, lng: 0 };
const FALLBACK_ZOOM = 12;

function parseCenter(raw: string | undefined): LatLng {
  if (!raw) return FALLBACK_CENTER;
  const [lat, lng] = raw.split(',').map((n) => Number(n.trim()));
  if (Number.isFinite(lat) && Number.isFinite(lng)) return { lat, lng };
  return FALLBACK_CENTER;
}

function parseZoom(raw: string | undefined): number {
  const zoom = Number(raw);
  return Number.isFinite(zoom) && zoom > 0 ? zoom : FALLBACK_ZOOM;
}

export const DEFAULT_MAP_CENTER: LatLng = parseCenter(process.env.NEXT_PUBLIC_MAP_CENTER);
export const DEFAULT_MAP_ZOOM = parseZoom(process.env.NEXT_PUBLIC_MAP_ZOOM);
