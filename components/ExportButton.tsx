'use client';

import { useState } from 'react';
import { Download } from 'lucide-react';
import { exportCustomers, exportOrders } from '@/app/actions/data';
import { downloadCsv, formatDate } from '@/lib/format';
import { unwrap } from '@/lib/result';

async function orders() {
  const rows = unwrap(await exportOrders());
  downloadCsv(
    'orders',
    ['Order', 'Date', 'Customer', 'Phone', 'Email', 'Address', 'City', 'State', 'PIN', 'Subtotal', 'Discount', 'Coupon', 'Delivery', 'Total', 'Payment', 'Paid by', 'Razorpay payment', 'Status', 'Courier', 'Tracking'],
    rows.map((o) => [
      o.order_number, formatDate(o.created_at), o.customer_name, o.customer_phone, o.customer_email,
      o.shipping_address, o.city, o.state, o.postal_code, o.subtotal, o.discount_amount, o.coupon_code,
      o.shipping_fee, o.total_amount, o.payment_status, o.payment_method, o.razorpay_payment_id, o.order_status, o.courier, o.tracking_number,
    ]),
  );
}

async function customers() {
  const rows = unwrap(await exportCustomers());
  downloadCsv(
    'customers',
    ['Name', 'Phone', 'Email', 'Address', 'City', 'State', 'PIN', 'Tags', 'Orders', 'Total spent', 'Last order', 'Follow up'],
    rows.map((c) => [
      c.name, c.phone, c.email, c.address, c.city, c.state, c.postal_code, c.tags.join('; '),
      c.order_count, c.total_spent, c.last_order_at && formatDate(c.last_order_at), c.follow_up_on,
    ]),
  );
}

export function ExportButton({ kind }: { kind: 'orders' | 'customers' }) {
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      disabled={busy}
      className="btn"
      onClick={async () => {
        setBusy(true);
        try {
          await (kind === 'orders' ? orders() : customers());
        } catch (e) {
          alert(`The file could not be made: ${(e as Error).message}`);
        } finally {
          setBusy(false);
        }
      }}
    >
      <Download className="size-4" /> {busy ? 'Preparing…' : 'Export CSV'}
    </button>
  );
}
