'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowUpDown,
  Calendar,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Home,
  MapPin,
  Search,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  effectiveTotalMonthly,
  pricePerM2,
  primaryImage,
  safeExternalUrl,
  type Apartment,
} from '@/domain/apartment';
import type { CalendarEvent } from '@/domain/calendar';
import { formatArea, formatPrice } from '../format';
import { useApartments } from '../use-apartments';

type FilterMode = 'all' | 'top' | 'favorite' | 'contacted' | 'new' | 'rejected';
type SortMode = 'newest' | 'total_asc' | 'per_m2_asc' | 'area_desc';

function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? Math.round((sorted[mid - 1] + sorted[mid]) / 2) : sorted[mid];
}

function StatusDot({
  apartment: a,
  topLabel,
  favLabel,
  contactedLabel,
  newLabel,
  rejLabel,
}: {
  apartment: Apartment;
  topLabel: string;
  favLabel: string;
  contactedLabel: string;
  newLabel: string;
  rejLabel: string;
}) {
  const cfg = a.isTop
    ? { dot: 'bg-[#E11D48]', text: topLabel }
    : a.status === 'favorite'
      ? { dot: 'bg-emerald-500', text: favLabel }
      : a.status === 'contacted'
        ? { dot: 'bg-sky-500', text: contactedLabel }
        : a.status === 'rejected'
          ? { dot: 'bg-muted-foreground/40', text: rejLabel }
          : { dot: 'bg-foreground/50', text: newLabel };

  return (
    <span className="inline-flex items-center gap-2 text-xs font-medium text-foreground">
      <span className={`h-2 w-2 shrink-0 rounded-full ${cfg.dot}`} aria-hidden="true" />
      <span>{cfg.text}</span>
    </span>
  );
}

export function ApartmentTable({
  initialApartments,
  events = [],
}: {
  initialApartments: Apartment[];
  events?: CalendarEvent[];
}) {
  const { apartments } = useApartments(initialApartments);
  const locale = useLocale();
  const t = useTranslations('apartment');
  const tTable = useTranslations('table');

  const PAGE_SIZE = 10;
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<FilterMode>('all');
  const [sort, setSort] = useState<SortMode>('newest');
  const [page, setPage] = useState(1);

  const nextViewingByApt = useMemo(() => {
    const nowIso = new Date().toISOString();
    const map = new Map<string, CalendarEvent>();
    for (const ev of events) {
      if (!ev.apartmentId || ev.startsAt < nowIso) continue;
      const existing = map.get(ev.apartmentId);
      if (!existing || ev.startsAt < existing.startsAt) {
        map.set(ev.apartmentId, ev);
      }
    }
    return map;
  }, [events]);

  const overview = useMemo(() => {
    const active = apartments.filter((a) => a.status !== 'rejected');
    const totals = active
      .map((a) => ({ apt: a, total: effectiveTotalMonthly(a) }))
      .filter((x): x is { apt: Apartment; total: number } => x.total != null && x.total > 0);
    const perM2s = active.map((a) => pricePerM2(a)).filter((v): v is number => v != null && v > 0);

    const medTotal = median(totals.map((x) => x.total));
    const medPerM2 = median(perM2s);
    const maxTotal = totals.length > 0 ? Math.max(...totals.map((x) => x.total)) : 0;
    const currency = active[0]?.currency ?? 'PLN';

    return {
      activeCount: active.length,
      medTotal,
      medPerM2,
      maxTotal,
      currency,
      bars: totals.slice(0, 18),
    };
  }, [apartments]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = apartments.filter((a) => {
      if (filter === 'top' && !a.isTop) return false;
      if (filter === 'favorite' && a.status !== 'favorite') return false;
      if (filter === 'contacted' && a.status !== 'contacted') return false;
      if (filter === 'new' && a.status !== 'new') return false;
      if (filter === 'rejected' && a.status !== 'rejected') return false;
      if (!q) return true;
      return [a.title, a.district, a.street, a.rawNote]
        .filter(Boolean)
        .some((v) => v!.toLowerCase().includes(q));
    });

    return [...list].sort((a, b) => {
      if (sort === 'total_asc') {
        return (
          (effectiveTotalMonthly(a) ?? Number.POSITIVE_INFINITY) -
          (effectiveTotalMonthly(b) ?? Number.POSITIVE_INFINITY)
        );
      }
      if (sort === 'per_m2_asc') {
        return (
          (pricePerM2(a) ?? Number.POSITIVE_INFINITY) - (pricePerM2(b) ?? Number.POSITIVE_INFINITY)
        );
      }
      if (sort === 'area_desc') {
        return (b.areaM2 ?? -1) - (a.areaM2 ?? -1);
      }
      if (a.isTop !== b.isTop) return a.isTop ? -1 : 1;
      return b.createdAt.localeCompare(a.createdAt);
    });
  }, [apartments, filter, query, sort]);

  const filters: { id: FilterMode; label: string }[] = [
    { id: 'all', label: tTable('filterAll') },
    { id: 'top', label: t('top') },
    { id: 'favorite', label: t('favorite') },
    { id: 'contacted', label: t('contacted') },
    { id: 'new', label: tTable('filterNew') },
  ];

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-xl font-medium tracking-tight text-foreground sm:text-2xl">
            {tTable('heading')}
          </h1>
          <p className="text-sm tabular-nums text-muted-foreground">
            {tTable('count', { shown: filtered.length, total: apartments.length })}
          </p>
        </div>

        <Link href="/map" className={buttonVariants({ variant: 'outline', size: 'sm' })}>
          <MapPin className="h-4 w-4" strokeWidth={1.5} />
          {tTable('openMap')}
        </Link>
      </div>

      {overview.bars.length > 0 && (
        <section className="grid grid-cols-1 gap-4 rounded-xl border bg-card p-5 lg:grid-cols-12">
          <div className="flex flex-wrap items-center gap-8 lg:col-span-5">
            <div className="space-y-1">
              <div className="text-xs text-muted-foreground">{tTable('medianMonthly')}</div>
              <div className="text-2xl font-semibold tabular-nums text-foreground">
                {formatPrice(overview.medTotal, overview.currency)}
              </div>
            </div>
            <div className="space-y-1">
              <div className="text-xs text-muted-foreground">{tTable('medianPerM2')}</div>
              <div className="text-2xl font-semibold tabular-nums text-foreground">
                {overview.medPerM2 != null ? `${overview.medPerM2} ${overview.currency}` : '—'}
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-between gap-2 border-t pt-4 lg:col-span-7 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>{tTable('costCompare')}</span>
              <span className="tabular-nums">
                {overview.activeCount} {tTable('filterAll').toLowerCase()}
              </span>
            </div>
            <div className="relative flex h-12 items-end gap-1.5">
              {overview.medTotal != null && overview.maxTotal > 0 && (
                <div
                  aria-hidden="true"
                  style={{
                    bottom: `${Math.round((overview.medTotal / overview.maxTotal) * 100)}%`,
                  }}
                  className="pointer-events-none absolute inset-x-0 border-t border-dashed border-foreground/25"
                />
              )}
              {overview.bars.map(({ apt, total }) => {
                const pct = Math.max(12, Math.round((total / overview.maxTotal) * 100));
                const tone = apt.isTop
                  ? 'bg-[#E11D48]'
                  : apt.status === 'favorite'
                    ? 'bg-emerald-500/80'
                    : 'bg-foreground/25 hover:bg-foreground/45';
                return (
                  <Link
                    key={apt.id}
                    href={`/apartments/${apt.id}`}
                    title={`${apt.title ?? t('untitled')} · ${formatPrice(total, apt.currency)}`}
                    style={{ height: `${pct}%` }}
                    className={`min-w-2 flex-1 rounded-t-xs transition-colors ${tone}`}
                  />
                );
              })}
            </div>
          </div>
        </section>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {filters.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setFilter(item.id);
                setPage(1);
              }}
              className={`h-8 rounded-md border px-3 text-xs font-medium transition-colors ${
                filter === item.id
                  ? 'border-foreground bg-foreground text-background'
                  : 'border-border bg-card text-muted-foreground hover:text-foreground'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2" suppressHydrationWarning>
          <div className="relative flex-1 sm:w-56">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              strokeWidth={1.5}
            />
            <Input
              type="search"
              autoComplete="off"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder={tTable('search')}
              className="h-8 pl-9 text-sm"
            />
          </div>

          <Select
            value={sort}
            onValueChange={(v) => {
              setSort(v as SortMode);
              setPage(1);
            }}
          >
            <SelectTrigger className="h-8 w-44 text-xs">
              <ArrowUpDown className="h-4 w-4 text-muted-foreground" strokeWidth={1.5} />
              <SelectValue>
                {sort === 'newest'
                  ? tTable('sortNewest')
                  : sort === 'total_asc'
                    ? tTable('sortTotalAsc')
                    : sort === 'per_m2_asc'
                      ? tTable('sortPerM2Asc')
                      : tTable('sortAreaDesc')}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="newest">{tTable('sortNewest')}</SelectItem>
              <SelectItem value="total_asc">{tTable('sortTotalAsc')}</SelectItem>
              <SelectItem value="per_m2_asc">{tTable('sortPerM2Asc')}</SelectItem>
              <SelectItem value="area_desc">{tTable('sortAreaDesc')}</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border bg-card p-8 text-center text-sm text-muted-foreground">
          {tTable('empty')}
        </div>
      ) : (
        <>
          <div className="hidden overflow-hidden rounded-xl border bg-card md:block">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b bg-muted/40 text-xs font-medium text-muted-foreground">
                  <th className="px-4 py-3">{tTable('colListing')}</th>
                  <th className="px-4 py-3 text-right">{tTable('colMonthly')}</th>
                  <th className="px-4 py-3 text-right">{tTable('colPerM2')}</th>
                  <th className="px-4 py-3 text-right">{tTable('colSpecs')}</th>
                  <th className="px-4 py-3">{tTable('colStatus')}</th>
                  <th className="px-4 py-3 text-right">{tTable('colActions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {paged.map((a) => {
                  const total = effectiveTotalMonthly(a);
                  const perM2 = pricePerM2(a);
                  const thumb = primaryImage(a);
                  const viewing = nextViewingByApt.get(a.id);

                  return (
                    <tr
                      key={a.id}
                      className={`transition-colors hover:bg-muted/30 ${
                        a.status === 'rejected' ? 'opacity-60' : ''
                      }`}
                    >
                      <td className="max-w-sm px-4 py-3">
                        <Link
                          href={`/apartments/${a.id}`}
                          className="group flex items-center gap-3"
                        >
                          <span className="flex h-10 w-14 shrink-0 items-center justify-center overflow-hidden rounded-md border bg-muted">
                            {thumb ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={thumb} alt="" className="h-full w-full object-cover" />
                            ) : (
                              <Home className="h-4 w-4 text-muted-foreground" strokeWidth={1.5} />
                            )}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate font-medium text-foreground group-hover:underline">
                              {a.title ?? t('untitled')}
                            </span>
                            <span className="block truncate text-xs text-muted-foreground">
                              {[a.district, a.street, a.source].filter(Boolean).join(' · ')}
                            </span>
                          </span>
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        <div className="font-medium text-foreground">
                          {formatPrice(total ?? a.price, a.currency)}
                        </div>
                        {total != null && a.price != null && total !== a.price && (
                          <div className="text-xs text-muted-foreground">
                            {formatPrice(a.price, a.currency)}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-muted-foreground">
                        {perM2 != null ? `${perM2} ${a.currency}` : '—'}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-muted-foreground">
                        {[
                          formatArea(a.areaM2),
                          a.rooms != null ? t('roomsShort', { count: a.rooms }) : null,
                          a.floor != null
                            ? a.floor === 0
                              ? t('groundFloor')
                              : t('floorShort', { floor: a.floor })
                            : null,
                        ]
                          .filter((x) => x && x !== '—')
                          .join(' · ') || '—'}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-col gap-1">
                          <StatusDot
                            apartment={a}
                            topLabel={t('top')}
                            favLabel={t('favorite')}
                            contactedLabel={t('contacted')}
                            newLabel={tTable('filterNew')}
                            rejLabel={tTable('filterRejected')}
                          />
                          {viewing && (
                            <Link
                              href="/calendar"
                              className="inline-flex items-center gap-1 text-xs tabular-nums text-muted-foreground hover:text-foreground"
                            >
                              <Calendar className="h-3.5 w-3.5" strokeWidth={1.5} />
                              <span suppressHydrationWarning>
                                {new Date(viewing.startsAt).toLocaleDateString(locale, {
                                  month: 'short',
                                  day: 'numeric',
                                })}
                              </span>
                            </Link>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <Link
                            href={`/map?focus=${a.id}`}
                            className={buttonVariants({ variant: 'ghost', size: 'icon-sm' })}
                            aria-label={tTable('openMap')}
                          >
                            <MapPin className="h-4 w-4" strokeWidth={1.5} />
                          </Link>
                          <a
                            href={safeExternalUrl(a.url)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={buttonVariants({ variant: 'ghost', size: 'icon-sm' })}
                            aria-label={a.source}
                          >
                            <ExternalLink className="h-4 w-4" strokeWidth={1.5} />
                          </a>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="space-y-3 md:hidden">
            {paged.map((a) => {
              const total = effectiveTotalMonthly(a);
              const perM2 = pricePerM2(a);
              const thumb = primaryImage(a);
              const viewing = nextViewingByApt.get(a.id);

              return (
                <div
                  key={a.id}
                  className={`flex gap-3 rounded-xl border bg-card p-3 ${
                    a.status === 'rejected' ? 'opacity-60' : ''
                  }`}
                >
                  <Link
                    href={`/apartments/${a.id}`}
                    className="flex h-20 w-24 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-muted"
                  >
                    {thumb ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={thumb} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <Home className="h-4 w-4 text-muted-foreground" strokeWidth={1.5} />
                    )}
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col justify-between gap-2">
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        href={`/apartments/${a.id}`}
                        className="min-w-0 flex-1 truncate text-sm font-medium text-foreground hover:underline"
                      >
                        {a.title ?? t('untitled')}
                      </Link>
                      <span className="shrink-0 text-sm font-semibold tabular-nums text-foreground">
                        {formatPrice(total ?? a.price, a.currency)}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                      <span className="truncate">
                        {[a.district, a.street].filter(Boolean).join(' · ') || '—'}
                      </span>
                      <span className="tabular-nums">
                        {[formatArea(a.areaM2), perM2 != null ? `${perM2} ${a.currency}/m²` : null]
                          .filter((x) => x && x !== '—')
                          .join(' · ')}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <StatusDot
                          apartment={a}
                          topLabel={t('top')}
                          favLabel={t('favorite')}
                          contactedLabel={t('contacted')}
                          newLabel={tTable('filterNew')}
                          rejLabel={tTable('filterRejected')}
                        />
                        {viewing && (
                          <span className="text-xs tabular-nums text-muted-foreground">
                            <span suppressHydrationWarning>
                              {new Date(viewing.startsAt).toLocaleDateString(locale, {
                                month: 'short',
                                day: 'numeric',
                              })}
                            </span>
                          </span>
                        )}
                      </div>
                      <Link
                        href={`/map?focus=${a.id}`}
                        className={buttonVariants({ variant: 'outline', size: 'xs' })}
                      >
                        <MapPin className="h-4 w-4" strokeWidth={1.5} />
                        {tTable('openMap')}
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-between border-t pt-4 text-xs text-muted-foreground">
            <span className="tabular-nums">
              {tTable('pageOf', { page: safePage, total: totalPages })}
            </span>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                disabled={safePage <= 1}
                aria-label="Previous page"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft className="h-4 w-4" strokeWidth={1.5} />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                disabled={safePage >= totalPages}
                aria-label="Next page"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                <ChevronRight className="h-4 w-4" strokeWidth={1.5} />
              </Button>
            </div>
          </div>
        </>
      )}
    </main>
  );
}
