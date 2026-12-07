import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildIcs,
  googleMapsDayRouteUrl,
  googleMapsDirectionsUrl,
  haversineKm,
  parseIcs,
} from './ics.ts';

test('parseIcs parses VEVENTs including folded lines, TZID, and escaped text', () => {
  const sample = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'BEGIN:VEVENT',
    'UID:evt-1@icloud.com',
    'DTSTART;TZID=Europe/Warsaw:20261209T180000',
    'DTEND;TZID=Europe/Warsaw:20261209T183000',
    'SUMMARY:Viewing\\, Grzegórzki',
    'LOCATION:ul. Mogilska 10\\, Kraków',
    'DESCRIPTION:Line 1\\n',
    ' Line 2',
    'END:VEVENT',
    'BEGIN:VEVENT',
    'UID:evt-2@google.com',
    'DTSTART:20261210T100000Z',
    'SUMMARY:Work sync',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const parsed = parseIcs(sample);
  assert.equal(parsed.length, 2);
  assert.equal(parsed[0].externalUid, 'evt-1@icloud.com');
  assert.equal(parsed[0].title, 'Viewing, Grzegórzki');
  assert.equal(parsed[0].location, 'ul. Mogilska 10, Kraków');
  assert.equal(parsed[0].notes, 'Line 1\nLine 2');
  // 2026-12-09 18:00 Europe/Warsaw (CET = UTC+1) -> 17:00Z
  assert.equal(parsed[0].startsAt, '2026-12-09T17:00:00.000Z');
  assert.equal(parsed[0].endsAt, '2026-12-09T17:30:00.000Z');
  assert.equal(parsed[1].externalUid, 'evt-2@google.com');
  assert.equal(parsed[1].startsAt, '2026-12-10T10:00:00.000Z');
});

test('buildIcs round-trips events into valid VCALENDAR output', () => {
  const ics = buildIcs([
    {
      id: '1',
      title: 'Flat viewing',
      location: 'Kraków, Kazmierz',
      startsAt: '2026-12-09T17:00:00.000Z',
      endsAt: '2026-12-09T17:30:00.000Z',
      notes: 'Ask about heating',
      externalUid: null,
    },
  ]);

  assert.match(ics, /BEGIN:VCALENDAR/);
  assert.match(ics, /BEGIN:VEVENT/);
  assert.match(ics, /SUMMARY:Flat viewing/);
  assert.match(ics, /DTSTART:20261209T170000Z/);
  assert.match(ics, /END:VCALENDAR/);
});

test('haversineKm and googleMapsDirectionsUrl compute distance and transit URL', () => {
  const km = haversineKm({ lat: 50.0647, lng: 19.945 }, { lat: 50.0497, lng: 19.9445 });
  assert.ok(km > 1.4 && km < 1.9);

  const url = googleMapsDirectionsUrl(
    { lat: 50.0647, lng: 19.945, label: 'Start' },
    { label: 'ul. Mogilska 10, Kraków' },
  );
  assert.equal(
    url,
    'https://www.google.com/maps/dir/?api=1&origin=50.0647%2C19.945&destination=ul.+Mogilska+10%2C+Krak%C3%B3w&travelmode=transit',
  );

  const dayUrl = googleMapsDayRouteUrl([
    { lat: 50.06, lng: 19.94 },
    { label: 'Stop 2' },
    { lat: 50.05, lng: 19.95 },
  ]);
  assert.ok(dayUrl?.includes('waypoints=Stop+2'));
});
