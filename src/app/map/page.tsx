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
  const [{ focus, date }, apartments, isAdmin] = await Promise.all([
    searchParams,
    apartmentService.list(),
    adminAuthService.isAdmin(),
  ]);

  let dayEvents: Awaited<ReturnType<typeof calendarRepository.findByDateRange>> = [];
  if (date && isAdmin && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
    const base = new Date(`${date}T00:00:00Z`);
    if (!Number.isNaN(base.getTime())) {
      const from = new Date(base.getTime() - 24 * 60 * 60 * 1000);
      const to = new Date(base.getTime() + 2 * 24 * 60 * 60 * 1000);
      dayEvents = await calendarRepository.findByDateRange(from, to);
    }
  }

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
