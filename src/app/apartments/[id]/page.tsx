import { notFound } from 'next/navigation';
import { apartmentService } from '@/server/services/apartment.service';
import { NotFoundError } from '@/server/errors';
import ApartmentDetails from '@/features/apartments/components/ApartmentDetails';

export default async function ApartmentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const apartment = await apartmentService.get(id).catch((err) => {
    if (err instanceof NotFoundError) notFound();
    throw err;
  });
  return <ApartmentDetails initialApartment={apartment} />;
}
