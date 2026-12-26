'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { unwrap, type ActionResult } from '@/lib/result';

/** Runs a server action, then refreshes the page's data. Resolves to true if it worked. */
export function useAction() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [refreshing, startTransition] = useTransition();
  const [error, setError] = useState('');

  async function run<T>(action: () => Promise<ActionResult<T>>, onDone?: (data: T) => void) {
    setBusy(true);
    setError('');
    try {
      const data = unwrap(await action());
      startTransition(() => router.refresh());
      onDone?.(data);
      return true;
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : 'Something went wrong. Please try again.');
      return false;
    } finally {
      setBusy(false);
    }
  }

  return { run, busy: busy || refreshing, error, setError };
}
