import assert from 'node:assert/strict';
import test from 'node:test';
import {
  detectSource,
  effectiveTotalMonthly,
  gallery,
  pricePerM2,
  primaryImage,
} from './apartment.ts';

test('detectSource identifies olx, otodom, and other domains', () => {
  assert.equal(detectSource('https://www.olx.pl/d/oferta/123'), 'olx');
  assert.equal(detectSource('https://www.otodom.pl/pl/oferta/abc'), 'otodom');
  assert.equal(detectSource('https://www.idealista.com/inmueble/1'), 'other');
});

test('primaryImage and gallery prefer cached local images over remoteImages', () => {
  const apt = {
    images: ['/uploads/a.jpg'],
    remoteImages: ['https://cdn.example.com/b.jpg'],
  };
  assert.equal(primaryImage(apt), '/uploads/a.jpg');
  assert.deepEqual(gallery(apt), ['/uploads/a.jpg']);

  const remoteOnly = {
    images: [],
    remoteImages: ['https://cdn.example.com/b.jpg'],
  };
  assert.equal(primaryImage(remoteOnly), 'https://cdn.example.com/b.jpg');
  assert.deepEqual(gallery(remoteOnly), ['https://cdn.example.com/b.jpg']);
});

test('effectiveTotalMonthly and pricePerM2 compute total cost and per-m2 rate', () => {
  const base = {
    price: 3000,
    adminFee: 600,
    mediaFee: 200,
    electricityFee: null,
    gasFee: null,
    totalMonthly: null,
    areaM2: 47.5,
  };
  assert.equal(effectiveTotalMonthly(base), 3800);
  assert.equal(pricePerM2(base), 80);
  assert.equal(effectiveTotalMonthly({ ...base, totalMonthly: 4000 }), 4000);
  assert.equal(pricePerM2({ ...base, areaM2: null }), null);
});
