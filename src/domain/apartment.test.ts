import assert from 'node:assert/strict';
import test from 'node:test';
import { detectSource, gallery, primaryImage } from './apartment.ts';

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
