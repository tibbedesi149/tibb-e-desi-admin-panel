import Link from 'next/link';
import { CalendarClock, MessageCircle } from 'lucide-react';
import { AddCustomer } from '@/components/AddCustomer';
import { ExportButton } from '@/components/ExportButton';
import { AdminHeader } from '@/components/layout/AdminHeader';
import { Avatar, Empty, ErrorNotice, ListFilter, Pager } from '@/components/ui/parts';
import { getCustomers, PAGE_SIZE } from '@/lib/data';
import { ago, formatDate, rupees, today, whatsappLink } from '@/lib/format';

type Props = { searchParams: Promise<{ filter?: string; q?: string; page?: string }> };

const EMPTY: Record<string, string> = {
  '': 'Your first customer will appear with their first order.',
  'follow-up': 'No one to call today. Set a follow-up date on a customer to be reminded.',
  repeat: 'Customers who order twice or more will appear here.',
  leads: 'People you add who have not ordered yet will appear here.',
};

export default async function CustomersPage({ searchParams }: Props) {
  const { filter = '', q = '', page: pageParam } = await searchParams;
  const page = Math.max(1, Math.trunc(Number(pageParam)) || 1);
  const tab = filter in EMPTY ? filter : '';
  const result = await getCustomers(tab, q, page);
  if (!result.ok) {
    return (
      <>
        <AdminHeader title="Customers" />
        <ErrorNotice message={result.error} />
      </>
    );
  }
  const { customers, total, counts } = result.data;

  return (
    <>
      <AdminHeader title="Customers" action={<><ExportButton kind="customers" /><AddCustomer /></>} />
      <div className="space-y-5 px-5 py-4 md:px-8">
        <ListFilter
          path="/customers"
          q={q}
          placeholder="Find by name, phone, email or city"
          name="filter"
          value={tab}
          options={[
            { value: '', label: 'All', count: counts[''] },
            { value: 'follow-up', label: 'Call today', count: counts['follow-up'], alert: true },
            { value: 'repeat', label: 'Repeat buyers', count: counts.repeat },
            { value: 'leads', label: 'Not ordered yet', count: counts.leads },
          ]}
        />
        <div className="card overflow-hidden">
          {customers.length === 0 ? (
            <Empty>{q ? 'No customers match this search.' : EMPTY[tab]}</Empty>
          ) : (
            <ul className="divide-y divide-slate-200">
              {customers.map((c) => (
                <li key={c.id} className="relative flex flex-wrap items-center gap-x-5 gap-y-3 px-5 py-4 transition-colors hover:bg-slate-50">
                  <Avatar name={c.name} />
                  <div className="min-w-0 flex-1 basis-40">
                    <Link href={`/customers/${c.id}`} className="text-lg font-bold leading-snug after:absolute after:inset-0">{c.name}</Link>
                    <p className="text-slate-500">{[c.phone, c.city].filter(Boolean).join(', ')}</p>
                    {(c.tags.length > 0 || c.follow_up_on) && (
                      <p className="mt-1.5 flex flex-wrap gap-1.5">
                        {c.follow_up_on && (
                          <span className={`inline-flex items-center gap-1.5 rounded px-2 py-0.5 text-sm font-semibold ${c.follow_up_on <= today() ? 'bg-haldi text-velvet' : 'bg-emerald-50 text-emerald-800'}`}>
                            <CalendarClock className="size-3.5" />
                            {c.follow_up_on <= today() ? 'Call today' : `Call ${formatDate(c.follow_up_on)}`}
                          </span>
                        )}
                        {c.tags.map((t) => <span key={t} className="rounded bg-slate-100 px-2 py-0.5 text-sm">{t}</span>)}
                      </p>
                    )}
                  </div>
                  <div className="order-1 w-full pl-[4.25rem] sm:order-none sm:w-52 sm:pl-0 sm:text-right">
                    <p className="text-lg font-bold tabular-nums">{rupees(c.total_spent)}</p>
                    <p className="text-slate-500">
                      {Number(c.order_count) === 0
                        ? 'No orders yet'
                        : `${c.order_count} ${Number(c.order_count) === 1 ? 'order' : 'orders'}, last ${ago(c.last_order_at!)}`}
                    </p>
                  </div>
                  <a
                    href={whatsappLink(c.phone)} target="_blank" rel="noopener noreferrer"
                    aria-label={`WhatsApp ${c.name}`} title="WhatsApp"
                    className="btn relative z-10 !size-11 !p-0"
                  >
                    <MessageCircle className="size-5 text-emerald-700" />
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
        <Pager path="/customers" page={page} total={total} pageSize={PAGE_SIZE} params={{ filter: tab, q }} />
      </div>
    </>
  );
}
