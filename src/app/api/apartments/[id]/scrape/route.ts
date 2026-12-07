import { after, NextResponse } from 'next/server';
import { adminAuthService } from '@/server/auth/admin';
import { apartmentService } from '@/server/services/apartment.service';
import { handle } from '@/server/http/handle';

export const maxDuration = 60;

export const POST = handle(
  async (_req: Request, { params }: { params: Promise<{ id: string }> }) => {
    await adminAuthService.requireAdmin();
    const { id } = await params;
    const { apartment, started } = await apartmentService.startScrape(id);

    if (started) {
      after(async () => {
        await apartmentService.scrape(id);
      });
    }

    return NextResponse.json(apartment, { status: 202 });
  },
);
