'use client';

import { useRouter } from 'next/navigation';
import { useLocale } from 'next-intl';
import { LOCALE_LABELS, LOCALES, type Locale } from '@/i18n/config';
import { setLocale } from '@/i18n/actions';
import { cn } from '@/lib/utils';

export function LocaleSwitcher() {
  const router = useRouter();
  const current = useLocale();

  async function select(locale: Locale) {
    if (locale === current) return;
    await setLocale(locale);
    router.refresh();
  }

  return (
    <div
      role="group"
      aria-label="Language"
      className="flex items-center gap-0.5 rounded-full border bg-muted p-0.5"
    >
      {LOCALES.map((locale) => (
        <button
          key={locale}
          type="button"
          onClick={() => select(locale)}
          className={cn(
            'rounded-full px-2.5 py-1 text-xs font-semibold transition-colors',
            current === locale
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
