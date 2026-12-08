'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { Lock, LogOut, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAdmin, type AdminLoginError } from '@/components/AdminProvider';

export function AdminAuthButton() {
  const { isAdmin, authEnabled, login, logout } = useAdmin();
  const t = useTranslations('admin');
  const [open, setOpen] = useState(false);
  const [secret, setSecret] = useState('');
  const [error, setError] = useState<AdminLoginError | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  if (!authEnabled) return null;

  if (isAdmin) {
    return (
      <Button
        variant="ghost"
        size="icon-sm"
        onClick={() => void logout()}
        title={t('logout')}
        aria-label={t('logout')}
      >
        <LogOut className="h-4 w-4" />
      </Button>
    );
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const res = await login(secret);
    setSubmitting(false);
    if (res.ok) {
      setSecret('');
      setOpen(false);
    } else {
      setError(res.error ?? 'unknown');
    }
  }

  return (
    <>
      <Button
        variant="ghost"
        size="icon-sm"
        onClick={() => setOpen(true)}
        title={t('login')}
        aria-label={t('login')}
      >
        <Lock className="h-4 w-4" />
      </Button>

      {open &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
            onClick={() => setOpen(false)}
          >
            <div
              className="w-full max-w-sm rounded-xl border bg-background p-5 shadow-lg"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-base font-semibold">{t('loginTitle')}</h2>
                <Button
                  variant="ghost"
                  size="icon-xs"
                  onClick={() => setOpen(false)}
                  aria-label={t('close')}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
              <form onSubmit={onSubmit} className="space-y-3">
                <Input
                  type="password"
                  autoComplete="current-password"
                  value={secret}
                  onChange={(e) => setSecret(e.target.value)}
                  placeholder={t('secretPlaceholder')}
                  autoFocus
                  required
                />
                {error && (
                  <p className="text-xs text-destructive">
                    {error === 'invalid_secret' ? t('invalidSecret') : t('loginFailed')}
                  </p>
                )}
                <div className="flex justify-end gap-2">
                  <Button type="button" variant="outline" size="sm" onClick={() => setOpen(false)}>
                    {t('cancel')}
                  </Button>
                  <Button type="submit" size="sm" disabled={submitting || !secret.trim()}>
                    {submitting ? t('signingIn') : t('signIn')}
                  </Button>
                </div>
              </form>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
