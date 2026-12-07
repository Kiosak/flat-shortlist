import 'server-only';
import axios from 'axios';

export interface Coordinates {
  lat: number;
  lng: number;
}

/** Resolves street/district to coordinates via free OpenStreetMap Nominatim. */
export async function geocodeAddress(parts: {
  street?: string | null;
  district?: string | null;
}): Promise<Coordinates | null> {
  const query = [parts.street, parts.district].filter(Boolean).join(', ').trim();
  if (!query) return null;

  try {
    const res = await axios.get<Array<{ lat?: string; lon?: string }>>(
      'https://nominatim.openstreetmap.org/search',
      {
        params: {
          q: query,
          format: 'json',
          limit: 1,
        },
        headers: {
          'User-Agent': 'krk-map-apartment-tracker/1.0',
          'Accept-Language': 'pl,en',
        },
        timeout: 5_000,
      },
    );

    const first = res.data?.[0];
    if (!first?.lat || !first?.lon) return null;

    const lat = Number(first.lat);
    const lng = Number(first.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;

    return { lat, lng };
  } catch {
    return null;
  }
}
