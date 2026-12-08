'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { useLocale } from 'next-intl';
import { LOCALE_COOKIE, LOCALE_LABELS, LOCALES, type Locale } from '@/i18n/config';
import { cn } from '@/lib/utils';

function writeLocaleCookie(locale: Locale) {
  document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=31536000; samesite=lax`;
}

export function LocaleSwitcher() {
  const router = useRouter();
  const current = useLocale();
  const [isPending, startTransition] = useTransition();
  const [optimistic, setOptimistic] = useState<Locale | null>(null);
  const active = isPending && optimistic ? optimistic : current;

  function select(locale: Locale) {
    if (locale === current || isPending) return;
    writeLocaleCookie(locale);
    setOptimistic(locale);
    startTransition(() => {
      router.refresh();
    });
  }

  return (
    <div
      role="group"
      aria-label="Language"
      aria-busy={isPending}
      className={cn(
        'flex items-center gap-0.5 rounded-full border bg-muted p-0.5 transition-opacity',
        isPending && 'opacity-70',
      )}
    >
      {LOCALES.map((locale) => (
        <button
          key={locale}
          type="button"
          disabled={isPending}
          onClick={() => select(locale)}
          className={cn(
            'rounded-full px-2.5 py-1 text-xs font-semibold transition-colors',
            active === locale
              ? 'bg-primary text-primary-foreground shadow-xs'
              : 'text-muted-foreground hover:text-foreground',
          )}
        >
          {LOCALE_LABELS[locale]}
        </button>
      ))}
    </div>
  );
}
