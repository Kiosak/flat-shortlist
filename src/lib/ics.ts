import type { CalendarEventDraft } from '../domain/calendar.ts';

function unfoldIcsLines(raw: string): string[] {
  return raw
    .replace(/\r\n[ \t]/g, '')
    .replace(/\n[ \t]/g, '')
    .split(/\r?\n/);
}

function unescapeIcsText(val: string): string {
  return val
    .replace(/\\n/gi, '\n')
    .replace(/\\,/g, ',')
    .replace(/\\;/g, ';')
    .replace(/\\\\/g, '\\')
    .trim();
}

function escapeIcsText(val: string): string {
  return val.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
}

function zonedWallTimeToIso(
  y: number,
  mo: number,
  d: number,
  h: number,
  mi: number,
  s: number,
  tzid: string,
): string | null {
  try {
    const fmt = new Intl.DateTimeFormat('en-US', {
      timeZone: tzid,
      hour12: false,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    const wallOffsetMs = (utcMs: number) => {
      const parts = Object.fromEntries(
        fmt.formatToParts(new Date(utcMs)).map((p) => [p.type, p.value]),
      );
      const hr = Number(parts.hour) === 24 ? 0 : Number(parts.hour);
      const asUtc = Date.UTC(
        Number(parts.year),
        Number(parts.month) - 1,
        Number(parts.day),
        hr,
        Number(parts.minute),
        Number(parts.second),
      );
      return asUtc - utcMs;
    };
    const targetUtc = Date.UTC(y, mo - 1, d, h, mi, s);
    const first = targetUtc - wallOffsetMs(targetUtc);
    const refined = targetUtc - wallOffsetMs(first);
    return new Date(refined).toISOString();
  } catch {
    return null;
  }
}

function parseIcsDate(raw: string, tzid?: string): string | null {
  const clean = raw.trim();
  // YYYYMMDDTHHMMSSZ or YYYYMMDDTHHMMSS
  const dtMatch = clean.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})(Z)?$/);
  if (dtMatch) {
    const [, y, mo, d, h, mi, s, z] = dtMatch;
    if (z) {
      return new Date(`${y}-${mo}-${d}T${h}:${mi}:${s}Z`).toISOString();
    }
    if (tzid) {
      const zoned = zonedWallTimeToIso(
        Number(y),
        Number(mo),
        Number(d),
        Number(h),
        Number(mi),
        Number(s),
        tzid,
      );
      if (zoned) return zoned;
    }
    return new Date(
      Number(y),
      Number(mo) - 1,
      Number(d),
      Number(h),
      Number(mi),
      Number(s),
    ).toISOString();
  }
  // All-day YYYYMMDD
  const dateMatch = clean.match(/^(\d{4})(\d{2})(\d{2})$/);
  if (dateMatch) {
    const [, y, mo, d] = dateMatch;
    if (tzid) {
      const zoned = zonedWallTimeToIso(Number(y), Number(mo), Number(d), 9, 0, 0, tzid);
      if (zoned) return zoned;
    }
    return new Date(Number(y), Number(mo) - 1, Number(d), 9, 0, 0).toISOString();
  }
  return null;
}

function formatIcsUtc(iso: string): string {
  const d = new Date(iso);
  return d
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}Z$/, 'Z');
}

export function parseIcs(raw: string): CalendarEventDraft[] {
  const lines = unfoldIcsLines(raw);
  const events: CalendarEventDraft[] = [];
  let current: Partial<CalendarEventDraft> | null = null;

  for (const line of lines) {
    if (line === 'BEGIN:VEVENT') {
      current = {};
      continue;
    }
    if (line === 'END:VEVENT') {
      if (current?.title && current.startsAt) {
        events.push({
          title: current.title,
          startsAt: current.startsAt,
          endsAt: current.endsAt ?? null,
          location: current.location ?? null,
          notes: current.notes ?? null,
          externalUid: current.externalUid ?? null,
        });
      }
      current = null;
      continue;
    }
    if (!current) continue;

    const colon = line.indexOf(':');
    if (colon === -1) continue;
    const [rawKey, ...paramParts] = line.slice(0, colon).split(';');
    const key = rawKey.toUpperCase();
    const tzidParam = paramParts.find((p) => p.toUpperCase().startsWith('TZID='));
    const tzid = tzidParam ? tzidParam.slice(5).trim() : undefined;
    const val = line.slice(colon + 1);

    if (key === 'UID') current.externalUid = val.trim() || null;
    else if (key === 'SUMMARY') current.title = unescapeIcsText(val);
    else if (key === 'LOCATION') current.location = unescapeIcsText(val) || null;
    else if (key === 'DESCRIPTION') current.notes = unescapeIcsText(val) || null;
    else if (key === 'DTSTART') current.startsAt = parseIcsDate(val, tzid) ?? undefined;
    else if (key === 'DTEND') current.endsAt = parseIcsDate(val, tzid);
  }

  return events;
}

export function buildIcs(
  events: Array<{
    id: string;
    title: string;
    location: string | null;
    startsAt: string;
    endsAt: string | null;
    notes: string | null;
    externalUid: string | null;
  }>,
): string {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//krk_map//Viewing Planner//EN',
    'CALSCALE:GREGORIAN',
  ];

  for (const ev of events) {
    lines.push('BEGIN:VEVENT');
    lines.push(`UID:${ev.externalUid || `${ev.id}@krk-map`}`);
    lines.push(`DTSTAMP:${formatIcsUtc(new Date().toISOString())}`);
    lines.push(`DTSTART:${formatIcsUtc(ev.startsAt)}`);
    if (ev.endsAt) lines.push(`DTEND:${formatIcsUtc(ev.endsAt)}`);
    lines.push(`SUMMARY:${escapeIcsText(ev.title)}`);
    if (ev.location) lines.push(`LOCATION:${escapeIcsText(ev.location)}`);
    if (ev.notes) lines.push(`DESCRIPTION:${escapeIcsText(ev.notes)}`);
    lines.push('END:VEVENT');
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

export function haversineKm(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number },
): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat +
    Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * sinLng * sinLng;
  return R * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

export interface RouteEndpoint {
  lat?: number | null;
  lng?: number | null;
  label?: string | null;
}

function formatEndpoint(ep: RouteEndpoint): string | null {
  if (ep.lat != null && ep.lng != null) return `${ep.lat},${ep.lng}`;
  return ep.label?.trim() || null;
}

export function googleMapsDirectionsUrl(
  origin: RouteEndpoint,
  destination: RouteEndpoint,
  travelmode: 'transit' | 'walking' | 'driving' = 'transit',
): string | null {
  const o = formatEndpoint(origin);
  const d = formatEndpoint(destination);
  if (!o || !d) return null;
  const params = new URLSearchParams({
    api: '1',
    origin: o,
    destination: d,
    travelmode,
  });
  return `https://www.google.com/maps/dir/?${params.toString()}`;
}

export function googleMapsDayRouteUrl(
  stops: RouteEndpoint[],
  travelmode: 'transit' | 'walking' | 'driving' = 'transit',
): string | null {
  const formatted = stops.map(formatEndpoint).filter((x): x is string => x !== null);
  if (formatted.length < 2) return null;
  const params = new URLSearchParams({
    api: '1',
    origin: formatted[0],
    destination: formatted[formatted.length - 1],
    travelmode,
  });
  if (formatted.length > 2) {
    params.set('waypoints', formatted.slice(1, -1).join('|'));
  }
  return `https://www.google.com/maps/dir/?${params.toString()}`;
}

export function localDayKey(input: string | Date): string {
  const d = input instanceof Date ? input : new Date(input);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
