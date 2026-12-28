import type { Coupon, Order } from '@/lib/types';

export const rupees = (amount: number | string) => `₹${Number(amount).toLocaleString('en-IN')}`;

const zone = { timeZone: 'Asia/Kolkata' } as const;

export const formatDate = (value: string) =>
  new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', ...zone });

export const formatDateTime = (value: string) =>
  new Date(value).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', ...zone });

/** Today in India as YYYY-MM-DD, the form the database uses for dates. */
export const today = () => new Date().toLocaleDateString('en-CA', zone);

/** Ten digits for an Indian mobile number however it was typed. Same rule as normalize_phone() in schema.sql. */
export function normalizePhone(phone: string) {
  const d = phone.replace(/\D/g, '');
  if (d.length === 12 && d.startsWith('91')) return d.slice(2);
  if (d.length === 11 && d.startsWith('0')) return d.slice(1);
  return d;
}

export function whatsappLink(phone: string, text = '') {
  const digits = normalizePhone(phone);
  return `https://wa.me/${digits.length === 10 ? `91${digits}` : digits}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
}

export function downloadCsv(name: string, header: string[], rows: unknown[][]) {
  const cell = (value: unknown) => {
    let text = String(value ?? '');
    // Spreadsheets run cells that start like a formula, and customers type these values.
    if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
    return `"${text.replace(/"/g, '""')}"`;
  };
  const csv = '\uFEFF' + [header, ...rows].map((r) => r.map(cell).join(',')).join('\r\n');
  const file = `${name}-${today()}.csv`;
  if (window.TibbApp) return window.TibbApp.saveFile(file, csv);
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = file;
  link.click();
  URL.revokeObjectURL(url);
}

export const slugify = (value: string) =>
  value.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);

/** "today", "yesterday", "5 days ago", then the date. */
export function ago(value: string) {
  const day = (v: Date) => Date.parse(v.toLocaleDateString('en-CA', zone));
  const days = Math.round((day(new Date()) - day(new Date(value))) / 86_400_000);
  if (days <= 0) return 'today';
  if (days === 1) return 'yesterday';
  return days < 30 ? `${days} days ago` : formatDate(value);
}

export const itemList = (items: { quantity: number; product_name: string }[] | undefined) =>
  (items ?? []).map((i) => `${i.quantity} × ${i.product_name}`).join(', ');

/** Whether a coupon would be accepted at checkout, and if not, why. */
export function couponState(c: Coupon): 'on' | 'off' | 'expired' | 'used' {
  if (c.expires_on && c.expires_on < today()) return 'expired';
  if (c.max_uses && c.used_count >= c.max_uses) return 'used';
  return c.is_active ? 'on' : 'off';
}

export function paymentLabel(o: Order) {
  if (o.payment_method === 'ONLINE TEST') return 'Test payment';
  if (o.payment_status === 'refunded') return 'Refunded';
  if (o.payment_status !== 'paid') return 'Cash due';
  return o.razorpay_payment_id ? 'Paid online' : 'Received';
}
