import { notFound } from 'next/navigation';
import ApartmentDetails from '@/features/apartments/components/ApartmentDetails';
import { adminAuthService } from '@/server/auth/admin';
import { calendarRepository } from '@/server/db/calendar.repository';
import { NotFoundError } from '@/server/errors';
import { apartmentService } from '@/server/services/apartment.service';

export default async function ApartmentPage({ params }: { params: Promise<{ id: string }> }) {
  const [{ id }, isAdmin] = await Promise.all([params, adminAuthService.isAdmin()]);
  const [apartment, events] = await Promise.all([
    apartmentService.get(id).catch((err) => {
      if (err instanceof NotFoundError) notFound();
      throw err;
    }),
    isAdmin ? calendarRepository.findByApartmentId(id) : Promise.resolve([]),
  ]);
  return <ApartmentDetails initialApartment={apartment} initialEvents={events} />;
}
