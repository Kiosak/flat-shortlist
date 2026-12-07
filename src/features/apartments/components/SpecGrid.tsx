'use client';

import { ArrowUpDown, DoorOpen, Layers, Maximize2, type LucideIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { Apartment } from '@/domain/apartment';
import { formatArea } from '../format';
import { AmenityBadges } from './AmenityBadges';

function SpecItem({
  icon: Icon,
  label,
  value,
}: {
  icon: LucideIcon;
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1 rounded-xl border bg-card px-3 py-2.5">
      <div className="flex items-center gap-1.5 text-muted-foreground">
        <Icon className="h-3.5 w-3.5 shrink-0" />
        <span className="truncate text-xs font-medium uppercase tracking-wide">{label}</span>
      </div>
      <span className="truncate text-base font-semibold text-foreground sm:text-sm">
        {value ?? '—'}
      </span>
    </div>
  );
}

export function SpecGrid({ apartment: a }: { apartment: Apartment }) {
  const t = useTranslations('apartment');
  const floorLabel =
    a.floor == null ? '—' : a.floor === 0 ? t('groundFloor') : t('floorShort', { floor: a.floor });

  return (
    <div className="space-y-2.5">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">{t('specs')}</h3>
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <SpecItem icon={Maximize2} label={t('area')} value={formatArea(a.areaM2)} />
        <SpecItem icon={DoorOpen} label={t('rooms')} value={a.rooms ?? '—'} />
        <SpecItem icon={Layers} label={t('floor')} value={floorLabel} />
        <SpecItem
          icon={ArrowUpDown}
          label={t('elevator')}
          value={a.elevator == null ? '—' : a.elevator ? t('yes') : t('no')}
        />
      </div>
      <AmenityBadges apartment={a} />
    </div>
  );
}
