'use client';

import { useEffect, useState } from 'react';
import type { Apartment, ApartmentPatch } from '@/domain/apartment';
import { apartmentsApi } from './api';

const POLL_INTERVAL_MS = 2_500;

/** Client-side apartment collection with optimistic updates and background-scrape polling. */
export function useApartments(initial: Apartment[]) {
  const [apartments, setApartments] = useState(initial);
  const [busyId, setBusyId] = useState<string | null>(null);

  const hasPending = apartments.some((a) => a.scrapeStatus === 'pending');

  useEffect(() => {
    if (!hasPending) return;
    const timer = setInterval(() => {
      void apartmentsApi
        .list()
        .then(setApartments)
        .catch(() => {});
    }, POLL_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [hasPending]);

  const replace = (apt: Apartment) =>
    setApartments((list) => list.map((a) => (a.id === apt.id ? apt : a)));

  async function update(id: string, patch: ApartmentPatch) {
    let prevItem: Apartment | undefined;
    setApartments((list) => {
      prevItem = list.find((a) => a.id === id);
      return list.map((a) => (a.id === id ? { ...a, ...patch } : a));
    });
    try {
      replace(await apartmentsApi.update(id, patch));
    } catch (err) {
      if (prevItem) {
        const snapshot = prevItem;
        setApartments((list) => list.map((a) => (a.id === id ? snapshot : a)));
      }
      throw err;
    }
  }

  async function scrape(id: string) {
    setBusyId(id);
    try {
      replace(await apartmentsApi.scrape(id));
    } finally {
      setBusyId(null);
    }
  }

  return { apartments, busyId, update, scrape };
}
