'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ExternalLink, FileText, RefreshCw, Truck } from 'lucide-react';
import { bookShadowfax, cancelShadowfax, getShadowfaxLabel, refreshShadowfax } from '@/app/actions/courier';
import { ActionError } from '@/components/ui/ActionError';
import { rupees } from '@/lib/format';
import type { Order } from '@/lib/types';
import { useAction } from '@/lib/use-action';

/** Booking a pickup, then following the parcel. Shown only when Shadowfax is set up. */
export function Shadowfax({ order: o, live, hasPickup }: { order: Order; live: boolean; hasPickup: boolean }) {
  const { run, busy, error } = useAction();
  const [label, setLabel] = useState('');
  const booked = Boolean(o.shadowfax_awb);
  if (!booked && o.order_status !== 'processing') return null;

  return (
    <section aria-labelledby="shadowfax" className="card space-y-4 p-5 md:p-6">
      <div>
        <h2 id="shadowfax" className="flex items-center gap-2 text-xl font-bold"><Truck className="size-5" /> Shadowfax courier</h2>
        {!live && <p className="mt-1 text-amber-800">Practice mode. Nobody will come to collect the parcel.</p>}
      </div>
      {booked ? (
        <>
          <dl className="space-y-2">
            <div><dt className="text-sm text-slate-500">Tracking number</dt><dd className="break-all font-bold">{o.shadowfax_awb}</dd></div>
            <div><dt className="text-sm text-slate-500">Latest news</dt><dd>{o.courier_status}</dd></div>
          </dl>
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={busy} onClick={() => run(() => refreshShadowfax(o.id))} className="btn">
              <RefreshCw className="size-4" /> Get latest news
            </button>
            {o.order_status === 'processing' && (
              <>
                {label ? (
                  <a href={label} target="_blank" rel="noopener noreferrer" className="btn-primary"><ExternalLink className="size-4" /> Open the label</a>
                ) : (
                  <button type="button" disabled={busy} onClick={() => run(() => getShadowfaxLabel(o.id), setLabel)} className="btn-primary">
                    <FileText className="size-4" /> Get parcel label
                  </button>
                )}
                <button
                  type="button" disabled={busy} className="btn-danger"
                  onClick={() => confirm('Cancel this Shadowfax pickup? The order itself stays.') && run(() => cancelShadowfax(o.id), () => setLabel(''))}
                >
                  Cancel pickup
                </button>
              </>
            )}
          </div>
          {o.order_status === 'processing' && (
            <p className="text-sm text-slate-500">The order moves to “On the way” by itself when the courier collects it.</p>
          )}
        </>
      ) : !hasPickup ? (
        <p>First save the address where the courier collects parcels, in <Link href="/settings#pickup" className="link">Settings</Link>.</p>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const grams = Number(new FormData(e.currentTarget).get('grams'));
            run(() => bookShadowfax(o.id, grams));
          }}
          className="space-y-3"
        >
          <div>
            <label htmlFor="grams" className="label">Packed weight, in grams</label>
            <input id="grams" name="grams" type="number" inputMode="numeric" min={10} max={50000} step={1} required className="field min-h-12" />
          </div>
          <p>
            {o.payment_status === 'paid'
              ? 'Already paid. The courier collects no money.'
              : <>The courier will collect <strong>{rupees(o.total_amount)}</strong> in cash.</>}
          </p>
          <button disabled={busy} className="btn-primary w-full">{busy ? 'Booking…' : 'Book a pickup'}</button>
        </form>
      )}
      <ActionError message={error} />
    </section>
  );
}
