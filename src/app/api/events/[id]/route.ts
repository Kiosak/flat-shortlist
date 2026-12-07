import { NextResponse } from 'next/server';
import { adminAuthService } from '@/server/auth/admin';
import { calendarRepository } from '@/server/db/calendar.repository';
import { NotFoundError } from '@/server/errors';
import { readJson } from '@/server/http/apartment.validation';
import { parseEventPatch } from '@/server/http/calendar.validation';
import { handle } from '@/server/http/handle';

type Ctx = { params: Promise<{ id: string }> };

export const PATCH = handle(async (req: Request, { params }: Ctx) => {
  await adminAuthService.requireAdmin();
  const patch = parseEventPatch(await readJson(req));
  const updated = await calendarRepository.update((await params).id, patch);
  if (!updated) throw new NotFoundError('Calendar event not found');
  return NextResponse.json(updated);
});

export const DELETE = handle(async (_req: Request, { params }: Ctx) => {
  await adminAuthService.requireAdmin();
  const deleted = await calendarRepository.delete((await params).id);
  if (!deleted) throw new NotFoundError('Calendar event not found');
  return new NextResponse(null, { status: 204 });
});
