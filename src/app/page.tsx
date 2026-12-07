import { ApartmentTable } from '@/features/apartments/components/ApartmentTable';
import { adminAuthService } from '@/server/auth/admin';
import { calendarRepository } from '@/server/db/calendar.repository';
import { apartmentService } from '@/server/services/apartment.service';

export default async function HomePage() {
  const [apartments, isAdmin] = await Promise.all([
    apartmentService.list(),
    adminAuthService.isAdmin(),
  ]);
  const events = isAdmin ? await calendarRepository.findAll() : [];
  return <ApartmentTable initialApartments={apartments} events={events} />;
}
