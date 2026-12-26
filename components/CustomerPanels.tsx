'use client';

import { useRouter } from 'next/navigation';
import { CalendarClock, Trash2 } from 'lucide-react';
import { addCustomerNote, deleteCustomer, deleteCustomerNote, updateCustomer } from '@/app/actions/data';
import { CustomerFields, readCustomerForm } from '@/components/CustomerForm';
import { ActionError } from '@/components/ui/ActionError';
import { formatDate, today } from '@/lib/format';
import type { CustomerSummary } from '@/lib/types';
import { useAction } from '@/lib/use-action';

const inDays = (days: number) =>
  new Date(Date.parse(today()) + days * 86_400_000).toISOString().slice(0, 10);

export function FollowUp({ customer: c }: { customer: CustomerSummary }) {
  const { run, busy, error } = useAction();
  const set = (date: string | null) => run(() => updateCustomer(c.id, { ...c, follow_up_on: date }));
  const due = c.follow_up_on !== null && c.follow_up_on <= today();

  return (
    <section aria-labelledby="follow" className={`card p-5 md:p-6 ${due ? '!border-haldi !bg-amber-50' : ''}`}>
      <h2 id="follow" className="flex items-center gap-2 text-xl font-bold">
        <CalendarClock className="size-5 text-emerald-700" />
        {!c.follow_up_on ? 'Remind me to call' : due ? 'Call today' : `Call on ${formatDate(c.follow_up_on)}`}
      </h2>
      <p className="mt-1 text-slate-600">
        {c.follow_up_on ? 'Set another day, or clear it once you have spoken.' : 'They will show on your dashboard that day.'}
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        {[{ label: 'In 3 days', days: 3 }, { label: 'In a week', days: 7 }, { label: 'In a month', days: 30 }].map((o) => (
          <button key={o.days} type="button" disabled={busy} onClick={() => set(inDays(o.days))} className="btn">{o.label}</button>
        ))}
        {c.follow_up_on && <button type="button" disabled={busy} onClick={() => set(null)} className="btn-primary">Done, clear it</button>}
      </div>
      <div className="mt-3 empty:hidden"><ActionError message={error} /></div>
    </section>
  );
}

export function CustomerDetails({ customer }: { customer: CustomerSummary }) {
  const router = useRouter();
  const { run, busy, error } = useAction();
  return (
    <section aria-labelledby="details" className="card p-5 md:p-6">
      <h2 id="details" className="mb-4 text-xl font-bold">Details</h2>
      <form
        key={JSON.stringify(customer)}
        onSubmit={(e) => {
          e.preventDefault();
          const values = readCustomerForm(e.currentTarget);
          run(() => updateCustomer(customer.id, values));
        }}
        className="space-y-5"
      >
        <CustomerFields customer={customer} />
        <ActionError message={error} />
        <div className="flex flex-wrap justify-between gap-3">
          <button disabled={busy} className="btn-primary">{busy ? 'Saving…' : 'Save details'}</button>
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              if (!confirm(`Delete ${customer.name} and all notes? This cannot be undone. Their orders stay in the order list.`)) return;
              run(() => deleteCustomer(customer.id), () => router.replace('/customers'));
            }}
            className="btn-danger"
          >
            Delete customer
          </button>
        </div>
      </form>
    </section>
  );
}

export function NoteForm({ customerId }: { customerId: string }) {
  const { run, busy, error } = useAction();
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const body = String(new FormData(form).get('body'));
        if (await run(() => addCustomerNote(customerId, body))) form.reset();
      }}
      className="mt-3 space-y-3 border-b border-slate-200 pb-6"
    >
      <label htmlFor="note" className="block text-slate-500">Write down calls, advice and requests. Customers never see this.</label>
      <textarea id="note" name="body" required rows={3} maxLength={3000} className="field" />
      <ActionError message={error} />
      <button disabled={busy} className="btn-primary">{busy ? 'Saving…' : 'Add note'}</button>
    </form>
  );
}

export function DeleteNote({ id }: { id: string }) {
  const { run, busy, error } = useAction();
  return (
    <div>
      <button
        type="button"
        aria-label="Delete note"
        disabled={busy}
        onClick={() => confirm('Delete this note?') && run(() => deleteCustomerNote(id))}
        className="grid size-10 place-items-center text-slate-400 hover:text-red-700"
      >
        <Trash2 className="size-4" />
      </button>
      <ActionError message={error} />
    </div>
  );
}
