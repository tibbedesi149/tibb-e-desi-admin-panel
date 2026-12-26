import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import { isAdmin } from '@/lib/auth';
import { getSupabase } from '@/lib/supabase';
import type { ActionResult } from '@/lib/result';

/** The only way to the database: it checks the session before every use. */
export async function asAdmin<T>(run: (db: SupabaseClient) => Promise<T>): Promise<ActionResult<T>> {
  if (!(await isAdmin())) {
    return { ok: false, error: 'Your session has ended. Please sign in again.', unauthorized: true };
  }
  try {
    return { ok: true, data: await run(getSupabase()) };
  } catch (e) {
    console.error('Admin action failed:', e);
    const { message, code } = (e ?? {}) as { message?: unknown; code?: string };
    if (code === '23505') return { ok: false, error: 'That already exists.' };
    return { ok: false, error: typeof message === 'string' && message ? message : 'Something went wrong' };
  }
}
