import { NextResponse } from 'next/server';
import { adminAuthService } from '@/server/auth/admin';
import { apartmentService } from '@/server/services/apartment.service';
import { handle } from '@/server/http/handle';
import { parsePatch, readJson } from '@/server/http/apartment.validation';

type Ctx = { params: Promise<{ id: string }> };

export const GET = handle(async (_req: Request, { params }: Ctx) =>
  NextResponse.json(await apartmentService.get((await params).id)),
);

export const PATCH = handle(async (req: Request, { params }: Ctx) => {
  await adminAuthService.requireAdmin();
  const patch = parsePatch(await readJson(req));
  return NextResponse.json(await apartmentService.update((await params).id, patch));
});

export const DELETE = handle(async (_req: Request, { params }: Ctx) => {
  await adminAuthService.requireAdmin();
  await apartmentService.remove((await params).id);
  return new NextResponse(null, { status: 204 });
});
