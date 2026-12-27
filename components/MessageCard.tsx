'use client';

import { useRouter } from 'next/navigation';
import { Check, Mail, Phone } from 'lucide-react';
import { customerFromMessage, deleteMessage, updateMessageStatus } from '@/app/actions/data';
import { ActionError } from '@/components/ui/ActionError';
import { Avatar } from '@/components/ui/parts';
import { ago, formatDateTime, whatsappLink } from '@/lib/format';
import type { ContactMessage } from '@/lib/types';
import { useAction } from '@/lib/use-action';

export function MessageCard({ message: m }: { message: ContactMessage }) {
  const router = useRouter();
  const { run, busy, error } = useAction();
  const answered = m.status === 'replied';
  const greeting = `Hello ${m.name}, this is Tibb-e-Desi. Thank you for your message.`;
  const mail = m.email && `mailto:${encodeURIComponent(m.email)}?subject=${encodeURIComponent('Your message to Tibb-e-Desi')}`;

  return (
    <article className="card flex flex-col p-5 md:p-6">
      <header className="flex items-start gap-4">
        <Avatar name={m.name} className={answered ? '' : '!bg-haldi !text-velvet'} />
        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-bold leading-snug">{m.name}</h2>
          <p className="break-words text-slate-500">{[m.phone, m.email].filter(Boolean).join(', ')}</p>
        </div>
        <time dateTime={m.created_at} title={formatDateTime(m.created_at)} className="shrink-0 text-slate-500 first-letter:uppercase">
          {ago(m.created_at)}
        </time>
      </header>

      <p className="mt-4 whitespace-pre-line break-words text-lg leading-relaxed">{m.message}</p>

      <div className="mt-5 flex flex-wrap gap-2">
        {m.phone && <a href={whatsappLink(m.phone, greeting)} target="_blank" rel="noopener noreferrer" className="btn-primary">WhatsApp</a>}
        {m.phone && <a href={`tel:${m.phone}`} className="btn"><Phone className="size-4" /> Call</a>}
        {mail && <a href={mail} className="btn"><Mail className="size-4" /> Email</a>}
        {!answered && (
          <button type="button" disabled={busy} onClick={() => run(() => updateMessageStatus(m.id, 'replied'))} className="btn">
            <Check className="size-4" /> Mark answered
          </button>
        )}
      </div>

      <footer className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-1 border-t border-slate-200 pt-3">
        {m.phone && (
          <button
            type="button" disabled={busy} className="link min-h-10"
            onClick={() => run(() => customerFromMessage(m.id), (id) => router.push(`/customers/${id}`))}
          >
            Open as customer
          </button>
        )}
        {answered && (
          <button type="button" disabled={busy} onClick={() => run(() => updateMessageStatus(m.id, 'unread'))} className="link min-h-10">
            Not answered yet
          </button>
        )}
        <button
          type="button" disabled={busy} className="ml-auto min-h-10 font-semibold text-red-700 hover:underline"
          onClick={() => confirm('Delete this message? This cannot be undone.') && run(() => deleteMessage(m.id))}
        >
          Delete
        </button>
      </footer>
      <ActionError message={error} />
    </article>
  );
}
