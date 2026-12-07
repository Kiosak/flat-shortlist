import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { adminAuthService } from '@/server/auth/admin';
import { buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { AddApartmentForm } from '@/features/apartments/components/AddApartmentForm';

export default async function AddApartmentPage() {
  if (!(await adminAuthService.isAdmin())) redirect('/');
  const tApp = await getTranslations('app');
  const t = await getTranslations('add');

  return (
    <main className="mx-auto max-w-2xl space-y-6 px-4 py-10">
      <Link href="/" className={buttonVariants({ variant: 'outline', size: 'sm' })}>
        <ArrowLeft className="h-4 w-4" /> {tApp('backToMap')}
      </Link>
      <Card>
        <CardHeader>
          <CardTitle>{t('title')}</CardTitle>
          <CardDescription>{t('description')}</CardDescription>
        </CardHeader>
        <CardContent>
          <AddApartmentForm />
        </CardContent>
      </Card>
    </main>
  );
}
