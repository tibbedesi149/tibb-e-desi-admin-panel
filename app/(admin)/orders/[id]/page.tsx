import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, Check, MessageSquareQuote, Phone } from 'lucide-react';
import { LogoMark } from '@/components/Logo';
import { Shadowfax } from '@/components/Shadowfax';
import { OrderCorrections, OrderNextStep, PrintButton } from '@/components/OrderControls';
import { AdminHeader } from '@/components/layout/AdminHeader';
import { Avatar, ErrorNotice } from '@/components/ui/parts';
import { Photo } from '@/components/ui/Photo';
import { getOrder } from '@/lib/data';
import { shadowfaxLive, shadowfaxReady } from '@/lib/shadowfax';
import { formatDate, formatDateTime, rupees, whatsappLink } from '@/lib/format';
import type { Order, OrderEvent } from '@/lib/types';

function customerMessage(o: Order) {
  const start = `Hello ${o.customer_name}, this is Tibb-e-Desi about your order ${o.order_number}.`;
  if (o.order_status === 'shipped') {
    const tracking = o.tracking_number ? ` ${o.courier ?? 'Courier'} tracking number: ${o.tracking_number}.` : '';
    return `${start} It is on the way.${tracking}${o.payment_status === 'pending' ? ` Please keep ${rupees(o.total_amount)} in cash ready.` : ''}`;
  }
  if (o.order_status === 'delivered') return `${start} It has been delivered. Do you have any questions about how to take it?`;
  if (o.order_status === 'cancelled') return `${start} It has been cancelled.`;
  if (o.order_status === 'awaiting_payment') {
    return `${start} Your online payment of ${rupees(o.total_amount)} was not finished. Can we help? You can also choose cash on delivery.`;
  }
  if (o.payment_status === 'paid') return `${start} We received your payment of ${rupees(o.total_amount)} and are packing it now.`;
  return `${start} The total is ${rupees(o.total_amount)}, to pay in cash on delivery. Please reply YES to confirm.`;
}

function Progress({ order: o, events }: { order: Order; events: OrderEvent[] }) {
  // Events come newest first, so this is the last time each step happened.
  const when = (end: string) => events.find((e) => e.event.endsWith(end))?.created_at;
  const shipped = ['shipped', 'delivered'].includes(o.order_status);
  const online = Boolean(o.razorpay_payment_id);
  const paid = {
    label: online ? 'Paid online' : 'Cash received', done: online || o.payment_status === 'paid',
    at: online ? events.find((e) => /^(Paid online|Test payment)/.test(e.event))?.created_at : when('marked as received'),
  };
  const steps = [
    { label: 'Ordered', done: true, at: o.created_at },
    ...(online ? [paid] : []),
    { label: 'Shipped', done: shipped, at: when('to shipped') },
    { label: 'Delivered', done: o.order_status === 'delivered', at: when('to delivered') },
    ...(online ? [] : [paid]),
  ];
  return (
    <ol className="grid grid-cols-4">
      {steps.map((s, i) => (
        <li key={s.label} className="relative text-center">
          {i > 0 && <span aria-hidden="true" className={`absolute right-1/2 top-[18px] h-1 w-full ${s.done ? 'bg-haldi' : 'bg-slate-200'}`} />}
          <span className={`relative z-10 mx-auto grid size-10 place-items-center rounded-full font-bold ${s.done ? 'bg-haldi text-velvet' : 'bg-slate-200 text-slate-600'}`}>
            {s.done ? <Check className="size-5" strokeWidth={3} /> : i + 1}
          </span>
          <span className={`mt-2 block leading-tight ${s.done ? 'font-bold' : 'text-slate-500'}`}>
            {s.label}<span className="sr-only">{s.done ? ' (done)' : ' (not yet)'}</span>
          </span>
          {s.done && s.at && <span className="block text-sm text-slate-500">{formatDate(s.at)}</span>}
        </li>
      ))}
    </ol>
  );
}

const TOTAL_LABEL: Partial<Record<Order['payment_status'], string>> = { paid: 'Paid', refunded: 'Refunded' };

function Totals({ order: o }: { order: Order }) {
  return (
    <dl className="ml-auto max-w-xs space-y-1.5 tabular-nums">
      {o.subtotal !== null && <div className="flex justify-between"><dt>Subtotal</dt><dd>{rupees(o.subtotal)}</dd></div>}
      {Number(o.discount_amount) > 0 && (
        <div className="flex justify-between"><dt>Discount ({o.coupon_code})</dt><dd>−{rupees(o.discount_amount)}</dd></div>
      )}
      {o.subtotal !== null && (
        <div className="flex justify-between"><dt>Delivery</dt><dd>{Number(o.shipping_fee) ? rupees(o.shipping_fee) : 'Free'}</dd></div>
      )}
      <div className="flex justify-between border-t border-slate-300 pt-2 text-xl font-bold">
        <dt>{TOTAL_LABEL[o.payment_status] ?? 'Cash to collect'}</dt><dd>{rupees(o.total_amount)}</dd>
      </div>
    </dl>
  );
}

function PackingSlip({ order: o }: { order: Order }) {
  return (
    <div className="hidden print:block">
      <div className="flex items-center gap-4 border-b-2 border-black pb-4">
        <LogoMark className="h-16 w-auto" ink="white" />
        <div>
          <p className="text-3xl font-bold tracking-tight">Tibb-e-Desi</p>
          <p>Order {o.order_number}, {formatDate(o.created_at)}</p>
        </div>
      </div>
      {o.payment_method === 'ONLINE TEST' && <p className="mt-4 text-2xl font-bold">TEST ORDER. DO NOT SEND.</p>}
      <p className="mt-6 font-bold">Deliver to</p>
      <address className="text-lg not-italic leading-snug">
        <strong>{o.customer_name}</strong><br />
        <span className="whitespace-pre-line">{o.shipping_address}</span><br />
        {[o.city, o.state, o.postal_code].filter(Boolean).join(', ')}<br />
        Phone: {o.customer_phone}
      </address>
      <table className="my-6 w-full border-y border-black">
        <tbody>
          {(o.order_items ?? []).map((i) => (
            <tr key={i.id} className="border-b border-slate-300 last:border-0">
              <td className="py-2">{i.quantity} × {i.product_name}</td>
              <td className="text-right tabular-nums">{rupees(i.total_price)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <Totals order={o} />
    </div>
  );
}

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const result = await getOrder(id);
  if (!result.ok) {
    return (
      <>
        <AdminHeader title="Order" />
        <ErrorNotice message={result.error} />
      </>
    );
  }
  const { order: o, events, photos, hasPickup } = result.data;
  if (!o) notFound();
  const items = o.order_items ?? [];

  return (
    <>
      <PackingSlip order={o} />
      <div className="space-y-6 px-5 py-6 md:px-8 print:hidden">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <Link href="/orders" className="inline-flex min-h-9 items-center gap-1.5 text-slate-600 hover:text-slate-900">
              <ArrowLeft className="size-4" /> All orders
            </Link>
            <h1 className="font-bold tracking-tight text-3xl leading-tight">{o.order_number}</h1>
            <p className="text-slate-500">Ordered {formatDateTime(o.created_at)}</p>
          </div>
          <PrintButton />
        </header>

        {o.payment_method === 'ONLINE TEST' && (
          <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 font-semibold text-red-800">
            This is a test payment. No money was received, so do not send anything. Cancel this order when you have finished testing.
          </p>
        )}
        {o.order_status === 'cancelled' && o.payment_status === 'paid' && o.razorpay_payment_id && o.payment_method === 'ONLINE' && (
          <p role="alert" className="rounded-xl border border-haldi bg-amber-50 p-4 font-semibold text-amber-900">
            This customer paid {rupees(o.total_amount)} online. Refund payment {o.razorpay_payment_id} in your Razorpay dashboard. It will show here as refunded.
          </p>
        )}

        <section aria-label="Progress" className="panel p-6 md:p-8">
          {!['cancelled', 'awaiting_payment'].includes(o.order_status) && <Progress order={o} events={events} />}
          <OrderNextStep order={o} />
        </section>

        <div className="grid items-start gap-6 xl:grid-cols-[1.6fr_1fr]">
          <div className="min-w-0 space-y-6">
            <section aria-labelledby="items" className="card p-5 md:p-6">
              <h2 id="items" className="text-xl font-bold">In this parcel</h2>
              {items.length === 0 && <p className="mt-2 text-slate-500">This older order was saved without its items.</p>}
              <ul className="my-3 divide-y divide-slate-200 border-b border-slate-200">
                {items.map((i) => {
                  const photo = i.product_id && photos[i.product_id];
                  return (
                    <li key={i.id} className="flex items-center gap-3 py-4 sm:gap-4">
                      <div className="mehrab relative h-20 w-16 shrink-0 bg-emerald-100">
                        { }
                        {photo && <Photo src={photo} sizes="64px" />}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-lg font-bold">{i.product_name}</p>
                        <p className="text-slate-500">{rupees(i.unit_price)} each</p>
                      </div>
                      <p className="whitespace-nowrap text-lg font-bold">× {i.quantity}</p>
                      <p className="min-w-16 text-right font-semibold tabular-nums">{rupees(i.total_price)}</p>
                    </li>
                  );
                })}
              </ul>
              <Totals order={o} />
            </section>

            <section aria-labelledby="history" className="card p-5 md:p-6">
              <h2 id="history" className="text-xl font-bold">History</h2>
              {events.length === 0 && <p className="mt-1 text-slate-500">No changes recorded.</p>}
              <ol className="mt-4 border-l-2 border-slate-200">
                {events.map((e) => (
                  <li key={e.id} className="relative pb-5 pl-6 last:pb-0">
                    <span aria-hidden="true" className="absolute -left-[7px] top-1.5 size-3 rounded-full bg-emerald-600 ring-4 ring-surface" />
                    {e.event}
                    <span className="block text-sm text-slate-500">{formatDateTime(e.created_at)}</span>
                  </li>
                ))}
              </ol>
            </section>
          </div>

          <div className="min-w-0 space-y-6">
            <section aria-label="Customer" className="card p-5 md:p-6">
              <div className="flex items-center gap-4">
                <Avatar name={o.customer_name} />
                <div className="min-w-0">
                  <h2 className="text-xl font-bold">{o.customer_name}</h2>
                  {o.customer_id && <Link href={`/customers/${o.customer_id}`} className="link">See customer</Link>}
                </div>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2">
                <a href={whatsappLink(o.customer_phone, customerMessage(o))} target="_blank" rel="noopener noreferrer" className="btn-primary">WhatsApp</a>
                <a href={`tel:+91${o.customer_phone}`} className="btn"><Phone className="size-4" /> Call</a>
              </div>
              <p className="mt-2 text-sm text-slate-500">WhatsApp opens with a message about this order. You check it and send it.</p>
              <address className="mt-4 border-t border-slate-200 pt-4 not-italic">
                <p className="font-semibold">Deliver to</p>
                <p className="whitespace-pre-line">{o.shipping_address}</p>
                <p>{[o.city, o.state, o.postal_code].filter(Boolean).join(', ')}</p>
                <p className="mt-2">{o.customer_phone}</p>
                {o.customer_email && <p className="break-all">{o.customer_email}</p>}
              </address>
              {o.notes && (
                <div className="mt-4 flex gap-3 rounded-lg bg-amber-50 p-4">
                  <MessageSquareQuote className="mt-0.5 size-5 shrink-0 text-amber-800" />
                  <p><strong className="block">Note from the customer</strong>{o.notes}</p>
                </div>
              )}
            </section>
            {(shadowfaxReady() || o.shadowfax_awb) && <Shadowfax order={o} live={shadowfaxLive()} hasPickup={hasPickup} />}
            <OrderCorrections order={o} />
          </div>
        </div>
      </div>
    </>
  );
}
