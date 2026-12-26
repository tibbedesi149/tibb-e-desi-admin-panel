'use client';

import { useEffect, useRef } from 'react';
import Form from 'next/form';
import Link from 'next/link';
import { ChevronRight, Globe, MessageSquare, Search } from 'lucide-react';
import { ThemeButton } from '@/components/ThemeButton';

const ICON = 'relative grid size-10 place-items-center rounded-lg text-slate-600 transition hover:bg-slate-100 hover:text-slate-900';

export function TopBar({ page, site, messages }: { page: string; site: string | null; messages: number }) {
  const search = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        search.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="bar sticky top-0 z-30 hidden h-16 items-center gap-2 border-b border-slate-200 px-8 lg:ml-64 lg:flex print:hidden">
      <p className="mr-auto flex items-center gap-2 text-slate-500">
        Shop <ChevronRight className="size-4" /> <span className="font-semibold text-slate-900">{page}</span>
      </p>
      <Form action="/orders" role="search" className="relative w-80">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4.5 -translate-y-1/2 text-slate-400" />
        <input ref={search} name="q" type="search" aria-label="Find an order" placeholder="Find an order, name or phone" className="field !pl-10 !pr-14 !text-sm" />
        <kbd className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded border border-slate-200 bg-slate-100 px-1.5 text-xs text-slate-500">⌘K</kbd>
      </Form>
      <Link href="/inquiries" title="Messages" className={ICON}>
        <MessageSquare className="size-5" />
        {messages > 0 && <span className="absolute right-2 top-2 size-2.5 rounded-full border-2 border-surface bg-haldi" />}
        <span className="sr-only">{messages} messages to answer</span>
      </Link>
      {site && (
        <a href={site} target="_blank" rel="noopener noreferrer" title="Open website" className={ICON}>
          <Globe className="size-5" /><span className="sr-only">Open website</span>
        </a>
      )}
      <ThemeButton />
    </div>
  );
}
