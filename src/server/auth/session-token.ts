import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

function signPayload(payload: string, secret: string): Buffer {
  return createHmac('sha256', secret).update(payload, 'utf8').digest();
}

export function createSignedSessionToken(
  secret: string,
  maxAgeSeconds: number,
  nowMs = Date.now(),
): string {
  const exp = nowMs + maxAgeSeconds * 1000;
  const nonce = randomBytes(16).toString('hex');
  const payload = `${exp}.${nonce}`;
  const sig = signPayload(payload, secret).toString('hex');
  return `${payload}.${sig}`;
}

export function verifySignedSessionToken(
  token: string,
  secret: string,
  nowMs = Date.now(),
): boolean {
  const parts = token.split('.');
  if (parts.length !== 3) return false;

  const [expRaw, nonce, sigHex] = parts;
  if (!expRaw || !nonce || !/^[0-9a-f]{64}$/i.test(sigHex)) return false;

  const exp = Number(expRaw);
  if (!Number.isFinite(exp) || exp <= nowMs) return false;

  const expected = signPayload(`${expRaw}.${nonce}`, secret);
  const actual = Buffer.from(sigHex, 'hex');
  if (actual.length !== expected.length) return false;

  return timingSafeEqual(actual, expected);
}
