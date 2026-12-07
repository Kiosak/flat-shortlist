import 'server-only';
import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { NotFoundError, UnauthorizedError, ValidationError } from '@/server/errors';

/** Wraps a route handler with uniform error → HTTP status mapping. */
export function handle<A extends unknown[]>(fn: (...args: A) => Promise<Response>) {
  return async (...args: A): Promise<Response> => {
    try {
      return await fn(...args);
    } catch (err) {
      if (err instanceof ZodError) {
        const message = err.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
        return NextResponse.json({ error: message, issues: err.issues }, { status: 400 });
      }
      if (err instanceof UnauthorizedError)
        return NextResponse.json({ error: err.message }, { status: 401 });
      if (err instanceof NotFoundError)
        return NextResponse.json({ error: err.message }, { status: 404 });
      if (err instanceof ValidationError)
        return NextResponse.json({ error: err.message }, { status: 400 });
      console.error(err);
      return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
  };
}
