'use client';

import { useState } from 'react';
import { Plus } from 'lucide-react';
import { createCoupon, setCouponActive } from '@/app/actions/data';
import { ActionError } from '@/components/ui/ActionError';
import { Dialog } from '@/components/ui/Dialog';
import { Switch } from '@/components/ui/Switch';
import { couponState, formatDate, rupees } from '@/lib/format';
import type { Coupon } from '@/lib/types';
import { useAction } from '@/lib/use-action';

const STATE = {
  on: { label: 'Working', className: 'bg-emerald-100 text-emerald-800' },
  off: { label: 'Switched off', className: 'bg-slate-200 text-slate-700' },
  expired: { label: 'Expired', className: 'bg-red-50 text-red-800' },
  used: { label: 'Fully used', className: 'bg-amber-100 text-amber-900' },
};

/** Drawn like a paper ticket, with the discount on the stub. */
export function CouponCard({ coupon: c }: { coupon: Coupon }) {
  const { run, busy, error } = useAction();
  const [copied, setCopied] = useState(false);
  const state = couponState(c);
  const rules = [
    c.first_order_only && 'First order only',
    Number(c.min_order) > 0 && `Orders of ${rupees(c.min_order)} or more`,
    c.expires_on && (state === 'expired' ? `Ended ${formatDate(c.expires_on)}` : `Until ${formatDate(c.expires_on)}`),
  ].filter(Boolean) as string[];

  return (
    <li className="card ticket flex overflow-hidden [--stub:8rem] sm:[--stub:10rem]">
      <div className={`grid w-(--stub) shrink-0 place-content-center px-3 border-r border-dashed border-slate-300 py-6 text-center ${state === 'on' ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-500'}`}>
        <span className={`font-bold tracking-tight text-5xl leading-none `}>{c.percent_off}%</span>
        <span className="mt-1">off</span>
      </div>
      <div className="flex min-w-0 flex-1 flex-col p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="break-all text-2xl font-bold tracking-wide">{c.code}</h2>
          <span className={`rounded px-2 py-0.5 text-sm font-semibold ${STATE[state].className}`}>{STATE[state].label}</span>
        </div>
        <p className="mt-1 text-slate-600">{rules.join('. ') || 'Anyone can use it, on any order'}</p>
        <div className="mt-3">
          <p className="tabular-nums">
            {c.max_uses
              ? <><strong>{c.used_count}</strong> of {c.max_uses} used</>
              : c.used_count === 0 ? 'Not used yet' : <>Used <strong>{c.used_count}</strong> {c.used_count === 1 ? 'time' : 'times'}</>}
          </p>
          {c.max_uses && (
            <div aria-hidden="true" className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-200">
              <div className="h-full rounded-full bg-emerald-600" style={{ width: `${Math.min(100, (c.used_count / c.max_uses) * 100)}%` }} />
            </div>
          )}
        </div>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-x-4 pt-4">
          {(state === 'on' || state === 'off') && (
            <Switch on={c.is_active} busy={busy} label="Switched on" about={c.code} onClick={() => run(() => setCouponActive(c.code, !c.is_active))} />
          )}
          <button
            type="button" className="link min-h-10"
            onClick={async () => {
              // Browsers only offer the clipboard on https.
              if (!navigator.clipboard) {
                prompt('Copy this code', c.code);
                return;
              }
              await navigator.clipboard.writeText(c.code);
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            }}
          >
            <span aria-live="polite">{copied ? 'Copied' : 'Copy code'}</span>
          </button>
        </div>
        <ActionError message={error} />
      </div>
    </li>
  );
}

export function AddCoupon() {
  const [open, setOpen] = useState(false);
  const { run, busy, error, setError } = useAction();

  return (
    <>
      <button type="button" onClick={() => { setError(''); setOpen(true); }} className="btn-primary">
        <Plus className="size-4" /> New coupon
      </button>
      {open && (
        <Dialog title="New coupon" onClose={() => setOpen(false)}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
              run(
                () => createCoupon({
                  code: f.code, percent_off: Number(f.percent_off), min_order: Number(f.min_order || 0),
                  max_uses: f.max_uses ? Number(f.max_uses) : null, expires_on: f.expires_on || null,
                  first_order_only: f.first_order_only === 'on',
                }),
                () => setOpen(false),
              );
            }}
            className="space-y-5"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="code" className="label">Code</label>
                <input id="code" name="code" required pattern="[A-Za-z0-9]{3,20}" title="3 to 20 letters and numbers" className="field uppercase" />
              </div>
              <div>
                <label htmlFor="percent_off" className="label">Discount, percent</label>
                <input id="percent_off" name="percent_off" type="number" min={1} max={90} required className="field" />
              </div>
              <div>
                <label htmlFor="min_order" className="label">Smallest order, ₹ (optional)</label>
                <input id="min_order" name="min_order" type="number" min={0} className="field" />
              </div>
              <div>
                <label htmlFor="max_uses" className="label">Number of uses (optional)</label>
                <input id="max_uses" name="max_uses" type="number" min={1} className="field" />
              </div>
              <div>
                <label htmlFor="expires_on" className="label">Last day (optional)</label>
                <input id="expires_on" name="expires_on" type="date" className="field" />
              </div>
              <label className="flex items-center gap-2 self-end pb-2">
                <input type="checkbox" name="first_order_only" className="size-5 accent-emerald-600" /> First order only
              </label>
            </div>
            <ActionError message={error} />
            <button disabled={busy} className="btn-primary">{busy ? 'Saving…' : 'Create coupon'}</button>
          </form>
        </Dialog>
      )}
    </>
  );
}
