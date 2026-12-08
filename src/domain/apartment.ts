export const LISTING_SOURCES = ['olx', 'otodom', 'other'] as const;
export type ListingSource = (typeof LISTING_SOURCES)[number];

export const APARTMENT_STATUSES = ['new', 'favorite', 'contacted', 'rejected'] as const;
export type ApartmentStatus = (typeof APARTMENT_STATUSES)[number];

export const HEATING_TYPES = ['district', 'gas', 'electric', 'other'] as const;
export type HeatingType = (typeof HEATING_TYPES)[number];

export const ADVERTISER_TYPES = ['private', 'agency'] as const;
export type AdvertiserType = (typeof ADVERTISER_TYPES)[number];

export type ScrapeStatus = 'pending' | 'success' | 'failed';

export interface Apartment {
  id: string;
  url: string;
  source: ListingSource;
  title: string | null;
  rawNote: string;

  district: string | null;
  street: string | null;
  lat: number;
  lng: number;

  price: number | null;
  currency: string;
  adminFee: number | null;
  mediaFee: number | null;
  electricityFee: number | null;
  gasFee: number | null;
  utilitiesNote: string | null;
  deposit: number | null;
  commissionFee: number | null;
  commissionNote: string | null;
  totalMonthly: number | null;

  areaM2: number | null;
  rooms: number | null;
  floor: number | null;
  totalFloors: number | null;
  heating: HeatingType | null;
  availableFrom: string | null;
  advertiserType: AdvertiserType | null;
  contact: string | null;
  elevator: boolean | null;
  petsAllowed: boolean | null;
  kidsAllowed: boolean | null;
  balcony: boolean | null;
  garden: boolean | null;
  cellar: boolean | null;
  parking: boolean | null;
  duplex: boolean | null;
  isTop: boolean;
  furnished: boolean | null;

  description: string | null;
  rawContent: string | null;
  images: string[];
  remoteImages: string[];
  scrapeStatus: ScrapeStatus;
  scrapeError: string | null;
  lastScrapedAt: string | null;
  version: number;

  status: ApartmentStatus;
  userNotes: string | null;
  questions: string[];

  createdAt: string;
  updatedAt: string;
}

/** Fields the system manages; everything else is user-editable. */
type SystemField = 'id' | 'version' | 'createdAt' | 'updatedAt';
export type ApartmentDraft = Partial<Omit<Apartment, SystemField>> &
  Pick<Apartment, 'url' | 'rawNote' | 'lat' | 'lng'>;
export type ApartmentPatch = Partial<Omit<Apartment, SystemField | 'url' | 'source'>>;
export type ApartmentSummary = Pick<
  Apartment,
  'id' | 'url' | 'title' | 'district' | 'street' | 'lat' | 'lng'
>;

export function detectSource(url: string): ListingSource {
  if (url.includes('olx.pl')) return 'olx';
  if (url.includes('otodom.pl')) return 'otodom';
  return 'other';
}

export function primaryImage(a: Pick<Apartment, 'images' | 'remoteImages'>): string | undefined {
  return a.images[0] ?? a.remoteImages[0];
}

export function gallery(a: Pick<Apartment, 'images' | 'remoteImages'>): string[] {
  return a.images.length > 0 ? a.images : a.remoteImages;
}

export function safeExternalUrl(url: string): string {
  return /^https?:\/\//i.test(url) ? url : '#';
}

export function effectiveTotalMonthly(
  a: Pick<
    Apartment,
    'price' | 'adminFee' | 'mediaFee' | 'electricityFee' | 'gasFee' | 'totalMonthly'
  >,
): number | null {
  if (a.totalMonthly != null) return a.totalMonthly;
  if (a.price == null) return null;
  const extras = (a.adminFee ?? 0) + (a.mediaFee ?? 0) + (a.electricityFee ?? 0) + (a.gasFee ?? 0);
  return a.price + extras;
}

export function pricePerM2(
  a: Pick<
    Apartment,
    'price' | 'adminFee' | 'mediaFee' | 'electricityFee' | 'gasFee' | 'totalMonthly' | 'areaM2'
  >,
): number | null {
  const total = effectiveTotalMonthly(a);
  if (total == null || a.areaM2 == null || a.areaM2 <= 0) return null;
  return Math.round(total / a.areaM2);
}
