import assert from 'node:assert/strict';
import test from 'node:test';
import { createSignedSessionToken, verifySignedSessionToken } from './session-token.ts';

test('createSignedSessionToken and verifySignedSessionToken accept valid unexpired tokens', () => {
  const now = 1_700_000_000_000;
  const token = createSignedSessionToken('super-secret', 3600, now);
  assert.equal(verifySignedSessionToken(token, 'super-secret', now + 1000), true);
});

test('verifySignedSessionToken rejects expired, tampered, or wrong-secret tokens', () => {
  const now = 1_700_000_000_000;
  const token = createSignedSessionToken('super-secret', 60, now);

  assert.equal(verifySignedSessionToken(token, 'super-secret', now + 61_000), false);
  assert.equal(verifySignedSessionToken(token, 'wrong-secret', now + 1000), false);
  assert.equal(verifySignedSessionToken(`${token}a`, 'super-secret', now + 1000), false);
  assert.equal(verifySignedSessionToken('not-a-token', 'super-secret', now + 1000), false);
  assert.equal(verifySignedSessionToken('', 'super-secret', now + 1000), false);
});
