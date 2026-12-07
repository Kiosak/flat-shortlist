import { NextResponse } from 'next/server';
import { env } from '@/config/env';
import { ADMIN_COOKIE_MAX_AGE, ADMIN_COOKIE_NAME, adminAuthService } from '@/server/auth/admin';
import { UnauthorizedError, ValidationError } from '@/server/errors';
import { handle } from '@/server/http/handle';
import { clientIpFromRequest, createRateLimiter } from '@/server/http/rate-limit';

const loginLimiter = createRateLimiter({
  maxAttempts: 10,
  windowMs: 15 * 60 * 1000,
});

export const GET = handle(async () => {
  return NextResponse.json(await adminAuthService.getSession());
});

export const POST = handle(async (req: Request) => {
  const limit = loginLimiter.check(clientIpFromRequest(req));
  if (!limit.allowed) {
    return NextResponse.json(
      { error: 'Too many login attempts. Try again later.' },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfterSec) } },
    );
  }

  const body = (await req.json().catch(() => null)) as { secret?: unknown } | null;
  if (!body || typeof body.secret !== 'string' || !body.secret.trim()) {
    throw new ValidationError('Secret is required');
  }

  const secret = body.secret.trim();
  if (!adminAuthService.verifySecret(secret)) {
    throw new UnauthorizedError('Invalid admin secret');
  }

  const res = NextResponse.json({ isAdmin: true });
  res.cookies.set(ADMIN_COOKIE_NAME, adminAuthService.createSessionToken(), {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.isProduction,
    path: '/',
    maxAge: ADMIN_COOKIE_MAX_AGE,
  });
  return res;
});

export const DELETE = handle(async () => {
  const res = NextResponse.json({ isAdmin: false });
  res.cookies.set(ADMIN_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.isProduction,
    path: '/',
    maxAge: 0,
  });
  return res;
});
