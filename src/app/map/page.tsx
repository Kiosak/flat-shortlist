import { env } from '@/config/env';
import ApartmentMap from '@/features/map/components/ApartmentMap';
import { adminAuthService } from '@/server/auth/admin';
import { calendarRepository } from '@/server/db/calendar.repository';
import { apartmentService } from '@/server/services/apartment.service';

export default async function MapPage({
  searchParams,
}: {
  searchParams: Promise<{ focus?: string; date?: string }>;
}) {
  const [{ focus, date }, isAdmin] = await Promise.all([searchParams, adminAuthService.isAdmin()]);

  let dateRange: { from: Date; to: Date } | null = null;
  if (date && isAdmin && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
    const base = new Date(`${date}T00:00:00Z`);
    if (!Number.isNaN(base.getTime())) {
      dateRange = {
        from: new Date(base.getTime() - 24 * 60 * 60 * 1000),
        to: new Date(base.getTime() + 2 * 24 * 60 * 60 * 1000),
      };
    }
  }

  const [apartments, dayEvents] = await Promise.all([
    apartmentService.list(),
    dateRange
      ? calendarRepository.findByDateRange(dateRange.from, dateRange.to)
      : Promise.resolve([]),
  ]);

  return (
    <ApartmentMap
      initialApartments={apartments}
      initialFocusId={focus}
      routeDate={date}
      dayEvents={dayEvents}
      apiKey={env.googleMapsApiKey}
      mapId={env.googleMapsMapId}
    />
  );
}
