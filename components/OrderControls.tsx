'use client';

import { Printer } from 'lucide-react';
import { updateOrderStatus, updatePaymentStatus, updateShipment } from '@/app/actions/data';
import { ActionError } from '@/components/ui/ActionError';
import { rupees } from '@/lib/format';
import type { Order } from '@/lib/types';
import { useAction } from '@/lib/use-action';

export function PrintButton() {
  return (
    <button type="button" onClick={() => (window.TibbApp ? window.TibbApp.print() : window.print())} className="btn">
      <Printer className="size-4" /> Print packing slip
    </button>
  );
}

function ShipmentFields({ order, dark }: { order: Order; dark?: boolean }) {
  const label = dark ? 'mb-1 block text-sm font-semibold text-slate-700' : 'label';
  return (
    <>
      <div>
        <label htmlFor="courier" className={label}>Courier</label>
        <input id="courier" name="courier" maxLength={80} defaultValue={order.courier ?? ''} className="field min-h-12" />
      </div>
      <div>
        <label htmlFor="tracking" className={label}>Tracking number</label>
        <input id="tracking" name="tracking" maxLength={80} defaultValue={order.tracking_number ?? ''} className="field min-h-12" />
      </div>
    </>
  );
}

const shipment = (form: HTMLFormElement) => {
  const f = new FormData(form);
  return [String(f.get('courier')).trim(), String(f.get('tracking')).trim()] as const;
};

/** What to do with this order now. Sits on the tinted panel. */
export function OrderNextStep({ order: o }: { order: Order }) {
  const { run, busy, error } = useAction();
  const panel = o.order_status === 'awaiting_payment' ? '' : 'mt-8 border-t border-slate-200 pt-6';
  let content;

  if (o.order_status === 'cancelled') {
    content = (
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold">This order is cancelled</h2>
          <p className="text-slate-500">Its items went back into stock.</p>
        </div>
        <button type="button" disabled={busy} onClick={() => run(() => updateOrderStatus(o.id, 'processing'))} className="btn-haldi">Reopen order</button>
      </div>
    );
  } else if (o.order_status === 'awaiting_payment') {
    content = (
      <div>
        <h2 className="text-xl font-bold">Do not send this yet. It is not paid.</h2>
        <p className="text-slate-500">
          The customer chose online payment and has not finished. It moves to “To pack” by itself when the money arrives,
          and is cancelled after two hours if it does not.
        </p>
      </div>
    );
  } else if (o.order_status === 'processing') {
    content = (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const [courier, tracking] = shipment(e.currentTarget);
          run(async () => {
            if (courier !== (o.courier ?? '') || tracking !== (o.tracking_number ?? '')) {
              const saved = await updateShipment(o.id, courier, tracking);
              if (!saved.ok) return saved;
            }
            return updateOrderStatus(o.id, 'shipped');
          });
        }}
      >
        <h2 className="text-xl font-bold">Next: pack it and send it</h2>
        <p className="text-slate-500">The customer sees the courier and tracking number. You can add them later.</p>
        <div className="mt-4 grid items-end gap-4 md:grid-cols-[1fr_1fr_auto]">
          <ShipmentFields order={o} dark />
          <button disabled={busy} className="btn-haldi">{busy ? 'Saving…' : 'Mark as shipped'}</button>
        </div>
      </form>
    );
  } else if (o.order_status === 'shipped') {
    content = (
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold">Next: wait for delivery</h2>
          <p className="text-slate-500">
            {[o.courier, o.tracking_number, o.courier_status].filter(Boolean).join(', ') || 'No courier or tracking number saved yet.'}
          </p>
        </div>
        <button type="button" disabled={busy} onClick={() => run(() => updateOrderStatus(o.id, 'delivered'))} className="btn-haldi">
          {busy ? 'Saving…' : 'Mark as delivered'}
        </button>
      </div>
    );
  } else if (o.payment_status === 'pending') {
    content = (
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold">Next: collect {rupees(o.total_amount)}</h2>
          <p className="text-slate-500">Press this when the courier has paid you.</p>
        </div>
        <button type="button" disabled={busy} onClick={() => run(() => updatePaymentStatus(o.id, 'paid'))} className="btn-haldi">
          {busy ? 'Saving…' : 'Cash received'}
        </button>
      </div>
    );
  } else {
    content = <h2 className="text-xl font-bold">{o.payment_status === 'refunded' ? 'Delivered, then refunded.' : 'All done. Delivered and paid.'}</h2>;
  }

  return (
    <div className={o.order_status === 'cancelled' ? '' : panel}>
      {content}
      <div className="mt-4 empty:hidden"><ActionError message={error} /></div>
    </div>
  );
}

/** Fixing mistakes, kept apart from the everyday button. */
export function OrderCorrections({ order: o }: { order: Order }) {
  const { run, busy, error } = useAction();
  if (o.order_status === 'cancelled') return null;
  const paid = o.payment_status === 'paid';

  return (
    <section aria-labelledby="fix" className="card space-y-4 p-5 md:p-6">
      <h2 id="fix" className="text-xl font-bold">Change something</h2>
      <ActionError message={error} />
      {!['processing', 'awaiting_payment'].includes(o.order_status) && !o.shadowfax_awb && (
        <form
          key={`${o.courier}|${o.tracking_number}`}
          onSubmit={(e) => {
            e.preventDefault();
            const values = shipment(e.currentTarget);
            run(() => updateShipment(o.id, ...values));
          }}
          className="space-y-3 border-b border-slate-200 pb-5"
        >
          <ShipmentFields order={o} />
          <button disabled={busy} className="btn w-full">Save shipment</button>
        </form>
      )}
      <div className="flex flex-wrap gap-2">
        {o.order_status === 'shipped' && (
          <button type="button" disabled={busy} onClick={() => run(() => updateOrderStatus(o.id, 'processing'))} className="btn">Not shipped yet</button>
        )}
        {o.order_status === 'delivered' && (
          <button type="button" disabled={busy} onClick={() => run(() => updateOrderStatus(o.id, 'shipped'))} className="btn">Not delivered yet</button>
        )}
        {/* Money from Razorpay is recorded by Razorpay, not by hand. */}
        {!o.razorpay_payment_id && o.order_status !== 'awaiting_payment' && (paid || o.order_status !== 'delivered') && (
          <button type="button" disabled={busy} onClick={() => run(() => updatePaymentStatus(o.id, paid ? 'pending' : 'paid'))} className="btn">
            {paid ? 'Cash not received' : 'Already paid'}
          </button>
        )}
        <button
          type="button"
          disabled={busy}
          onClick={() => confirm(
            o.razorpay_payment_id && paid
              ? `Cancel this order? Its items go back into stock. You must then refund ${rupees(o.total_amount)} in Razorpay.`
              : 'Cancel this order? Its items go back into stock.',
          ) && run(() => updateOrderStatus(o.id, 'cancelled'))}
          className="btn-danger"
        >
          Cancel order
        </button>
      </div>
    </section>
  );
}
