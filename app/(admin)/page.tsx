import Link from 'next/link';
import {
  Banknote, ChevronRight, IndianRupee, MessageSquare, Package, PackageOpen, PhoneCall, Users,
  type LucideIcon,
} from 'lucide-react';
import { AdminHeader } from '@/components/layout/AdminHeader';
import { SalesChart } from '@/components/SalesChart';
import { NextStep } from '@/components/NextStep';
import { ErrorNotice } from '@/components/ui/parts';
import { Photo } from '@/components/ui/Photo';
import { getDashboard } from '@/lib/data';
import { formatDate, itemList, rupees, today } from '@/lib/format';

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

function waiting(since: string) {
  const days = Math.floor((new Date().getTime() - new Date(since).getTime()) / 86_400_000);
  return days < 1 ? 'Ordered in the last day' : `Waiting ${plural(days, 'day')}`;
}

/** One headline number. `tint` colors the icon and the corner of the sheet. */
function Stat({ href, icon: Icon, tint, label, value, badge, foot }: {
  href: string; icon: LucideIcon; tint: string; label: string; value: string | number; badge: string; foot: string;
}) {
  return (
    <Link href={href} className="card tint lift block p-4 sm:p-5" style={{ '--tint': tint } as React.CSSProperties}>
      <span className="flex items-center gap-3 text-slate-600 max-sm:flex-col max-sm:items-start max-sm:gap-2">
        <span className="grid size-10 place-items-center rounded-xl" style={{ color: tint, background: `color-mix(in srgb, ${tint} 14%, transparent)` }}>
          <Icon className="size-5" />
        </span>
        {label}
      </span>
      <span className="mt-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <span className="text-2xl font-bold tracking-tight tabular-nums sm:text-4xl xl:text-3xl 2xl:text-4xl">{value}</span>
        <span className="rounded-full px-2.5 py-0.5 text-sm font-semibold text-slate-700" style={{ background: `color-mix(in srgb, ${tint} 14%, transparent)` }}>{badge}</span>
      </span>
      <span className="mt-4 block border-t border-dashed border-slate-200 pt-3 text-sm text-slate-500">{foot}</span>
    </Link>
  );
}

function Stage({ href, color, label, count, total }: { href: string; color: string; label: string; count: number; total: number }) {
  const share = total ? Math.round((count / total) * 100) : 0;
  return (
    <Link href={href} className="group block">
      <span className="flex items-center gap-2 text-slate-600 group-hover:text-slate-900 group-hover:underline">
        <span className="size-2.5 rounded-full" style={{ background: color }} /> {label}
      </span>
      <span className="mt-1 flex items-baseline gap-2">
        <span className="text-3xl font-bold tracking-tight tabular-nums">{count}</span>
        <span className="text-sm text-slate-500">{share}%</span>
      </span>
      <span className="mt-2 block h-1 overflow-hidden rounded-full bg-slate-200">
        <span className="block h-full origin-left animate-grow-across rounded-full" style={{ width: `${share}%`, background: color }} />
      </span>
    </Link>
  );
}

function Ring({ percent }: { percent: number }) {
  return (
    <div className="relative size-36 shrink-0">
      <svg viewBox="0 0 100 100" aria-hidden="true" className="size-full -rotate-90">
        <circle cx="50" cy="50" r="43" fill="none" strokeWidth="8" className="stroke-slate-200" />
        <circle cx="50" cy="50" r="43" fill="none" strokeWidth="8" pathLength="100" strokeDasharray={`${percent} 100`} className="ring-arc stroke-emerald-500" />
      </svg>
      <p className="absolute inset-0 grid place-content-center text-center">
        <span className="text-3xl font-bold tracking-tight tabular-nums">{percent}%</span>
        <span className="text-sm text-slate-500">received</span>
      </p>
    </div>
  );
}

function Task({ href, icon: Icon, title, detail }: { href: string; icon: LucideIcon; title: string; detail: string }) {
  return (
    <li>
      <Link href={href} className="flex items-center gap-4 px-5 py-3.5 hover:bg-slate-50">
        <Icon className="size-5 shrink-0 text-emerald-700" />
        <span className="min-w-0 flex-1">
          <span className="block font-semibold">{title}</span>
          <span className="block truncate text-slate-500">{detail}</span>
        </span>
        <ChevronRight className="size-5 shrink-0 text-slate-400" />
      </Link>
    </li>
  );
}

export default async function DashboardPage() {
  const result = await getDashboard();
  if (!result.ok) {
    return (
      <>
        <AdminHeader title="Dashboard" />
        <ErrorNotice message={result.error} />
      </>
    );
  }
  const { stats: s, toPack, photos } = result.data;
  const packCount = s.by_status.processing ?? 0;
  const yesterday = s.daily[s.daily.length - 2];
  const cashTotal = Number(s.cash_collected) + Number(s.cash_to_collect);
  const received = cashTotal ? Math.round((Number(s.cash_collected) / cashTotal) * 100) : 0;
  const orders = Object.values(s.by_status).reduce((sum, n) => sum + n, 0) - (s.by_status.awaiting_payment ?? 0);
  const todo = [
    packCount > 0 && `${plural(packCount, 'order')} to pack`,
    s.unread_messages > 0 && `${plural(s.unread_messages, 'message')} to answer`,
    s.follow_ups.length > 0 && `${plural(s.follow_ups.length, 'customer')} to call`,
  ].filter((t) => t !== false);
  const topSales = Math.max(...s.top_products.map((p) => Number(p.sales)), 1);
  const nothingElse = !s.unread_messages && !s.follow_ups.length && !s.low_stock.length;

  return (
    <>
      <header className="flex flex-wrap items-end justify-between gap-4 px-5 pb-1 pt-6 md:px-8 md:pt-8">
        <div>
          <p className="eyebrow">
            {new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' })}
          </p>
          <h1 className="mt-2 text-4xl">Welcome <span className="text-emerald-700">back</span></h1>
          <p className="mt-2 text-lg text-slate-600">
            {todo.length ? `You have ${new Intl.ListFormat('en-IN').format(todo)}.` : 'Nothing is waiting for you.'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/products" className="btn"><Package className="size-4" /> Update stock</Link>
          <Link href="/orders?status=processing" className="btn-primary"><PackageOpen className="size-4" /> Orders to pack</Link>
        </div>
      </header>

      <div className="space-y-6 px-5 py-5 md:px-8">
        <section aria-label="Today" className="grid grid-cols-2 gap-3 sm:gap-5 xl:grid-cols-4">
          <Stat
            href="/orders" icon={IndianRupee} tint="#22936a" label="Sales today" value={rupees(s.sales_today)}
            badge={plural(s.orders_today, 'order')} foot={`Yesterday ${rupees(yesterday.sales)} from ${plural(yesterday.orders, 'order')}`}
          />
          <Stat
            href="/orders?status=processing" icon={PackageOpen} tint="#d9920a" label="To pack" value={packCount}
            badge={packCount ? 'Needs you' : 'All done'} foot={toPack[0] ? `Longest: ${waiting(toPack[0].created_at).toLowerCase()}` : 'New orders will show here'}
          />
          <Stat
            href="/orders?status=cash" icon={Banknote} tint="#8b5cf6" label="Cash to collect" value={rupees(s.cash_to_collect)}
            badge={`${received}% in`} foot={`${rupees(s.cash_collected)} received so far`}
          />
          <Stat
            href="/customers" icon={Users} tint="#0e9bd8" label="Customers" value={s.customers}
            badge={s.follow_ups.length ? `${s.follow_ups.length} to call` : 'No calls due'} foot={`${s.subscribers} on your mailing list`}
          />
        </section>

        <div className="grid gap-6 xl:grid-cols-[1.7fr_1fr]">
          <section aria-label="Sales" className="card p-5 md:p-6"><SalesChart daily={s.daily} /></section>
          <section aria-labelledby="cash" className="card flex flex-col p-5 md:p-6">
            <h2 id="cash" className="text-xl">Cash on delivery</h2>
            {Number(s.paid_online) > 0 && <p className="text-slate-500">Another {rupees(s.paid_online)} was paid online.</p>}
            <div className="flex flex-1 flex-wrap items-center gap-x-8 gap-y-5 py-5">
              <Ring percent={received} />
              <dl className="space-y-3">
                <div><dt className="text-slate-500">Received</dt><dd className="text-2xl font-bold tabular-nums">{rupees(s.cash_collected)}</dd></div>
                <div><dt className="text-slate-500">Still to come</dt><dd className="text-2xl font-bold tabular-nums">{rupees(s.cash_to_collect)}</dd></div>
              </dl>
            </div>
            <Link href="/orders?status=cash" className="link self-start">See delivered orders not paid yet</Link>
          </section>
        </div>

        <section aria-labelledby="stages" className="card p-5 md:p-6">
          <h2 id="stages" className="text-xl">Where your orders are</h2>
          <p className="text-slate-500">{plural(orders, 'order')} in all</p>
          <div className="mt-5 grid grid-cols-2 gap-x-8 gap-y-6 border-t border-slate-200 pt-5 lg:grid-cols-4">
            <Stage href="/orders?status=processing" color="#d9920a" label="To pack" count={packCount} total={orders} />
            <Stage href="/orders?status=shipped" color="#0e9bd8" label="On the way" count={s.by_status.shipped ?? 0} total={orders} />
            <Stage href="/orders?status=delivered" color="#22936a" label="Delivered" count={s.by_status.delivered ?? 0} total={orders} />
            <Stage href="/orders?status=cancelled" color="#dc4c4c" label="Cancelled" count={s.by_status.cancelled ?? 0} total={orders} />
          </div>
        </section>

        <div className="grid items-start gap-6 xl:grid-cols-[1.7fr_1fr]">
          <section aria-labelledby="pack" className="card overflow-hidden">
            <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
              <h2 id="pack" className="text-xl font-bold">Pack these next</h2>
              {packCount > toPack.length && <Link href="/orders?status=processing" className="link">See all {packCount}</Link>}
            </div>
            {toPack.length === 0 ? (
              <p className="px-5 py-10 text-center text-slate-500">Every order is packed. New ones will appear here.</p>
            ) : (
              <ul className="divide-y divide-slate-200">
                {toPack.map((o) => (
                  <li key={o.id} className="flex flex-wrap items-center gap-x-5 gap-y-3 px-5 py-4">
                    <div className="min-w-0 flex-1 basis-56">
                      <Link href={`/orders/${o.id}`} className="text-lg font-bold hover:underline">
                        {itemList(o.order_items) || o.order_number}
                      </Link>
                      <p className="text-slate-500">{o.customer_name}, {o.city}</p>
                    </div>
                    <div className="flex-1 sm:flex-none sm:text-right">
                      <p className="font-bold tabular-nums">{rupees(o.total_amount)}</p>
                      <p className="text-sm text-slate-500">{waiting(o.created_at)}</p>
                    </div>
                    <NextStep order={o} />
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section aria-labelledby="also" className="card overflow-hidden">
            <h2 id="also" className="border-b border-slate-200 px-5 py-4 text-xl font-bold">Also needs you</h2>
            {nothingElse && <p className="px-5 py-10 text-center text-slate-500">No messages, calls or restocking to do.</p>}
            <ul className="divide-y divide-slate-200">
              {s.unread_messages > 0 && (
                <Task href="/inquiries" icon={MessageSquare} title={`Answer ${plural(s.unread_messages, 'message')}`} detail="From the contact page" />
              )}
              {s.follow_ups.slice(0, 4).map((c) => (
                <Task
                  key={c.id} href={`/customers/${c.id}`} icon={PhoneCall} title={`Call ${c.name}`}
                  detail={c.follow_up_on < today() ? `Due since ${formatDate(c.follow_up_on)}` : 'Due today'}
                />
              ))}
              {s.low_stock.slice(0, 4).map((p) => (
                <Task key={p.id} href="/products" icon={Package} title={`Restock ${p.name}`} detail={p.stock === 0 ? 'Out of stock' : `${p.stock} left`} />
              ))}
            </ul>
          </section>
        </div>

        {s.top_products.length > 0 && (
          <section aria-labelledby="best" className="card p-5">
            <h2 id="best" className="text-xl font-bold">Best sellers, last 30 days</h2>
            <ol className="mt-5 grid grid-cols-2 gap-x-5 gap-y-7 md:grid-cols-5">
              {s.top_products.map((p) => (
                <li key={p.name}>
                  <div className="mehrab relative aspect-[4/5] bg-emerald-100">
                    {photos[p.name] ? (
                      <Photo src={photos[p.name]!} sizes="(min-width: 768px) 16vw, 45vw" />
                    ) : (
                      <span className="grid size-full place-items-center px-3 pt-8 text-center font-bold text-lg">{p.name}</span>
                    )}
                  </div>
                  <p className="mt-3 font-bold">{p.name}</p>
                  <p className="flex justify-between gap-2 tabular-nums"><span className="text-slate-500">{p.quantity} sold</span> {rupees(p.sales)}</p>
                  <div className="mt-1.5 h-1.5 rounded-full bg-slate-100" aria-hidden="true">
                    <div className="h-full origin-left animate-grow-across rounded-full bg-emerald-600" style={{ width: `${(Number(p.sales) / topSales) * 100}%` }} />
                  </div>
                </li>
              ))}
            </ol>
          </section>
        )}
      </div>
    </>
  );
}
