import 'server-only';
import { createHash, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { env } from '@/config/env';
import { UnauthorizedError } from '@/server/errors';
import { createSignedSessionToken, verifySignedSessionToken } from './session-token';

export const ADMIN_COOKIE_NAME = 'admin_session';
export const ADMIN_COOKIE_MAX_AGE = 60 * 60 * 24 * 1;

export interface AdminSession {
  isAdmin: boolean;
  authEnabled: boolean;
}

class AdminAuthService {
  constructor(private readonly secret?: string) {}

  private sha256(value: string): Buffer {
    return createHash('sha256').update(value, 'utf8').digest();
  }

  isEnabled(): boolean {
    return Boolean(this.secret);
  }

  createSessionToken(): string {
    if (!this.secret) return '';
    return createSignedSessionToken(this.secret, ADMIN_COOKIE_MAX_AGE);
  }

  verifySecret(candidate: string): boolean {
    if (!this.secret) return true;
    if (!candidate) return false;
    return timingSafeEqual(this.sha256(candidate), this.sha256(this.secret));
  }

  private verifySessionToken(token: string): boolean {
    if (!this.secret) return true;
    if (!token) return false;
    return verifySignedSessionToken(token, this.secret);
  }

  async isAdmin(): Promise<boolean> {
    if (!this.isEnabled()) return true;
    const cookieStore = await cookies();
    const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
    if (!token) return false;
    return this.verifySessionToken(token);
  }

  async getSession(): Promise<AdminSession> {
    const authEnabled = this.isEnabled();
    return {
      authEnabled,
      isAdmin: authEnabled ? await this.isAdmin() : true,
    };
  }

  async requireAdmin(): Promise<void> {
    if (!(await this.isAdmin())) {
      throw new UnauthorizedError('Admin authentication required');
    }
  }
}

export const adminAuthService = new AdminAuthService(env.adminSecret);
