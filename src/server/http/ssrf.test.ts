import assert from 'node:assert/strict';
import test from 'node:test';
import { assertSafeResolvedUrl, isPrivateOrReservedIp, isSafeHttpUrl } from './ssrf.ts';

test('isPrivateOrReservedIp rejects private, loopback, link-local, and mapped IPv6 addresses', () => {
  for (const ip of [
    '127.0.0.1',
    '10.0.0.1',
    '172.16.0.1',
    '172.31.255.255',
    '192.168.1.1',
    '169.254.169.254',
    '100.64.0.1',
    '0.0.0.0',
    '::1',
    '::',
    'fc00::1',
    'fd12:3456::1',
    'fe80::1',
    '::ffff:127.0.0.1',
    '::ffff:7f00:1',
    '::ffff:169.254.169.254',
  ]) {
    assert.equal(isPrivateOrReservedIp(ip), true, `Expected ${ip} to be rejected`);
  }

  for (const ip of ['8.8.8.8', '93.184.216.34', '172.32.0.1', '2606:4700:4700::1111']) {
    assert.equal(isPrivateOrReservedIp(ip), false, `Expected ${ip} to be allowed`);
  }
});

test('isSafeHttpUrl rejects non-http, userinfo, localhost, internal domains, and private IPs', () => {
  for (const url of [
    'file:///etc/passwd',
    'ftp://example.com/a',
    'https://user:pass@olx.pl/listing',
    'http://localhost:3000/api',
    'http://sub.localhost/test',
    'http://127.0.0.1/admin',
    'http://2130706433/',
    'http://[::1]:8080/',
    'http://[::ffff:127.0.0.1]/',
    'http://[fd00::1]/',
    'http://169.254.169.254/latest/meta-data/',
    'http://metadata.internal/computeMetadata/v1/',
    'http://printer.local/',
  ]) {
    assert.equal(isSafeHttpUrl(url), false, `Expected ${url} to be rejected`);
  }

  for (const url of [
    'https://www.olx.pl/d/oferta/123',
    'https://www.otodom.pl/pl/oferta/abc',
    'http://93.184.216.34/page',
  ]) {
    assert.equal(isSafeHttpUrl(url), true, `Expected ${url} to be allowed`);
  }
});

test('assertSafeResolvedUrl rejects hostnames whose DNS resolves to private IPs', async () => {
  await assert.rejects(
    () =>
      assertSafeResolvedUrl('https://evil.example.com/listing', async () => [
        { address: '127.0.0.1', family: 4 },
      ]),
    /unsafe|private|blocked/i,
  );

  await assert.doesNotReject(() =>
    assertSafeResolvedUrl('https://www.olx.pl/d/oferta/123', async () => [
      { address: '104.18.10.20', family: 4 },
    ]),
  );
});
