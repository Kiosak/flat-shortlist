import { after, NextResponse } from 'next/server';
import { adminAuthService } from '@/server/auth/admin';
import { apartmentService } from '@/server/services/apartment.service';
import { handle } from '@/server/http/handle';
import { parseCreate, readJson } from '@/server/http/apartment.validation';

export const maxDuration = 60;

export const GET = handle(async () => NextResponse.json(await apartmentService.list()));

export const POST = handle(async (req: Request) => {
  await adminAuthService.requireAdmin();
  const parsed = parseCreate(await readJson(req));
  const apt = await apartmentService.createStructured(parsed.data);

  if (parsed.scrape) {
    after(async () => {
      await apartmentService.scrape(apt.id);
    });
  }

  return NextResponse.json(apt, { status: 201 });
});
