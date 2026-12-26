'use client';

import { useState } from 'react';
import { rupees } from '@/lib/format';
import type { DashboardStats } from '@/lib/types';

const label = (day: string) =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' });

/** Rounds up to a number that reads well on the scale: 1, 2 or 5 followed by zeros. */
function niceMax(value: number) {
  const unit = 10 ** Math.floor(Math.log10(Math.max(value, 1)));
  return [1, 2, 5, 10].map((n) => n * unit).find((n) => n >= value) ?? value;
}

export function SalesChart({ daily }: { daily: DashboardStats['daily'] }) {
  const [range, setRange] = useState<7 | 30>(30);
  const [active, setActive] = useState<number | null>(null);
  const days = daily.slice(-range);
  const max = niceMax(Math.max(...days.map((d) => Number(d.sales)), 1000));
  const total = days.reduce((sum, d) => sum + Number(d.sales), 0);
  const orders = days.reduce((sum, d) => sum + Number(d.orders), 0);
  const point = active === null ? null : days[active];
  const last = days.length - 1;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-slate-500">
          Last {range} days: <strong className="text-lg text-slate-900">{rupees(total)}</strong> from {orders} {orders === 1 ? 'order' : 'orders'}
        </h2>
        <div role="group" aria-label="Period" className="flex rounded-lg bg-slate-100 p-1">
          {([7, 30] as const).map((n) => (
            <button
              key={n}
              type="button"
              aria-pressed={range === n}
              onClick={() => { setRange(n); setActive(null); }}
              className="min-h-9 rounded-md px-3 text-sm font-semibold text-slate-600 hover:text-slate-900 aria-pressed:bg-surface aria-pressed:text-slate-900 aria-pressed:shadow"
            >
              {n} days
            </button>
          ))}
        </div>
      </div>

      <div className="relative mt-6 h-48 pl-14">
        {[1, 0.5, 0].map((f) => (
          <div key={f} aria-hidden="true" className="absolute left-14 right-0 border-t border-slate-200" style={{ top: `${(1 - f) * 100}%` }}>
            <span className="absolute right-full -translate-y-1/2 pr-3 text-sm tabular-nums text-slate-500">{rupees(max * f)}</span>
          </div>
        ))}
        <div className="relative flex h-full" onMouseLeave={() => setActive(null)}>
          {days.map((d, i) => (
            <button
              key={d.day}
              type="button"
              aria-label={`${label(d.day)}: ${rupees(d.sales)}, ${d.orders} orders`}
              onMouseEnter={() => setActive(i)}
              onFocus={() => setActive(i)}
              onBlur={() => setActive(null)}
              onClick={() => setActive(i)}
              className="relative flex h-full flex-1 items-end px-px hover:bg-slate-50"
            >
              <span
                className={`mx-auto w-full origin-bottom animate-grow-up rounded-t transition-colors ${range === 7 ? 'max-w-14' : 'max-w-6'} ${active === null || active === i ? 'bg-emerald-600' : 'bg-emerald-600/40'}`}
                style={{ height: `${(Number(d.sales) / max) * 100}%`, animationDelay: `${i * 12}ms` }}
              />
              {(last - i) % (range === 7 ? 1 : 7) === 0 && (
                <span aria-hidden="true" className={`absolute top-full whitespace-nowrap pt-2 text-sm text-slate-500 ${i === last ? 'right-0' : 'left-1/2 -translate-x-1/2'} ${range === 30 && last - i === 7 ? 'max-sm:hidden' : ''}`}>
                  {i === last ? 'Today' : range === 7 ? label(d.day).split(' ')[0] : label(d.day)}
                </span>
              )}
            </button>
          ))}
        </div>
        {point && active !== null && (
          <div
            className={`pointer-events-none absolute top-0 z-10 whitespace-nowrap rounded-lg border border-slate-200 bg-surface px-3 py-2 text-sm shadow-xl ${active < days.length / 2 ? 'ml-1' : '-ml-1 -translate-x-full'}`}
            style={{ left: `calc(3.5rem + (100% - 3.5rem) * ${(active + (active < days.length / 2 ? 1 : 0)) / days.length})` }}
          >
            <p>{label(point.day)}</p>
            <p className="text-base font-bold tabular-nums">{rupees(point.sales)}</p>
            <p>{point.orders} {point.orders === 1 ? 'order' : 'orders'}</p>
          </div>
        )}
      </div>

      <details className="mt-12">
        <summary className="inline-block text-sm text-slate-500 underline underline-offset-4 hover:text-slate-900">Show as a table</summary>
        <div className="mt-2 max-h-64 overflow-y-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-slate-500">
              <tr><th className="py-2">Day</th><th className="text-right">Orders</th><th className="pr-3 text-right">Sales</th></tr>
            </thead>
            <tbody>
              {[...days].reverse().map((d) => (
                <tr key={d.day} className="border-t border-slate-200">
                  <td className="py-1.5">{label(d.day)}</td>
                  <td className="text-right tabular-nums">{d.orders}</td>
                  <td className="pr-3 text-right tabular-nums">{rupees(d.sales)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
