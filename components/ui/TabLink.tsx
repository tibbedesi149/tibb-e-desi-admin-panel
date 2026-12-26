'use client';

import Link from 'next/link';
import { useEffect, useRef } from 'react';

/** A tab that scrolls itself into view when selected, for narrow phones. */
export function TabLink({ href, current, children }: { href: string; current: boolean; children: React.ReactNode }) {
  const ref = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    const tab = ref.current;
    const bar = tab?.parentElement;
    if (current && tab && bar) bar.scrollLeft += tab.getBoundingClientRect().left - bar.getBoundingClientRect().left - 60;
  }, [current]);
  return <Link ref={ref} href={href} aria-current={current ? 'true' : undefined} className="tab">{children}</Link>;
}
