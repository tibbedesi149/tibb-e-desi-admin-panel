'use server';

import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import {
  SESSION_COOKIE,
  SESSION_SECONDS,
  checkPassword,
  createSessionToken,
  isLoginConfigured,
} from '@/lib/session';

// Shared by all visitors, because client IP headers can be faked. Kept in
// memory, so it applies per server process.
const MAX_FAILURES = 10;
const WINDOW_MS = 60_000;
let failures: number[] = [];

// A secure cookie needs https. The phone app may also reach this computer over
// home Wi-Fi without it, and only an address inside that network may do so.
async function isHomeNetwork() {
  const h = await headers();
  const host = (h.get('host') ?? '').replace(/:\d+$/, '');
  return h.get('x-forwarded-proto') === 'http' && /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)[\d.]+$/.test(host);
}

export async function login(_previous: string | null, formData: FormData): Promise<string | null> {
  if (!isLoginConfigured()) {
    return 'Login is not set up. Set ADMIN_PASSWORD (12+ characters) and SESSION_SECRET (32+ characters) on the server.';
  }

  const now = Date.now();
  failures = failures.filter((time) => now - time < WINDOW_MS);
  if (failures.length >= MAX_FAILURES) {
    return 'Too many failed attempts. Wait a minute and try again.';
  }

  const password = formData.get('password');
  if (typeof password !== 'string' || !checkPassword(password)) {
    failures.push(now);
    return 'Incorrect password.';
  }

  (await cookies()).set(SESSION_COOKIE, createSessionToken(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production' && !(await isHomeNetwork()),
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_SECONDS,
  });
  redirect('/');
}

export async function logout() {
  (await cookies()).delete(SESSION_COOKIE);
  redirect('/login');
}
