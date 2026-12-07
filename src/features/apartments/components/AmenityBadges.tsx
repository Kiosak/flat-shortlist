'use client';

import {
  Baby,
  Building2,
  Car,
  Package,
  PawPrint,
  Sofa,
  Sun,
  Trees,
  type LucideIcon,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Badge } from '@/components/ui/badge';
import type { Apartment } from '@/domain/apartment';
import { AMENITY_KEYS } from '../format';

const AMENITY_ICONS: Record<(typeof AMENITY_KEYS)[number], LucideIcon> = {
  petsAllowed: PawPrint,
  kidsAllowed: Baby,
  balcony: Sun,
  garden: Trees,
  cellar: Package,
  parking: Car,
  duplex: Building2,
  furnished: Sofa,
};

export function AmenityBadges({ apartment: a }: { apartment: Apartment }) {
  const t = useTranslations('apartment');
  const active = AMENITY_KEYS.filter((key) => a[key]);

  if (active.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-2">
      {active.map((key) => {
        const Icon = AMENITY_ICONS[key];
        return (
          <Badge key={key} variant="secondary" className="gap-1.5 py-1">
            <Icon className="h-3.5 w-3.5 text-slate-500" />
            {t(`amenities.${key}`)}
          </Badge>
        );
      })}
    </div>
  );
}
