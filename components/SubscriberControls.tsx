'use client';

import { useState } from 'react';
import { Download, Search, Trash2 } from 'lucide-react';
import { deleteSubscriber } from '@/app/actions/data';
import { ActionError } from '@/components/ui/ActionError';
import { Avatar } from '@/components/ui/parts';
import { ago, downloadCsv, formatDate } from '@/lib/format';
import type { NewsletterSubscriber } from '@/lib/types';
import { useAction } from '@/lib/use-action';

export function ExportSubscribers({ subscribers }: { subscribers: NewsletterSubscriber[] }) {
  return (
    <button
      type="button"
      onClick={() => downloadCsv('subscribers', ['Email', 'Joined'], subscribers.map((s) => [s.email, formatDate(s.created_at)]))}
      className="btn"
    >
      <Download className="size-4" /> Export CSV
    </button>
  );
}

function Subscriber({ subscriber: s }: { subscriber: NewsletterSubscriber }) {
  const { run, busy, error } = useAction();
  return (
    <li className="px-5 py-3">
      <div className="flex items-center gap-4">
        <Avatar name={s.email} className="!size-10" />
        <div className="min-w-0 flex-1 sm:flex sm:items-center sm:justify-between sm:gap-4">
          <p className="break-all font-semibold">{s.email}</p>
          <p className="whitespace-nowrap text-slate-500">Joined {ago(s.created_at)}</p>
        </div>
        <button
          type="button" disabled={busy} aria-label={`Remove ${s.email}`} title="Remove"
          onClick={() => confirm(`Remove ${s.email} from the mailing list?`) && run(() => deleteSubscriber(s.id))}
          className="grid size-10 shrink-0 place-items-center text-slate-400 hover:text-red-700"
        >
          <Trash2 className="size-4" />
        </button>
      </div>
      <ActionError message={error} />
    </li>
  );
}

export function SubscriberList({ subscribers }: { subscribers: NewsletterSubscriber[] }) {
  const [search, setSearch] = useState('');
  const shown = subscribers.filter((s) => s.email.toLowerCase().includes(search.trim().toLowerCase()));
  return (
    <div className="space-y-4">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-slate-400" />
        <input
          type="search" value={search} onChange={(e) => setSearch(e.target.value)}
          aria-label="Find an email address" placeholder="Find an email address" className="field min-h-12 !pl-11"
        />
      </div>
      <div className="card overflow-hidden">
        {shown.length === 0 ? (
          <p className="px-4 py-14 text-center text-slate-500">No address matches this search.</p>
        ) : (
          <ul className="divide-y divide-slate-200">{shown.map((s) => <Subscriber key={s.id} subscriber={s} />)}</ul>
        )}
      </div>
    </div>
  );
}
