import 'server-only';
import { createHash } from 'node:crypto';
import { headers } from 'next/headers';
import { getSupabase } from '@/lib/supabase';

const MAX_ATTEMPTS = 10;
const WINDOW_MS = 10 * 60_000;
let attempts: number[] = [];

/** Used only when the database cannot answer. It counts all visitors of this one server process together. */
function allowedHere() {
  const now = Date.now();
  attempts = attempts.filter((time) => now - time < WINDOW_MS);
  if (attempts.length >= MAX_ATTEMPTS) return false;
  attempts.push(now);
  return true;
}

/** The visitor's address, set by Vercel or by our own web server, and stored only as a hash. */
async function visitor() {
  const h = await headers();
  const address = h.get('x-vercel-forwarded-for') ?? h.get('x-forwarded-for') ?? 'unknown';
  return createHash('sha256').update(`${process.env.SESSION_SECRET}:${address.split(',')[0].trim()}`).digest('hex');
}

/** Counts a sign-in attempt. False means there were too many: 10 in 10 minutes. */
export async function allowLogin() {
  try {
    const { data, error } = await getSupabase()
      .rpc('allow_admin_login', { p_visitor: await visitor() })
      .abortSignal(AbortSignal.timeout(4000));
    if (error) throw error;
    return data === true;
  } catch (e) {
    console.error('Could not count the sign-in attempt in the database:', e);
    return allowedHere();
  }
}

/** After a correct password, earlier mistakes no longer count. */
export async function forgetLoginAttempts() {
  attempts = [];
  try {
    await getSupabase()
      .from('admin_login_attempts')
      .delete()
      .eq('visitor', await visitor())
      .abortSignal(AbortSignal.timeout(4000));
  } catch (e) {
    console.error('Could not clear the sign-in attempts:', e);
  }
}
