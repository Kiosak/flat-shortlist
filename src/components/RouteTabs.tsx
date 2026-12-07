'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import type { LucideIcon } from 'lucide-react';

export interface RouteTabItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

export function RouteTabs({
  items,
  pathname,
  ariaLabel = 'Primary',
}: {
  items: RouteTabItem[];
  pathname: string;
  ariaLabel?: string;
}) {
  const navRef = useRef<HTMLElement>(null);
  const [pill, setPill] = useState<{ left: number; width: number } | null>(null);

  useEffect(() => {
    const updatePill = () => {
      const nav = navRef.current;
      if (!nav) return;
      const activeEl = nav.querySelector<HTMLElement>('[aria-current="page"]');
      if (!activeEl) {
        setPill(null);
        return;
      }
      setPill({ left: activeEl.offsetLeft, width: activeEl.offsetWidth });
    };

    updatePill();
    window.addEventListener('resize', updatePill);
    return () => window.removeEventListener('resize', updatePill);
  }, [pathname, items.length]);

  return (
    <nav
      ref={navRef}
      className="relative inline-flex h-8 items-center rounded-lg border bg-muted/60 p-0.5"
      aria-label={ariaLabel}
    >
      {pill && (
        <span
          aria-hidden="true"
          style={{
            width: pill.width,
            transform: `translateX(${pill.left - 2}px)`,
          }}
          className="pointer-events-none absolute left-0.5 top-0.5 h-[26px] rounded-md bg-background shadow-xs transition-[transform,width] duration-200 ease-out"
        />
      )}
      {items.map(({ href, label, icon: Icon }) => {
        const active = pathname === href;
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? 'page' : undefined}
            className={`relative z-10 inline-flex h-7 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-colors ${
              active ? 'text-foreground' : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Icon className="h-4 w-4" strokeWidth={1.5} />
            <span className="hidden sm:inline">{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
