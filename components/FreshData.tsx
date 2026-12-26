'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

/** Fetches new orders and messages when you come back to this tab after a minute or more. */
export function FreshData() {
  const router = useRouter();
  useEffect(() => {
    let left = 0;
    const onChange = () => {
      if (document.hidden) left = Date.now();
      else if (left && Date.now() - left > 60_000) router.refresh();
    };
    document.addEventListener('visibilitychange', onChange);
    return () => document.removeEventListener('visibilitychange', onChange);
  }, [router]);
  return null;
}
