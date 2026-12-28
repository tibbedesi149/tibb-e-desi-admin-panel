import Link from 'next/link';
import { ExportButton } from '@/components/ExportButton';
import { NextStep } from '@/components/NextStep';
import { AdminHeader } from '@/components/layout/AdminHeader';
import { Empty, ErrorNotice, ListFilter, Pager, StatusBadge } from '@/components/ui/parts';
import { getOrders, PAGE_SIZE } from '@/lib/data';
import { ago, itemList, paymentLabel, rupees } from '@/lib/format';

type Props = { searchParams: Promise<{ status?: string; q?: string; page?: string }> };

const EMPTY: Record<string, string> = {
  '': 'Orders from the website will appear here.',
  processing: 'Nothing to pack. New orders will appear here.',
  shipped: 'No parcels are on the way.',
  cash: 'All the cash for delivered orders has been received.',
  delivered: 'No delivered orders yet.',
  awaiting_payment: 'Nobody is in the middle of paying online.',
  cancelled: 'No cancelled orders.',
};

export default async function OrdersPage({ searchParams }: Props) {
  const { status = '', q = '', page: pageParam } = await searchParams;
  const page = Math.max(1, Math.trunc(Number(pageParam)) || 1);
  const tab = status in EMPTY ? status : '';
  const result = await getOrders(tab, q, page);
  if (!result.ok) {
    return (
      <>
        <AdminHeader title="Orders" />
        <ErrorNotice message={result.error} />
      </>
    );
  }
  const { orders, total, counts } = result.data;

  return (
    <>
      <AdminHeader title="Orders" action={<ExportButton kind="orders" />} />
      <div className="space-y-5 px-5 py-4 md:px-8">
        <ListFilter
          path="/orders"
          q={q}
          placeholder="Find by order number, name, phone or city"
          name="status"
          value={tab}
          options={[
            { value: '', label: 'All', count: counts[''] },
            { value: 'processing', label: 'To pack', count: counts.processing, alert: true },
            { value: 'shipped', label: 'On the way', count: counts.shipped },
            { value: 'cash', label: 'Cash due', count: counts.cash, alert: true },
            { value: 'delivered', label: 'Delivered', count: counts.delivered },
            // Only there while somebody has not finished paying online.
            ...(counts.awaiting_payment || tab === 'awaiting_payment'
              ? [{ value: 'awaiting_payment', label: 'Not paid yet', count: counts.awaiting_payment }]
              : []),
            { value: 'cancelled', label: 'Cancelled', count: counts.cancelled },
          ]}
        />
        <div className="card overflow-hidden">
          {orders.length === 0 ? (
            <Empty>{q ? 'No orders match this search.' : EMPTY[tab]}</Empty>
          ) : (
            <ul className="divide-y divide-slate-200">
              {orders.map((o) => (
                <li
                  key={o.id}
                  className="relative grid grid-cols-[1fr_auto] items-center gap-x-5 gap-y-2 px-5 py-4 transition-colors hover:bg-slate-50 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_7.5rem_8rem_9rem]"
                >
                  <div className="min-w-0">
                    {/* The link covers the whole row; the button sits above it. */}
                    <Link href={`/orders/${o.id}`} className="text-lg font-bold leading-snug after:absolute after:inset-0">
                      {itemList(o.order_items) || 'Items not recorded'}
                    </Link>
                    <p className="text-slate-500">{o.order_number}, {ago(o.created_at)}</p>
                  </div>
                  <div className="text-right xl:order-3">
                    <p className="text-lg font-bold tabular-nums">{rupees(o.total_amount)}</p>
                    {!['cancelled', 'awaiting_payment'].includes(o.order_status) && (
                      <p className={o.payment_status === 'paid' ? 'text-emerald-700' : 'text-slate-500'}>
                        {paymentLabel(o)}
                      </p>
                    )}
                  </div>
                  <div className="min-w-0 xl:order-2">
                    <p className="truncate font-semibold">{o.customer_name}</p>
                    <p className="truncate text-slate-500">{o.city}, {o.customer_phone}</p>
                  </div>
                  <div className="justify-self-end xl:order-4 xl:justify-self-start"><StatusBadge status={o.order_status} /></div>
                  <div className="relative z-10 col-span-2 empty:hidden xl:order-5 xl:col-span-1"><NextStep order={o} /></div>
                </li>
              ))}
            </ul>
          )}
        </div>
        <Pager path="/orders" page={page} total={total} pageSize={PAGE_SIZE} params={{ status: tab, q }} />
      </div>
    </>
  );
}
