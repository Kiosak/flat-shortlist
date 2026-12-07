'use client';

import { Flame, PhoneCall, Star } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useAdmin } from '@/components/AdminProvider';
import { Button } from '@/components/ui/button';
import type { Apartment, ApartmentStatus } from '@/domain/apartment';

type Props = {
  apartment: Apartment;
  onChange: (status: ApartmentStatus) => void;
  onToggleTop?: () => void;
};

export function StatusActions({ apartment, onChange, onToggleTop }: Props) {
  const { isAdmin } = useAdmin();
  const t = useTranslations('apartment');
  if (!isAdmin) return null;
  const toggle = (s: ApartmentStatus) => onChange(apartment.status === s ? 'new' : s);

  return (
    <div className="flex flex-wrap items-center gap-2">
      {onToggleTop && (
        <Button
          size="sm"
          variant={apartment.isTop ? 'destructive' : 'outline'}
          onClick={onToggleTop}
        >
          <Flame className="h-4 w-4" strokeWidth={1.5} /> {t('top')}
        </Button>
      )}
      <Button
        size="sm"
        variant={apartment.status === 'contacted' ? 'default' : 'outline'}
        onClick={() => toggle('contacted')}
      >
        <PhoneCall className="h-4 w-4" strokeWidth={1.5} /> {t('contacted')}
      </Button>
      <Button
        size="sm"
        variant={apartment.status === 'favorite' ? 'default' : 'outline'}
        onClick={() => toggle('favorite')}
      >
        <Star className="h-4 w-4" strokeWidth={1.5} /> {t('favorite')}
      </Button>
      <Button
        size="sm"
        variant={apartment.status === 'rejected' ? 'destructive' : 'outline'}
        onClick={() => toggle('rejected')}
      >
        {t('reject')}
      </Button>
    </div>
  );
}
