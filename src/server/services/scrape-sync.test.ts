import assert from 'node:assert/strict';
import test from 'node:test';
import type { Apartment, ApartmentPatch } from '../../domain/apartment.ts';
import { runScrapeSync, type ScrapeSyncDeps } from './scrape-sync.ts';

function makeApartment(overrides: Partial<Apartment> = {}): Apartment {
  return {
    id: 'apt-1',
    url: 'https://www.olx.pl/d/oferta/123',
    source: 'olx',
    title: 'Initial title',
    rawNote: 'note',
    district: null,
    street: null,
    lat: 50.06,
    lng: 19.94,
    price: null,
    currency: 'PLN',
    adminFee: null,
    mediaFee: null,
    electricityFee: null,
    gasFee: null,
    utilitiesNote: null,
    deposit: null,
    commissionFee: null,
    commissionNote: null,
    totalMonthly: null,
    areaM2: null,
    rooms: null,
    floor: null,
    totalFloors: null,
    heating: null,
    availableFrom: null,
    advertiserType: null,
    contact: null,
    elevator: null,
    petsAllowed: null,
    kidsAllowed: null,
    balcony: null,
    garden: null,
    cellar: null,
    parking: null,
    duplex: null,
    isTop: false,
    furnished: null,
    description: null,
    rawContent: null,
    images: ['/uploads/old.jpg'],
    remoteImages: [],
    scrapeStatus: 'pending',
    scrapeError: null,
    lastScrapedAt: null,
    version: 1,
    status: 'new',
    userNotes: null,
    questions: [],
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

function makeMemoryRepo(initial: Apartment): {
  state: Apartment;
  repo: ScrapeSyncDeps['repo'];
  simulateConcurrentUserEdit: (patch: ApartmentPatch) => void;
} {
  let state = { ...initial };
  const repo: ScrapeSyncDeps['repo'] = {
    async findById(id) {
      return id === state.id ? { ...state } : null;
    },
    async update(id, patch) {
      if (id !== state.id) return null;
      state = { ...state, ...patch, version: state.version + 1 };
      return { ...state };
    },
    async updateIfVersion(id, expectedVersion, patch) {
      if (id !== state.id || state.version !== expectedVersion) return null;
      state = { ...state, ...patch, version: state.version + 1 };
      return { ...state };
    },
  };
  return {
    get state() {
      return state;
    },
    repo,
    simulateConcurrentUserEdit(patch) {
      state = { ...state, ...patch, version: state.version + 1 };
    },
  };
}

test('runScrapeSync persists scraped data and clears pending even if user edits concurrently', async () => {
  const store = makeMemoryRepo(makeApartment());
  const removed: string[][] = [];

  const updated = await runScrapeSync('apt-1', {
    repo: store.repo,
    async scrapeListing() {
      // Simulate user editing notes while scrape network I/O is in flight
      store.simulateConcurrentUserEdit({ userNotes: 'Great balcony', status: 'favorite' });
      return {
        title: 'Scraped 2BR',
        price: 3200,
        images: ['https://cdn.example.com/1.jpg'],
        localImages: ['/uploads/new.jpg'],
        rawContent: 'markdown',
      };
    },
    async geocodeAddress() {
      return { lat: 50.07, lng: 19.95 };
    },
    async removeCachedImages(paths) {
      removed.push(paths);
    },
  });

  assert.ok(updated);
  assert.equal(updated.scrapeStatus, 'success');
  assert.equal(updated.title, 'Scraped 2BR');
  assert.equal(updated.price, 3200);
  assert.equal(updated.userNotes, 'Great balcony');
  assert.equal(updated.status, 'favorite');
  assert.deepEqual(removed, [['/uploads/old.jpg']]);
});

test('runScrapeSync marks scrapeStatus failed on error even if user edited concurrently', async () => {
  const store = makeMemoryRepo(makeApartment());

  const updated = await runScrapeSync('apt-1', {
    repo: store.repo,
    async scrapeListing() {
      store.simulateConcurrentUserEdit({ userNotes: 'Edited during scrape' });
      throw new Error('Upstream 503');
    },
    async geocodeAddress() {
      return null;
    },
    async removeCachedImages() {},
  });

  assert.ok(updated);
  assert.equal(updated.scrapeStatus, 'failed');
  assert.equal(updated.scrapeError, 'Upstream 503');
  assert.equal(updated.userNotes, 'Edited during scrape');
});
