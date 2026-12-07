'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Calendar, List, MapPin, Plus } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { AdminAuthButton } from '@/components/AdminAuthButton';
import { useAdmin } from '@/components/AdminProvider';
import { LocaleSwitcher } from '@/components/LocaleSwitcher';
import { RouteTabs, type RouteTabItem } from '@/components/RouteTabs';
import { ThemeToggle } from '@/components/ThemeToggle';
import { buttonVariants } from '@/components/ui/button';

export function AppHeader() {
  const pathname = usePathname();
  const t = useTranslations('app');
  const { isAdmin } = useAdmin();
  const showAddButton = pathname !== '/add' && isAdmin;

  const navItems: RouteTabItem[] = [
    { href: '/', label: t('navList'), icon: List },
    { href: '/map', label: t('navMap'), icon: MapPin },
    ...(isAdmin ? [{ href: '/calendar', label: t('navCalendar'), icon: Calendar }] : []),
  ];

  return (
    <header className="sticky top-0 z-40 flex h-14 w-full items-center justify-between gap-2 border-b bg-background/95 px-3 backdrop-blur sm:px-5">
      <Link
        href="/"
        className="flex min-w-0 items-center gap-2.5 rounded-lg py-1 pr-2 transition-opacity hover:opacity-85"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 32 32"
          fill="none"
          className="h-8 w-8 shrink-0"
          aria-hidden="true"
        >
          <rect width="32" height="32" rx="8" fill="#E11D48" />
          <path
            d="M16 6.5C11.86 6.5 8.5 9.86 8.5 14C8.5 19.25 16 26 16 26C16 26 23.5 19.25 23.5 14C23.5 9.86 20.14 6.5 16 6.5Z"
            fill="white"
          />
          <path d="M16 10.5L12 13.8V17.5H14.5V15.2H17.5V17.5H20V13.8L16 10.5Z" fill="#E11D48" />
        </svg>
        <span className="truncate text-sm font-semibold tracking-tight text-foreground sm:text-base">
          {t('title')}
        </span>
      </Link>

      <div className="flex shrink-0 items-center gap-2">
        <RouteTabs items={navItems} pathname={pathname} />
        {showAddButton && (
          <Link href="/add" className={buttonVariants({ size: 'sm' })}>
            <Plus className="h-4 w-4" strokeWidth={1.5} />
            <span className="hidden sm:inline">{t('addNote')}</span>
          </Link>
        )}
        <AdminAuthButton />
        <ThemeToggle />
        <LocaleSwitcher />
      </div>
    </header>
  );
}
