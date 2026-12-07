'use client';

import { useEffect, useRef, useState } from 'react';
import { Calendar as CalendarIcon, Clock } from 'lucide-react';
import { useLocale } from 'next-intl';
import { cn } from '@/lib/utils';
import { Button } from './button';
import { Calendar } from './calendar';
import { Input } from './input';

export function DateTimePicker({
  id,
  value,
  onChange,
  placeholder = 'Pick date & time',
  className,
}: {
  id?: string;
  value: string; // ISO string or ''
  onChange: (iso: string) => void;
  placeholder?: string;
  className?: string;
}) {
  const locale = useLocale();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(e: PointerEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const dateObj = value ? new Date(value) : null;
  const validDate = dateObj && !Number.isNaN(dateObj.getTime()) ? dateObj : null;
  const timeStr = validDate
    ? `${String(validDate.getHours()).padStart(2, '0')}:${String(validDate.getMinutes()).padStart(2, '0')}`
    : '18:00';

  function handleDaySelect(day: Date) {
    const [h, m] = timeStr.split(':').map(Number);
    const next = new Date(
      day.getFullYear(),
      day.getMonth(),
      day.getDate(),
      Number.isFinite(h) ? h : 18,
      Number.isFinite(m) ? m : 0,
      0,
    );
    onChange(next.toISOString());
  }

  function handleTimeChange(nextTime: string) {
    const [h, m] = nextTime.split(':').map(Number);
    if (!Number.isFinite(h) || !Number.isFinite(m)) return;
    const base = validDate ?? new Date();
    const next = new Date(base.getFullYear(), base.getMonth(), base.getDate(), h, m, 0);
    onChange(next.toISOString());
  }

  const label = validDate
    ? validDate.toLocaleString(locale, {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : placeholder;

  return (
    <div ref={rootRef} className={cn('relative w-full', className)}>
      <Button
        id={id}
        type="button"
        variant="outline"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={cn(
          'h-8 w-full justify-start gap-2 px-2.5 font-normal tabular-nums',
          !validDate && 'text-muted-foreground',
        )}
      >
        <CalendarIcon className="h-4 w-4 shrink-0 text-muted-foreground" strokeWidth={1.5} />
        <span suppressHydrationWarning className="truncate">
          {label}
        </span>
      </Button>

      {open && (
        <div className="absolute left-0 top-full z-50 mt-2 space-y-3 rounded-xl border bg-popover p-3 text-popover-foreground shadow-md">
          <Calendar selected={validDate} onSelect={handleDaySelect} />
          <div className="flex items-center gap-2 border-t pt-3">
            <Clock className="h-4 w-4 text-muted-foreground" strokeWidth={1.5} />
            <Input
              type="time"
              value={timeStr}
              onChange={(e) => handleTimeChange(e.target.value)}
              className="h-8 flex-1 tabular-nums"
            />
            <Button type="button" size="sm" onClick={() => setOpen(false)}>
              OK
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
