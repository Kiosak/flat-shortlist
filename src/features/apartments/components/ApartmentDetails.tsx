'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Pencil,
  Phone,
  RefreshCw,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useAdmin } from '@/components/AdminProvider';
import { PhotoCarousel } from '@/components/PhotoCarousel';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { gallery, safeExternalUrl, type Apartment } from '@/domain/apartment';
import type { CalendarEvent } from '@/domain/calendar';
import { apartmentsApi } from '../api';
import { formatArea, formatPrice } from '../format';
import { AmenityBadges } from './AmenityBadges';
import { ApartmentViewingsCard } from './ApartmentViewingsCard';
import { EditApartmentSheet } from './EditApartmentSheet';
import { QuestionsCard } from './QuestionsCard';
import { SourceBadges } from './SourceBadges';
import { StatusActions } from './StatusActions';

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  if (value === null || value === undefined || value === '' || value === '—') return null;
  return (
    <div className="flex items-center justify-between gap-4 border-b border-border py-2 text-sm last:border-b-0">
      <span className="text-muted-foreground">{label}</span>
      <span className="text-right font-medium text-foreground">{value}</span>
    </div>
  );
}

function Lightbox({
  photos,
  index,
  onClose,
  onChange,
}: {
  photos: string[];
  index: number;
  onClose: () => void;
  onChange: (next: number) => void;
}) {
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') onChange((index - 1 + photos.length) % photos.length);
      if (e.key === 'ArrowRight') onChange((index + 1) % photos.length);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [index, photos.length, onClose, onChange]);

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 backdrop-blur-xs"
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Close"
        className="absolute right-4 top-4 rounded-full bg-white/15 p-2 text-white hover:bg-white/25"
      >
        <X className="h-5 w-5" />
      </button>

      {photos.length > 1 && (
        <>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onChange((index - 1 + photos.length) % photos.length);
            }}
            aria-label="Previous"
            className="absolute left-4 top-1/2 -translate-y-1/2 rounded-full bg-white/15 p-2.5 text-white hover:bg-white/25"
          >
            <ChevronLeft className="h-6 w-6" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onChange((index + 1) % photos.length);
            }}
            aria-label="Next"
            className="absolute right-4 top-1/2 -translate-y-1/2 rounded-full bg-white/15 p-2.5 text-white hover:bg-white/25"
          >
            <ChevronRight className="h-6 w-6" />
          </button>
        </>
      )}

      {/* eslint-disable-next-line @next/next/no-img-element -- full-screen lightbox */}
      <img
        src={photos[index]}
        alt=""
        onClick={(e) => e.stopPropagation()}
        className="max-h-[88dvh] max-w-[92vw] rounded-lg object-contain"
      />
      <span className="absolute bottom-4 rounded-full bg-black/60 px-3 py-1 text-xs font-medium text-white">
        {index + 1} / {photos.length}
      </span>
    </div>
  );
}

export default function ApartmentDetails({
  initialApartment,
  initialEvents = [],
}: {
  initialApartment: Apartment;
  initialEvents?: CalendarEvent[];
}) {
  const router = useRouter();
  const { isAdmin } = useAdmin();
  const tApp = useTranslations('app');
  const t = useTranslations('apartment');
  const [apt, setApt] = useState(initialApartment);
  const [notes, setNotes] = useState(apt.userNotes ?? '');
  const [busy, setBusy] = useState<'save' | 'scrape' | 'delete' | null>(null);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [editOpen, setEditOpen] = useState(false);

  const isScraping = busy === 'scrape' || apt.scrapeStatus === 'pending';

  useEffect(() => {
    if (apt.scrapeStatus !== 'pending') return;
    const timer = setInterval(() => {
      void apartmentsApi
        .get(apt.id)
        .then(setApt)
        .catch(() => {});
    }, 2_500);
    return () => clearInterval(timer);
  }, [apt.id, apt.scrapeStatus]);

  const photos = gallery(apt);

  async function run(kind: 'save' | 'scrape', action: () => Promise<Apartment>) {
    setBusy(kind);
    try {
      setApt(await action());
    } finally {
      setBusy(null);
    }
  }

  async function remove() {
    if (!confirm(t('deleteConfirm'))) return;
    setBusy('delete');
    try {
      await apartmentsApi.remove(apt.id);
      router.push('/');
      router.refresh();
    } catch {
      setBusy(null);
    }
  }

  const floorLabel =
    apt.floor == null
      ? null
      : apt.floor === 0
        ? t('groundFloor')
        : apt.totalFloors
          ? `${apt.floor} / ${apt.totalFloors}`
          : t('floorShort', { floor: apt.floor });

  const feeSum =
    (apt.price ?? 0) +
    (apt.adminFee ?? 0) +
    (apt.mediaFee ?? 0) +
    (apt.electricityFee ?? 0) +
    (apt.gasFee ?? 0);
  const hasExtraFees =
    apt.adminFee != null ||
    apt.mediaFee != null ||
    apt.electricityFee != null ||
    apt.gasFee != null;
  const computedTotalMonthly =
    apt.totalMonthly ?? (apt.price != null && hasExtraFees ? feeSum : null);

  return (
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
      <nav className="flex flex-wrap items-center justify-between gap-2">
        <Link href="/" className={buttonVariants({ variant: 'outline', size: 'sm' })}>
          <ArrowLeft className="h-4 w-4" /> {tApp('backToMap')}
        </Link>
        <div className="flex items-center gap-2">
          {isAdmin && (
            <Button variant="outline" size="sm" disabled={!!busy} onClick={() => setEditOpen(true)}>
              <Pencil className="h-4 w-4" strokeWidth={1.5} />
              <span className="hidden sm:inline">{t('edit')}</span>
            </Button>
          )}
          {isAdmin && (
            <Button
              variant="outline"
              size="sm"
              disabled={!!busy || isScraping}
              onClick={() => run('scrape', () => apartmentsApi.scrape(apt.id))}
            >
              <RefreshCw className={isScraping ? 'h-4 w-4 animate-spin' : 'h-4 w-4'} />
              <span className="hidden sm:inline">{t('refreshFromSite')}</span>
            </Button>
          )}
          <a
            href={safeExternalUrl(apt.url)}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonVariants({ size: 'sm' })}
          >
            <ExternalLink className="h-4 w-4" /> {apt.source.toUpperCase()}
          </a>
          {isAdmin && (
            <Button
              variant="destructive"
              size="sm"
              disabled={!!busy}
              aria-label={t('delete')}
              onClick={remove}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          )}
        </div>
      </nav>

      {apt.scrapeStatus === 'pending' && (
        <div className="flex items-center gap-2 rounded-xl border bg-muted/60 px-4 py-3 text-sm text-muted-foreground">
          <RefreshCw className="h-4 w-4 animate-spin shrink-0" />
          <span>{t('scrapingInBackground')}</span>
        </div>
      )}

      {/* Gallery: Carousel on mobile, Otodom mosaic on desktop + click for fullscreen lightbox */}
      {photos.length > 0 && (
        <>
          <div className="sm:hidden">
            <PhotoCarousel photos={photos} onPhotoClick={setLightboxIdx} />
          </div>
          <div className="hidden gap-2 overflow-hidden rounded-2xl sm:grid sm:grid-cols-4 sm:grid-rows-2 sm:h-[400px]">
            <button
              type="button"
              onClick={() => setLightboxIdx(0)}
              className="relative col-span-2 row-span-2 overflow-hidden bg-muted"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={photos[0]}
                alt=""
                className="h-full w-full object-cover transition-opacity hover:opacity-90"
              />
            </button>
            {photos.slice(1, 5).map((src, i) => {
              const isLastVisible = i === 3 && photos.length > 5;
              return (
                <button
                  key={src}
                  type="button"
                  onClick={() => setLightboxIdx(i + 1)}
                  className="relative overflow-hidden bg-muted"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={src}
                    alt=""
                    className="h-full w-full object-cover transition-opacity hover:opacity-90"
                  />
                  {isLastVisible && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/50 text-sm font-semibold text-white">
                      {t('allPhotos', { count: photos.length })}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </>
      )}

      {/* Header + Price Banner */}
      <header className="space-y-3 rounded-2xl border bg-card p-4 sm:p-6">
        <SourceBadges apartment={apt} />
        <h1 className="text-xl font-medium tracking-tight text-foreground sm:text-2xl">
          {apt.title ?? t('untitled')}
        </h1>
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 tabular-nums">
          <span className="text-2xl font-semibold text-foreground sm:text-3xl">
            {formatPrice(apt.price, apt.currency)}
          </span>
          {apt.adminFee != null && (
            <span className="text-sm text-muted-foreground">
              + {t('adminFee')}: {formatPrice(apt.adminFee, apt.currency)}
            </span>
          )}
          {apt.street && <span className="text-sm text-muted-foreground">• {apt.street}</span>}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <StatusActions
            apartment={apt}
            onChange={(status) => run('save', () => apartmentsApi.update(apt.id, { status }))}
            onToggleTop={() =>
              run('save', () => apartmentsApi.update(apt.id, { isTop: !apt.isTop }))
            }
          />
          {apt.contact && (
            <span className="inline-flex items-center gap-1.5 rounded-md border bg-muted/60 px-3 py-1 text-xs font-medium text-foreground">
              <Phone className="h-4 w-4 text-muted-foreground" strokeWidth={1.5} /> {apt.contact}
            </span>
          )}
        </div>
      </header>

      {/* Finances & Specs: 2 columns on desktop, clean stacked Otodom rows on mobile */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">{t('finances')}</CardTitle>
          </CardHeader>
          <CardContent>
            <Row
              label={t('totalPrice')}
              value={
                computedTotalMonthly != null
                  ? formatPrice(computedTotalMonthly, apt.currency)
                  : null
              }
            />
            <Row label={t('rent')} value={formatPrice(apt.price, apt.currency)} />
            <Row
              label={t('adminFee')}
              value={apt.adminFee != null ? formatPrice(apt.adminFee, apt.currency) : null}
            />
            <Row
              label={t('mediaFee')}
              value={apt.mediaFee != null ? formatPrice(apt.mediaFee, apt.currency) : null}
            />
            <Row
              label={t('electricityFee')}
              value={
                apt.electricityFee != null ? formatPrice(apt.electricityFee, apt.currency) : null
              }
            />
            <Row
              label={t('gasFee')}
              value={apt.gasFee != null ? formatPrice(apt.gasFee, apt.currency) : null}
            />
            <Row
              label={t('deposit')}
              value={apt.deposit != null ? formatPrice(apt.deposit, apt.currency) : null}
            />
            <Row
              label={t('commission')}
              value={
                apt.commissionFee != null
                  ? formatPrice(apt.commissionFee, apt.currency)
                  : apt.commissionNote
              }
            />
            <Row label={t('extra')} value={apt.utilitiesNote} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">{t('specs')}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <Row label={t('area')} value={formatArea(apt.areaM2)} />
              <Row label={t('rooms')} value={apt.rooms} />
              <Row label={t('floor')} value={floorLabel} />
              <Row
                label={t('elevator')}
                value={apt.elevator == null ? null : apt.elevator ? t('yes') : t('no')}
              />
              <Row
                label={t('heating')}
                value={apt.heating ? t(`heatingTypes.${apt.heating}`) : null}
              />
              <Row label={t('availableFrom')} value={apt.availableFrom} />
              <Row
                label={t('advertiserType')}
                value={apt.advertiserType ? t(`advertiserTypes.${apt.advertiserType}`) : null}
              />
            </div>
            <AmenityBadges apartment={apt} />
          </CardContent>
        </Card>
      </div>

      {isAdmin && <ApartmentViewingsCard apartment={apt} initialEvents={initialEvents} />}

      {isAdmin && (
        <QuestionsCard
          questions={apt.questions ?? []}
          disabled={!!busy}
          onChange={(questions) => run('save', () => apartmentsApi.update(apt.id, { questions }))}
        />
      )}

      {apt.description && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">{t('description')}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground/90">
              {apt.description}
            </p>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">{t('notes')}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <pre className="whitespace-pre-wrap rounded-lg border bg-muted p-3 text-xs text-foreground">
            {apt.rawNote}
          </pre>
          {isAdmin ? (
            <div className="space-y-2">
              <Label htmlFor="userNotes">{t('myComments')}</Label>
              <Textarea
                id="userNotes"
                rows={4}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
              <Button
                size="sm"
                disabled={!!busy}
                onClick={() =>
                  run('save', () => apartmentsApi.update(apt.id, { userNotes: notes }))
                }
              >
                <Save className="h-4 w-4" /> {busy === 'save' ? t('saving') : t('save')}
              </Button>
            </div>
          ) : (
            apt.userNotes && (
              <p className="whitespace-pre-wrap text-sm text-foreground/90">{apt.userNotes}</p>
            )
          )}
        </CardContent>
      </Card>

      {lightboxIdx !== null && (
        <Lightbox
          photos={photos}
          index={lightboxIdx}
          onClose={() => setLightboxIdx(null)}
          onChange={setLightboxIdx}
        />
      )}

      {isAdmin && (
        <EditApartmentSheet
          key={`${apt.id}-${apt.version}`}
          apartment={apt}
          open={editOpen}
          onOpenChange={setEditOpen}
          onSave={async (patch) => {
            await run('save', () => apartmentsApi.update(apt.id, patch));
          }}
        />
      )}
    </main>
  );
}
