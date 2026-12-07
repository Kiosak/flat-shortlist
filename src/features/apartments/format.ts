import type { Apartment } from '@/domain/apartment';

const CURRENCY_SYMBOLS: Record<string, string> = {
  PLN: 'zł',
  EUR: '€',
  USD: '$',
  UAH: '₴',
  GBP: '£',
};

export const formatPrice = (v: number | null, currency = 'PLN') => {
  if (v == null) return '—';
  const symbol = CURRENCY_SYMBOLS[currency.toUpperCase()] ?? currency;
  return `${v.toLocaleString('pl-PL')} ${symbol}`;
};
export const formatArea = (v: number | null) => (v == null ? '—' : `${v} m²`);

export function formatLocation(a: Pick<Apartment, 'district' | 'street'>): string {
  return [a.district, a.street].filter(Boolean).join(' • ') || '—';
}

/** Boolean amenity keys shown as badges, in display order. */
export const AMENITY_KEYS = [
  'petsAllowed',
  'kidsAllowed',
  'balcony',
  'garden',
  'cellar',
  'parking',
  'duplex',
  'furnished',
] as const satisfies readonly (keyof Apartment)[];
