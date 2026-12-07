'use client';

import { useState } from 'react';
import { Save } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Textarea } from '@/components/ui/textarea';
import type { Apartment, ApartmentPatch } from '@/domain/apartment';

function toNumOrNull(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const n = Number(trimmed);
  return Number.isFinite(n) ? n : null;
}

function toStrOrNull(raw: string): string | null {
  const trimmed = raw.trim();
  return trimmed || null;
}

export function EditApartmentSheet({
  apartment,
  open,
  onOpenChange,
  onSave,
}: {
  apartment: Apartment;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (patch: ApartmentPatch) => Promise<void>;
}) {
  const t = useTranslations('apartment');
  const tAdmin = useTranslations('admin');

  const [title, setTitle] = useState(apartment.title ?? '');
  const [district, setDistrict] = useState(apartment.district ?? '');
  const [street, setStreet] = useState(apartment.street ?? '');
  const [contact, setContact] = useState(apartment.contact ?? '');
  const [price, setPrice] = useState(apartment.price?.toString() ?? '');
  const [adminFee, setAdminFee] = useState(apartment.adminFee?.toString() ?? '');
  const [mediaFee, setMediaFee] = useState(apartment.mediaFee?.toString() ?? '');
  const [deposit, setDeposit] = useState(apartment.deposit?.toString() ?? '');
  const [totalMonthly, setTotalMonthly] = useState(apartment.totalMonthly?.toString() ?? '');
  const [areaM2, setAreaM2] = useState(apartment.areaM2?.toString() ?? '');
  const [rooms, setRooms] = useState(apartment.rooms?.toString() ?? '');
  const [floor, setFloor] = useState(apartment.floor?.toString() ?? '');
  const [totalFloors, setTotalFloors] = useState(apartment.totalFloors?.toString() ?? '');
  const [description, setDescription] = useState(apartment.description ?? '');
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave({
        title: toStrOrNull(title),
        district: toStrOrNull(district),
        street: toStrOrNull(street),
        contact: toStrOrNull(contact),
        price: toNumOrNull(price),
        adminFee: toNumOrNull(adminFee),
        mediaFee: toNumOrNull(mediaFee),
        deposit: toNumOrNull(deposit),
        totalMonthly: toNumOrNull(totalMonthly),
        areaM2: toNumOrNull(areaM2),
        rooms: toNumOrNull(rooms),
        floor: toNumOrNull(floor),
        totalFloors: toNumOrNull(totalFloors),
        description: toStrOrNull(description),
      });
      onOpenChange(false);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="flex h-full flex-col gap-0 p-0 data-[side=right]:w-[92vw] data-[side=right]:sm:max-w-lg">
        <form onSubmit={handleSubmit} className="flex h-full flex-col">
          <SheetHeader className="border-b px-6 py-4">
            <SheetTitle>{t('editTitle')}</SheetTitle>
            <SheetDescription>
              {apartment.street ?? apartment.district ?? apartment.url}
            </SheetDescription>
          </SheetHeader>

          <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
            <div className="space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="edit-title">{t('titleLabel')}</Label>
                <Input id="edit-title" value={title} onChange={(e) => setTitle(e.target.value)} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="edit-district">{t('district')}</Label>
                  <Input
                    id="edit-district"
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="edit-street">{t('street')}</Label>
                  <Input
                    id="edit-street"
                    value={street}
                    onChange={(e) => setStreet(e.target.value)}
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="edit-contact">{t('contact')}</Label>
                <Input
                  id="edit-contact"
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-3 border-t pt-4">
              <h3 className="text-sm font-medium text-foreground">{t('finances')}</h3>
              <div className="grid grid-cols-2 gap-3 tabular-nums">
                <div className="space-y-1.5">
                  <Label htmlFor="edit-price">{t('rent')}</Label>
                  <Input
                    id="edit-price"
                    type="number"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="edit-admin">{t('adminFee')}</Label>
                  <Input
                    id="edit-admin"
                    type="number"
                    value={adminFee}
                    onChange={(e) => setAdminFee(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="edit-media">{t('mediaFee')}</Label>
                  <Input
                    id="edit-media"
                    type="number"
                    value={mediaFee}
                    onChange={(e) => setMediaFee(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="edit-deposit">{t('deposit')}</Label>
                  <Input
                    id="edit-deposit"
                    type="number"
                    value={deposit}
                    onChange={(e) => setDeposit(e.target.value)}
                  />
                </div>
                <div className="col-span-2 space-y-1.5">
                  <Label htmlFor="edit-total">{t('totalPrice')}</Label>
                  <Input
                    id="edit-total"
                    type="number"
                    value={totalMonthly}
                    onChange={(e) => setTotalMonthly(e.target.value)}
                  />
                </div>
              </div>
            </div>

            <div className="space-y-3 border-t pt-4">
              <h3 className="text-sm font-medium text-foreground">{t('specs')}</h3>
              <div className="grid grid-cols-2 gap-3 tabular-nums">
                <div className="space-y-1.5">
                  <Label htmlFor="edit-area">{t('area')}</Label>
                  <Input
                    id="edit-area"
                    type="number"
                    step="0.1"
                    value={areaM2}
                    onChange={(e) => setAreaM2(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="edit-rooms">{t('rooms')}</Label>
                  <Input
                    id="edit-rooms"
                    type="number"
                    value={rooms}
                    onChange={(e) => setRooms(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="edit-floor">{t('floor')}</Label>
                  <Input
                    id="edit-floor"
                    type="number"
                    value={floor}
                    onChange={(e) => setFloor(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="edit-total-floors">{t('totalFloors')}</Label>
                  <Input
                    id="edit-total-floors"
                    type="number"
                    value={totalFloors}
                    onChange={(e) => setTotalFloors(e.target.value)}
                  />
                </div>
              </div>
            </div>

            <div className="space-y-1.5 border-t pt-4">
              <Label htmlFor="edit-description">{t('description')}</Label>
              <Textarea
                id="edit-description"
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
          </div>

          <div className="flex shrink-0 justify-end gap-2 border-t bg-background px-6 py-4">
            <Button
              type="button"
              variant="outline"
              disabled={saving}
              onClick={() => onOpenChange(false)}
            >
              {tAdmin('cancel')}
            </Button>
            <Button type="submit" disabled={saving}>
              <Save className="h-4 w-4" strokeWidth={1.5} />
              {saving ? t('saving') : t('save')}
            </Button>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
}
