import { NextResponse } from 'next/server';
import { adminAuthService } from '@/server/auth/admin';
import { calendarRepository } from '@/server/db/calendar.repository';
import { readJson } from '@/server/http/apartment.validation';
import { parseEventCreate } from '@/server/http/calendar.validation';
import { handle } from '@/server/http/handle';

export const GET = handle(async () => {
  await adminAuthService.requireAdmin();
  return NextResponse.json(await calendarRepository.findAll());
});

export const POST = handle(async (req: Request) => {
  await adminAuthService.requireAdmin();
  const drafts = parseEventCreate(await readJson(req));
  const created = await calendarRepository.createManyAndLink(drafts);

  return NextResponse.json(created.length === 1 ? created[0] : created, { status: 201 });
});
