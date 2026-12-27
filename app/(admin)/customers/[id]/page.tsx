import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, MessageSquare, NotebookPen, Phone, ShoppingBag } from 'lucide-react';
import { CustomerDetails, DeleteNote, FollowUp, NoteForm } from '@/components/CustomerPanels';
import { AdminHeader } from '@/components/layout/AdminHeader';
import { Avatar, ErrorNotice, StatusBadge } from '@/components/ui/parts';
import { getCustomer } from '@/lib/data';
import { ago, formatDate, formatDateTime, itemList, rupees, whatsappLink } from '@/lib/format';

export default async function CustomerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const result = await getCustomer(id);
  if (!result.ok) {
    return (
      <>
        <AdminHeader title="Customer" />
        <ErrorNotice message={result.error} />
      </>
    );
  }
  if (!result.data) notFound();
  const { customer: c, orders, notes, messages } = result.data;

  // Orders, notes and messages told as one story, newest first.
  const story = [
    ...orders.map((o) => ({ kind: 'order' as const, at: o.created_at, id: o.id, order: o })),
    ...notes.map((n) => ({ kind: 'note' as const, at: n.created_at, id: n.id, body: n.body })),
    ...messages.map((m) => ({ kind: 'message' as const, at: m.created_at, id: m.id, body: m.message })),
  ].sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
  const icons = { order: ShoppingBag, note: NotebookPen, message: MessageSquare };

  const figures = [
    { label: 'Spent', value: rupees(c.total_spent) },
    { label: 'Orders', value: String(c.order_count) },
    { label: 'Last order', value: c.last_order_at ? ago(c.last_order_at) : 'None yet' },
  ];

  return (
    <div className="space-y-6 px-5 py-6 md:px-8">
      <section aria-label="Summary" className="panel p-6 md:p-8">
        <Link href="/customers" className="inline-flex min-h-9 items-center gap-1.5 text-slate-500 hover:text-slate-900">
          <ArrowLeft className="size-4" /> All customers
        </Link>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            <Avatar name={c.name} className="!size-16 !bg-haldi text-2xl !text-velvet" />
            <div>
              <h1 className="font-bold tracking-tight text-3xl leading-tight">{c.name}</h1>
              <p className="text-slate-500">{[c.phone, c.city].filter(Boolean).join(', ')}</p>
            </div>
          </div>
          <div className="flex gap-2">
            <a href={whatsappLink(c.phone, `Hello ${c.name}, this is Tibb-e-Desi.`)} target="_blank" rel="noopener noreferrer" className="btn-haldi">WhatsApp</a>
            <a href={`tel:+91${c.phone}`} className="btn min-h-12"><Phone className="size-4" /> Call</a>
          </div>
        </div>
        <dl className="mt-6 flex flex-wrap gap-x-12 gap-y-4 border-t border-slate-200 pt-5">
          {figures.map((f) => (
            <div key={f.label}>
              <dt className="text-slate-500">{f.label}</dt>
              <dd className="text-2xl font-bold first-letter:uppercase">{f.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="grid items-start gap-6 xl:grid-cols-[1.4fr_1fr]">
        <section aria-labelledby="story" className="card min-w-0 p-5 md:p-6">
          <h2 id="story" className="text-xl font-bold">Notes and history</h2>
          <NoteForm customerId={c.id} />
          <ol className="mt-6 space-y-6">
            {story.map((e) => {
              const Icon = icons[e.kind];
              return (
                <li key={`${e.kind}-${e.id}`} className="flex gap-4">
                  <span className={`grid size-10 shrink-0 place-items-center rounded-full ${e.kind === 'note' ? 'bg-amber-100 text-amber-900' : 'bg-emerald-50 text-emerald-700'}`}>
                    <Icon className="size-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    {e.kind === 'order' ? (
                      <>
                        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                          <Link href={`/orders/${e.id}`} className="font-bold hover:underline">{itemList(e.order.order_items) || e.order.order_number}</Link>
                          <span className="font-bold tabular-nums">{rupees(e.order.total_amount)}</span>
                        </div>
                        <div className="mt-1 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                          <span className="text-sm text-slate-500">Ordered {formatDateTime(e.at)}</span>
                          <StatusBadge status={e.order.order_status} />
                        </div>
                      </>
                    ) : (
                      <>
                        <p className="whitespace-pre-line break-words">{e.body}</p>
                        <p className="text-sm text-slate-500">{e.kind === 'note' ? 'Your note' : 'Message from the website'}, {formatDateTime(e.at)}</p>
                      </>
                    )}
                  </div>
                  {e.kind === 'note' && <DeleteNote id={e.id} />}
                </li>
              );
            })}
          </ol>
          <p className="mt-6 border-t border-slate-200 pt-4 text-slate-500">Customer since {formatDate(c.created_at)}</p>
        </section>
        <div className="min-w-0 space-y-6">
          <FollowUp customer={c} />
          <CustomerDetails customer={c} />
        </div>
      </div>
    </div>
  );
}
