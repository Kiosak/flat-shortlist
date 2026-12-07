import assert from 'node:assert/strict';
import test from 'node:test';
import { createRateLimiter } from './rate-limit.ts';

test('createRateLimiter allows requests up to maxAttempts and blocks excess until window resets', () => {
  const limiter = createRateLimiter({ maxAttempts: 3, windowMs: 60_000 });

  assert.deepEqual(limiter.check('1.2.3.4', 1_000), { allowed: true, retryAfterSec: 0 });
  assert.deepEqual(limiter.check('1.2.3.4', 2_000), { allowed: true, retryAfterSec: 0 });
  assert.deepEqual(limiter.check('1.2.3.4', 3_000), { allowed: true, retryAfterSec: 0 });

  const blocked = limiter.check('1.2.3.4', 10_000);
  assert.equal(blocked.allowed, false);
  assert.ok(blocked.retryAfterSec >= 50 && blocked.retryAfterSec <= 60);

  // Different IP is unaffected
  assert.equal(limiter.check('5.6.7.8', 10_000).allowed, true);

  // Window expires after 60s from first attempt
  assert.equal(limiter.check('1.2.3.4', 61_001).allowed, true);
});
