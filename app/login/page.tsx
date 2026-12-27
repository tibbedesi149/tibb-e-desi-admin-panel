'use client';

import { useActionState } from 'react';
import { LogoMark } from '@/components/Logo';
import { login } from '@/app/actions/auth';

export default function LoginPage() {
  const [error, action, pending] = useActionState(login, null);

  return (
    <main className="grid min-h-dvh place-items-center p-5">
      <form action={action} className="w-full max-w-sm space-y-5 panel p-8">
        <div>
          <LogoMark className="mb-4 h-20 w-auto text-haldi" />
          <h1 className="text-3xl">Tibb-e-Desi</h1>
          <p className="text-slate-500">Sign in to manage the shop</p>
        </div>
        <div>
          <label htmlFor="password" className="label">Password</label>
          <input id="password" name="password" type="password" autoComplete="current-password" required autoFocus className="field" />
        </div>
        {error && <p role="alert" className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-red-800">{error}</p>}
        <button type="submit" disabled={pending} className="btn-primary w-full">{pending ? 'Signing in…' : 'Sign in'}</button>
      </form>
    </main>
  );
}
