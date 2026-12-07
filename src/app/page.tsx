import { apartmentService } from '@/server/services/apartment.service';
import { env } from '@/config/env';
import ApartmentMap from '@/features/map/components/ApartmentMap';

export default async function HomePage() {
  const apartments = await apartmentService.list();
  return (
    <ApartmentMap
      initialApartments={apartments}
      apiKey={env.googleMapsApiKey}
      mapId={env.googleMapsMapId}
    />
  );
}
