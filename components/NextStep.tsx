'use client';

import { updateOrderStatus, updatePaymentStatus } from '@/app/actions/data';
import { ActionError } from '@/components/ui/ActionError';
import type { Order } from '@/lib/types';
import { useAction } from '@/lib/use-action';

/** The one button an order in a list needs now. */
export function NextStep({ order: o }: { order: Order }) {
  const { run, busy, error } = useAction();

  const step =
    o.order_status === 'processing'
      ? { label: 'Mark shipped', ask: 'shipped? The customer will see this when they track it.', act: () => updateOrderStatus(o.id, 'shipped') }
      : o.order_status === 'shipped'
        ? { label: 'Mark delivered', ask: 'delivered?', act: () => updateOrderStatus(o.id, 'delivered') }
        : o.order_status === 'delivered' && o.payment_status === 'pending'
          ? { label: 'Cash received', ask: 'paid?', act: () => updatePaymentStatus(o.id, 'paid') }
          : null;
  if (!step) return null;

  return (
    <div>
      <button
        type="button"
        disabled={busy}
        onClick={() => confirm(`Mark ${o.order_number} as ${step.ask}`) && run(step.act)}
        className="btn w-full whitespace-nowrap"
      >
        {busy ? 'Saving…' : step.label}<span className="sr-only"> {o.order_number}</span>
      </button>
      <ActionError message={error} />
    </div>
  );
}
