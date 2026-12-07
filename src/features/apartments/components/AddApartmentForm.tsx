'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, Plus, Sparkles } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import {
  ADVERTISER_TYPES,
  HEATING_TYPES,
  type AdvertiserType,
  type HeatingType,
} from '@/domain/apartment';
import { cn } from '@/lib/utils';
import { apartmentsApi } from '../api';

type ToggleKey =
  | 'elevator'
  | 'petsAllowed'
  | 'kidsAllowed'
  | 'balcony'
  | 'garden'
  | 'cellar'
  | 'parking'
  | 'duplex'
  | 'furnished';

const TOGGLES: { key: ToggleKey; labelKey: string }[] = [
  { key: 'elevator', labelKey: 'elevator' },
  { key: 'petsAllowed', labelKey: 'amenities.petsAllowed' },
  { key: 'kidsAllowed', labelKey: 'amenities.kidsAllowed' },
  { key: 'balcony', labelKey: 'amenities.balcony' },
  { key: 'garden', labelKey: 'amenities.garden' },
  { key: 'cellar', labelKey: 'amenities.cellar' },
  { key: 'parking', labelKey: 'amenities.parking' },
  { key: 'duplex', labelKey: 'amenities.duplex' },
  { key: 'furnished', labelKey: 'amenities.furnished' },
];

const NONE = '__none__';

function toNum(v: string): number | null {
  const n = Number(v);
  return v.trim() === '' || !Number.isFinite(n) ? null : n;
}

export function AddApartmentForm() {
  const router = useRouter();
  const t = useTranslations('add');
  const tApt = useTranslations('apartment');

  const [mode, setMode] = useState<'ai' | 'form'>('ai');
  const [autoScrape, setAutoScrape] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [aiUrl, setAiUrl] = useState('');
  const [aiComment, setAiComment] = useState('');

  const [url, setUrl] = useState('');
  const [contact, setContact] = useState('');
  const [district, setDistrict] = useState('');
  const [street, setStreet] = useState('');
  const [price, setPrice] = useState('');
  const [adminFee, setAdminFee] = useState('');
  const [deposit, setDeposit] = useState('');
  const [mediaFee, setMediaFee] = useState('');
  const [commissionFee, setCommissionFee] = useState('');
  const [electricityFee, setElectricityFee] = useState('');
  const [gasFee, setGasFee] = useState('');
  const [areaM2, setAreaM2] = useState('');
  const [rooms, setRooms] = useState('');
  const [floor, setFloor] = useState('');
  const [totalFloors, setTotalFloors] = useState('');
  const [heating, setHeating] = useState<HeatingType | ''>('');
  const [availableFrom, setAvailableFrom] = useState('');
  const [advertiserType, setAdvertiserType] = useState<AdvertiserType | ''>('');
  const [priority, setPriority] = useState<'normal' | 'favorite' | 'top'>('normal');
  const [toggles, setToggles] = useState<Record<ToggleKey, boolean>>({
    elevator: false,
    petsAllowed: false,
    kidsAllowed: false,
    balcony: false,
    garden: false,
    cellar: false,
    parking: false,
    duplex: false,
    furnished: false,
  });
  const [optionalNote, setOptionalNote] = useState('');
  const [userNotes, setUserNotes] = useState('');

  const componentSum =
    (toNum(adminFee) ?? 0) +
    (toNum(mediaFee) ?? 0) +
    (toNum(electricityFee) ?? 0) +
    (toNum(gasFee) ?? 0);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const apt =
        mode === 'ai'
          ? await apartmentsApi.create({
              url: aiUrl,
              userNotes: aiComment.trim() || null,
              autoScrape: true,
            })
          : await apartmentsApi.create({
              url,
              autoScrape,
              contact: contact.trim() || null,
              district: district.trim() || null,
              street: street.trim() || null,
              price: toNum(price) ?? (componentSum > 0 ? componentSum : null),
              adminFee: toNum(adminFee),
              deposit: toNum(deposit),
              mediaFee: toNum(mediaFee),
              commissionFee: toNum(commissionFee),
              electricityFee: toNum(electricityFee),
              gasFee: toNum(gasFee),
              areaM2: toNum(areaM2),
              rooms: toNum(rooms),
              floor: toNum(floor),
              totalFloors: toNum(totalFloors),
              heating: heating || null,
              availableFrom: availableFrom.trim() || null,
              advertiserType: advertiserType || null,
              status: priority === 'favorite' ? 'favorite' : 'new',
              isTop: priority === 'top',
              ...Object.fromEntries(Object.entries(toggles).map(([k, v]) => [k, v ? true : null])),
              rawNote: optionalNote.trim() || undefined,
              userNotes: userNotes.trim() || null,
            });
      router.push(`/apartments/${apt.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-5">
      <Tabs value={mode} onValueChange={(v) => setMode(v as 'ai' | 'form')}>
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="ai" className="gap-1.5">
            <Sparkles className="h-4 w-4" />
            {t('tabAi')}
          </TabsTrigger>
          <TabsTrigger value="form">{t('tabForm')}</TabsTrigger>
        </TabsList>
      </Tabs>

      <form onSubmit={onSubmit} className="space-y-6">
        {mode === 'ai' ? (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">{t('aiHint')}</p>
            <div className="space-y-1.5">
              <Label htmlFor="aiUrl">{t('urlLabel')} *</Label>
              <Input
                id="aiUrl"
                type="url"
                required
                autoFocus
                value={aiUrl}
                onChange={(e) => setAiUrl(e.target.value)}
                placeholder="https://www.olx.pl/d/oferta/..."
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="aiComment">{t('commentLabel')}</Label>
              <Textarea
                id="aiComment"
                rows={3}
                value={aiComment}
                onChange={(e) => setAiComment(e.target.value)}
              />
            </div>
          </div>
        ) : (
          <>
            {/* Basic */}
            <section className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                {t('basicSection')}
              </h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="url">{t('urlLabel')} *</Label>
                  <Input
                    id="url"
                    type="url"
                    required
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    placeholder="https://www.olx.pl/d/oferta/..."
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="contact">{tApt('contact')}</Label>
                  <Input
                    id="contact"
                    value={contact}
                    onChange={(e) => setContact(e.target.value)}
                    placeholder="+48 500 000 000 / Jan"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>{t('statusLabel')}</Label>
                  <Select
                    value={priority}
                    onValueChange={(v) =>
                      setPriority((v ?? 'normal') as 'normal' | 'favorite' | 'top')
                    }
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="normal">{t('statusNormal')}</SelectItem>
                      <SelectItem value="favorite">{t('statusFavorite')}</SelectItem>
                      <SelectItem value="top">{t('statusTop')}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="district">{tApt('district')}</Label>
                  <Input
                    id="district"
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    placeholder="Dębniki"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="street">{tApt('street')}</Label>
                  <Input
                    id="street"
                    value={street}
                    onChange={(e) => setStreet(e.target.value)}
                    placeholder="ul. Bunscha"
                  />
                </div>
              </div>
            </section>

            <Separator />

            {/* Finances */}
            <section className="space-y-3">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  {tApt('finances')} (PLN)
                </h3>
                {componentSum > 0 && (
                  <span className="text-xs text-slate-500">
                    {t('autoSumHint', { sum: componentSum })}
                  </span>
                )}
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label htmlFor="price">{tApt('rent')}</Label>
                  <Input
                    id="price"
                    type="number"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    placeholder="3900"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="adminFee">{tApt('adminFee')}</Label>
                  <Input
                    id="adminFee"
                    type="number"
                    value={adminFee}
                    onChange={(e) => setAdminFee(e.target.value)}
                    placeholder="660"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="deposit">{tApt('deposit')}</Label>
                  <Input
                    id="deposit"
                    type="number"
                    value={deposit}
                    onChange={(e) => setDeposit(e.target.value)}
                    placeholder="3500"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="mediaFee">{tApt('mediaFee')}</Label>
                  <Input
                    id="mediaFee"
                    type="number"
                    value={mediaFee}
                    onChange={(e) => setMediaFee(e.target.value)}
                    placeholder="200"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="electricityFee">{tApt('electricityFee')}</Label>
                  <Input
                    id="electricityFee"
                    type="number"
                    value={electricityFee}
                    onChange={(e) => setElectricityFee(e.target.value)}
                    placeholder="150"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="gasFee">{tApt('gasFee')}</Label>
                  <Input
                    id="gasFee"
                    type="number"
                    value={gasFee}
                    onChange={(e) => setGasFee(e.target.value)}
                    placeholder="100"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="commissionFee">{tApt('commission')}</Label>
                  <Input
                    id="commissionFee"
                    type="number"
                    value={commissionFee}
                    onChange={(e) => setCommissionFee(e.target.value)}
                    placeholder="0"
                  />
                </div>
              </div>
            </section>

            <Separator />

            {/* Specs */}
            <section className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                {tApt('specs')}
              </h3>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="space-y-1.5">
                  <Label htmlFor="areaM2">{tApt('area')} (m²)</Label>
                  <Input
                    id="areaM2"
                    type="number"
                    step="0.1"
                    value={areaM2}
                    onChange={(e) => setAreaM2(e.target.value)}
                    placeholder="55"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="rooms">{tApt('rooms')}</Label>
                  <Input
                    id="rooms"
                    type="number"
                    value={rooms}
                    onChange={(e) => setRooms(e.target.value)}
                    placeholder="3"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="floor">{tApt('floor')}</Label>
                  <Input
                    id="floor"
                    type="number"
                    value={floor}
                    onChange={(e) => setFloor(e.target.value)}
                    placeholder="0 = parter"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="totalFloors">{tApt('totalFloors')}</Label>
                  <Input
                    id="totalFloors"
                    type="number"
                    value={totalFloors}
                    onChange={(e) => setTotalFloors(e.target.value)}
                    placeholder="4"
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label>{tApt('heating')}</Label>
                  <Select
                    value={heating || undefined}
                    onValueChange={(v) =>
                      setHeating(!v || String(v) === NONE ? '' : (v as HeatingType))
                    }
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="—" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={NONE}>—</SelectItem>
                      {HEATING_TYPES.map((h) => (
                        <SelectItem key={h} value={h}>
                          {tApt(`heatingTypes.${h}`)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="availableFrom">{tApt('availableFrom')}</Label>
                  <Input
                    id="availableFrom"
                    type="date"
                    value={availableFrom}
                    onChange={(e) => setAvailableFrom(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>{tApt('advertiserType')}</Label>
                  <Select
                    value={advertiserType || undefined}
                    onValueChange={(v) =>
                      setAdvertiserType(!v || String(v) === NONE ? '' : (v as AdvertiserType))
                    }
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="—" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={NONE}>—</SelectItem>
                      {ADVERTISER_TYPES.map((a) => (
                        <SelectItem key={a} value={a}>
                          {tApt(`advertiserTypes.${a}`)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </section>

            <Separator />

            {/* Toggles */}
            <section className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                {t('togglesSection')}
              </h3>
              <div className="flex flex-wrap gap-2">
                {TOGGLES.map(({ key, labelKey }) => {
                  const active = toggles[key];
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setToggles((prev) => ({ ...prev, [key]: !prev[key] }))}
                      className={cn(
                        'rounded-full border px-3 py-1.5 text-xs font-medium transition-colors',
                        active
                          ? 'border-primary bg-primary text-primary-foreground'
                          : 'border-border bg-card text-foreground hover:bg-muted',
                      )}
                    >
                      {tApt(labelKey)}
                    </button>
                  );
                })}
              </div>
            </section>

            <Separator />

            {/* Optional Note & Comment */}
            <section className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="optionalNote">{t('noteLabel')}</Label>
                <Textarea
                  id="optionalNote"
                  rows={3}
                  value={optionalNote}
                  onChange={(e) => setOptionalNote(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="userNotes">{t('commentLabel')}</Label>
                <Textarea
                  id="userNotes"
                  rows={3}
                  value={userNotes}
                  onChange={(e) => setUserNotes(e.target.value)}
                />
              </div>
            </section>
          </>
        )}

        {mode === 'form' && (
          <div className="flex items-center gap-2">
            <Checkbox
              id="autoScrape"
              checked={autoScrape}
              onCheckedChange={(checked) => setAutoScrape(checked === true)}
            />
            <Label htmlFor="autoScrape" className="cursor-pointer font-normal">
              {t('autoScrape')}
            </Label>
          </div>
        )}

        {error && (
          <p className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-600">
            {error}
          </p>
        )}

        <Button type="submit" size={'lg'} disabled={loading} className="w-full">
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : mode === 'ai' ? (
            <Sparkles className="h-4 w-4" />
          ) : (
            <Plus className="h-4 w-4" />
          )}
          {loading ? t('submitting') : t('submit')}
        </Button>
      </form>
    </div>
  );
}
