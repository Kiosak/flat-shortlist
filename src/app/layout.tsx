import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import { NextIntlClientProvider } from 'next-intl';
import { getLocale, getMessages, getTranslations } from 'next-intl/server';
import NextTopLoader from 'nextjs-toploader';
import { AdminProvider } from '@/components/AdminProvider';
import { AppHeader } from '@/components/AppHeader';
import { ThemeProvider } from '@/components/ThemeProvider';
import { adminAuthService } from '@/server/auth/admin';
import './globals.css';
import { cn } from '@/lib/utils';

const geistSans = Geist({
  variable: '--font-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('app');
  return {
    title: t('title'),
    description: t('description'),
  };
}

export default async function RootLayout({ children }: LayoutProps<'/'>) {
  const locale = await getLocale();
  const messages = await getMessages();
  const adminSession = await adminAuthService.getSession();

  return (
    <html
      lang={locale}
      suppressHydrationWarning
      className={cn('h-full antialiased font-sans', geistSans.variable, geistMono.variable)}
    >
      <body className="flex min-h-dvh flex-col bg-background text-foreground">
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <NextIntlClientProvider messages={messages}>
            <AdminProvider
              initialIsAdmin={adminSession.isAdmin}
              authEnabled={adminSession.authEnabled}
            >
              <NextTopLoader color="var(--primary)" showSpinner={false} />
              <AppHeader />
              <div className="flex-1">{children}</div>
            </AdminProvider>
          </NextIntlClientProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
