import { ApartmentTable } from '@/features/apartments/components/ApartmentTable';
import { adminAuthService } from '@/server/auth/admin';
import { calendarRepository } from '@/server/db/calendar.repository';
import { apartmentService } from '@/server/services/apartment.service';

export default async function HomePage() {
  const isAdmin = await adminAuthService.isAdmin();
  const [apartments, events] = await Promise.all([
    apartmentService.list(),
    isAdmin ? calendarRepository.findAll() : Promise.resolve([]),
  ]);
  return <ApartmentTable initialApartments={apartments} events={events} />;
}
