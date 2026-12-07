'use client';

import Link from 'next/link';
import { ExternalLink, RefreshCw } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useAdmin } from '@/components/AdminProvider';
import { Button, buttonVariants } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { gallery, safeExternalUrl, type Apartment, type ApartmentStatus } from '@/domain/apartment';
import { formatPrice } from '@/features/apartments/format';
import { PhotoCarousel } from '@/components/PhotoCarousel';
import { SourceBadges } from '@/features/apartments/components/SourceBadges';
import { SpecGrid } from '@/features/apartments/components/SpecGrid';
import { StatusActions } from '@/features/apartments/components/StatusActions';

type Props = {
  apartment: Apartment | null;
  scraping: boolean;
  onClose: () => void;
  onScrape: () => void;
  onStatusChange: (status: ApartmentStatus) => void;
  onToggleTop: () => void;
};

export function ApartmentSheet({
  apartment: a,
  scraping,
  onClose,
  onScrape,
  onStatusChange,
  onToggleTop,
}: Props) {
  const { isAdmin } = useAdmin();
  const t = useTranslations('apartment');

  const cleanNote = a?.rawNote
    .split(/\r?\n/)
    .filter((line) => !/^https?:\/\//.test(line.trim()))
    .join('\n')
    .trim();

  return (
    <Sheet open={!!a} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="flex h-full flex-col gap-0 p-0 data-[side=right]:w-[88vw] data-[side=right]:sm:max-w-xl">
        {a && (
          <>
            <div className="flex-1 space-y-5 overflow-y-auto px-5 pb-6 pt-5">
              <SheetHeader className="space-y-2 p-0 pr-8">
                <SourceBadges apartment={a} />
                <SheetTitle className="text-left text-lg leading-snug">
                  {a.title ?? t('untitled')}
                </SheetTitle>
                <SheetDescription className="text-left text-sm">
                  {a.street ?? a.district ?? '—'}
                </SheetDescription>
              </SheetHeader>

              <PhotoCarousel key={a.id} photos={gallery(a)} />

              <div className="space-y-3 rounded-xl border bg-muted/50 p-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      {t('rent')}
                    </div>
                    <div className="text-2xl font-bold text-foreground">
                      {formatPrice(a.price, a.currency)}
                    </div>
                  </div>
                  {a.deposit != null && (
                    <div className="text-right">
                      <div className="text-xs text-muted-foreground">{t('deposit')}</div>
                      <div className="text-sm font-semibold text-foreground">
                        {formatPrice(a.deposit, a.currency)}
                      </div>
                    </div>
                  )}
                </div>

                {(a.utilitiesNote || a.commissionNote) && (
                  <div className="flex flex-wrap gap-x-4 gap-y-1 border-t pt-2.5 text-xs">
                    {a.utilitiesNote && (
                      <span className="text-muted-foreground">
                        <strong className="font-medium text-foreground">{t('extra')}:</strong>{' '}
                        {a.utilitiesNote}
                      </span>
                    )}
                    {a.commissionNote && (
                      <span className="font-medium text-emerald-500">{a.commissionNote}</span>
                    )}
                  </div>
                )}
              </div>

              <StatusActions apartment={a} onChange={onStatusChange} onToggleTop={onToggleTop} />

              <SpecGrid apartment={a} />

              {cleanNote && (
                <div className="space-y-1.5">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    {t('notes')}
                  </h3>
                  <p className="whitespace-pre-wrap rounded-xl border bg-muted/50 p-3.5 text-base leading-relaxed text-foreground sm:text-sm">
                    {cleanNote}
                  </p>
                </div>
              )}

              {a.scrapeError && (
                <p className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
                  {a.scrapeError}
                </p>
              )}
            </div>

            <div className="shrink-0 border-t bg-background px-5 py-3.5">
              <div className="flex gap-2">
                <Link
                  href={`/apartments/${a.id}`}
                  className={buttonVariants({ className: 'flex-1' })}
                >
                  {t('fullPage')}
                </Link>
                {isAdmin && (
                  <Button
                    variant="outline"
                    onClick={onScrape}
                    disabled={scraping || a.scrapeStatus === 'pending'}
                  >
                    <RefreshCw
                      className={
                        scraping || a.scrapeStatus === 'pending'
                          ? 'h-4 w-4 animate-spin'
                          : 'h-4 w-4'
                      }
                    />
                    {t('scrape')}
                  </Button>
                )}
                <a
                  href={safeExternalUrl(a.url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={buttonVariants({ variant: 'secondary' })}
                >
                  <ExternalLink className="h-4 w-4" />
                  <span className="hidden sm:inline">{a.source.toUpperCase()}</span>
                </a>
              </div>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
