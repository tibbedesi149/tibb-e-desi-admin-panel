import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import { asAdmin } from '@/lib/admin-db';
import { getAlertKeys } from '@/lib/alerts';
import { normalizePhone, today } from '@/lib/format';
import { labelDefaults, type LabelText } from '@/lib/label/fields';
import type { PickupAddress } from '@/lib/shadowfax';
import type {
  ContactMessage, Coupon, CustomerNote, CustomerSummary, DashboardStats, DbProduct, Order, OrderEvent, StoreSettings,
} from '@/lib/types';

// Reads used by the pages. Changes are in app/actions/data.ts.

export const PAGE_SIZE = 50;

/** Letters, numbers and a few safe signs: commas and brackets mean something in a filter. */
const searchTerm = (q: string) => q.replace(/[^\p{L}\p{M}\p{N}\s@.+-]/gu, ' ').trim().slice(0, 80);

const range = (page: number) => [(page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1] as const;

export const getDashboard = () =>
  asAdmin(async (db) => {
    const [stats, toPack, products] = await Promise.all([
      db.rpc('dashboard_stats'),
      // The ones that have waited longest come first.
      db.from('orders').select('*, order_items(*)').eq('order_status', 'processing').order('created_at').limit(5),
      db.from('products').select('name, image'),
    ]);
    if (stats.error) throw stats.error;
    if (toPack.error) throw toPack.error;
    if (products.error) throw products.error;
    return {
      stats: stats.data as DashboardStats,
      toPack: toPack.data as Order[],
      photos: Object.fromEntries(products.data.map((p) => [p.name, p.image])) as Record<string, string | null>,
    };
  });

/** The numbers beside Orders and Messages in the menu. */
export const getMenuCounts = () =>
  asAdmin(async (db) => {
    const [orders, messages] = await Promise.all([
      db.from('orders').select('id', { count: 'exact', head: true }).eq('order_status', 'processing'),
      db.from('contact_messages').select('id', { count: 'exact', head: true }).eq('status', 'unread'),
    ]);
    if (orders.error) throw orders.error;
    if (messages.error) throw messages.error;
    return { '/orders': orders.count ?? 0, '/inquiries': messages.count ?? 0 };
  });

/** The orders behind each tab. "cash" is delivered but not yet paid for. */
function countOrders(db: SupabaseClient, tab: string) {
  const query = db.from('orders').select('id', { count: 'exact', head: true });
  if (tab === 'cash') return query.eq('order_status', 'delivered').eq('payment_status', 'pending');
  return tab ? query.eq('order_status', tab) : query;
}

const ORDER_TABS = ['', 'processing', 'shipped', 'cash', 'delivered', 'awaiting_payment', 'cancelled'];

/** Unpaid online orders give up after two hours. Nothing else runs on a clock, so it happens here. */
async function releaseUnpaid(db: SupabaseClient) {
  const { error } = await db.rpc('release_unpaid_orders');
  if (error) console.error('Could not release unpaid orders:', error);
}

export const getOrders = (tab: string, q: string, page: number) =>
  asAdmin(async (db) => {
    await releaseUnpaid(db);
    let query = db.from('orders').select('*, order_items(*)', { count: 'exact' });
    if (tab === 'cash') query = query.eq('order_status', 'delivered').eq('payment_status', 'pending');
    else if (tab) query = query.eq('order_status', tab);
    const term = searchTerm(q);
    if (term) {
      const phone = normalizePhone(term);
      const filters = [`order_number.ilike.*${term}*`, `customer_name.ilike.*${term}*`, `city.ilike.*${term}*`];
      if (phone.length >= 4) filters.push(`customer_phone.ilike.*${phone}*`);
      query = query.or(filters.join(','));
    }
    // Work to do is listed longest-waiting first, everything else newest first.
    const oldestFirst = ['processing', 'shipped', 'cash'].includes(tab);
    const [list, ...counts] = await Promise.all([
      query.order('created_at', { ascending: oldestFirst }).range(...range(page)),
      ...ORDER_TABS.map((t) => countOrders(db, t)),
    ]);
    for (const r of [list, ...counts]) if (r.error) throw r.error;
    return {
      orders: list.data as Order[],
      total: list.count ?? 0,
      counts: Object.fromEntries(ORDER_TABS.map((t, i) => [t, counts[i].count ?? 0])),
    };
  });

export const getOrder = (id: string) =>
  asAdmin(async (db) => {
    const [order, events, products, pickup] = await Promise.all([
      db.from('orders').select('*, order_items(*)').eq('id', id).maybeSingle(),
      db.from('order_events').select('*').eq('order_id', id).order('id', { ascending: false }),
      db.from('products').select('id, image'),
      db.from('pickup_address').select('id').maybeSingle(),
    ]);
    if (order.error) throw order.error;
    if (events.error) throw events.error;
    if (products.error) throw products.error;
    if (pickup.error) throw pickup.error;
    return {
      hasPickup: Boolean(pickup.data),
      order: order.data as Order | null,
      events: events.data as OrderEvent[],
      photos: Object.fromEntries(products.data.map((p) => [p.id, p.image])) as Record<string, string | null>,
    };
  });

const CUSTOMER_TABS = ['', 'follow-up', 'repeat', 'leads'];

export const getCustomers = (tab: string, q: string, page: number) =>
  asAdmin(async (db) => {
    const select = (t: string, head: boolean) => {
      const query = db.from('customer_summary').select('*', { count: 'exact', head });
      if (t === 'follow-up') return query.lte('follow_up_on', today());
      if (t === 'repeat') return query.gte('order_count', 2);
      if (t === 'leads') return query.eq('order_count', 0);
      return query;
    };
    let query = select(tab, false);
    const term = searchTerm(q);
    if (term) {
      const phone = normalizePhone(term);
      const filters = [`name.ilike.*${term}*`, `email.ilike.*${term}*`, `city.ilike.*${term}*`];
      if (phone.length >= 4) filters.push(`phone.ilike.*${phone}*`);
      query = query.or(filters.join(','));
    }
    query = tab === 'follow-up'
      ? query.order('follow_up_on')
      : query.order('last_order_at', { ascending: false, nullsFirst: false });
    const [list, ...counts] = await Promise.all([
      query.order('id').range(...range(page)),
      ...CUSTOMER_TABS.map((t) => select(t, true)),
    ]);
    for (const r of [list, ...counts]) if (r.error) throw r.error;
    return {
      customers: list.data as CustomerSummary[],
      total: list.count ?? 0,
      counts: Object.fromEntries(CUSTOMER_TABS.map((t, i) => [t, counts[i].count ?? 0])),
    };
  });

export const getCustomer = (id: string) =>
  asAdmin(async (db) => {
    const { data, error } = await db.from('customer_summary').select('*').eq('id', id).maybeSingle();
    if (error) throw error;
    const customer = data as CustomerSummary | null;
    if (!customer) return null;
    const [orders, notes, messages] = await Promise.all([
      db.from('orders').select('*, order_items(*)').eq('customer_id', id).order('created_at', { ascending: false }).limit(100),
      db.from('customer_notes').select('*').eq('customer_id', id).order('created_at', { ascending: false }).limit(200),
      db.from('contact_messages').select('*').eq('phone', customer.phone).order('created_at', { ascending: false }).limit(50),
    ]);
    for (const r of [orders, notes, messages]) if (r.error) throw r.error;
    return {
      customer,
      orders: orders.data as Order[],
      notes: notes.data as CustomerNote[],
      messages: messages.data as ContactMessage[],
    };
  });

export const getCoupons = () =>
  asAdmin(async (db) => {
    const { data, error } = await db.from('coupons').select('*').order('created_at', { ascending: false });
    if (error) throw error;
    return data as Coupon[];
  });

export const getStoreSettings = () =>
  asAdmin(async (db) => {
    const { data, error } = await db.from('store_settings').select('*').eq('id', 1).single();
    if (error) throw error;
    return data as StoreSettings;
  });

export const getPickupAddress = () =>
  asAdmin(async (db) => {
    const { data, error } = await db.from('pickup_address').select('*').eq('id', 1).maybeSingle();
    if (error) throw error;
    return data as PickupAddress | null;
  });

export const getAlerts = () =>
  asAdmin(async (db) => {
    const [keys, devices] = await Promise.all([getAlertKeys(db), db.from('alert_devices').select('endpoint')]);
    if (devices.error) throw devices.error;
    return { publicKey: keys.public_key, endpoints: devices.data.map((d) => d.endpoint as string) };
  });

/** Every product with its label: the starting text, and what has been changed on it. */
export const getLabels = () =>
  asAdmin(async (db) => {
    const [products, labels, settings] = await Promise.all([
      db.from('products').select('*').order('is_active', { ascending: false }).order('created_at', { ascending: false }),
      db.from('product_labels').select('product_id, details'),
      db.from('store_settings').select('*').eq('id', 1).maybeSingle(),
    ]);
    for (const r of [products, labels, settings]) if (r.error) throw r.error;
    const saved = new Map((labels.data ?? []).map((l) => [l.product_id as string, l.details as Partial<LabelText>]));
    return (products.data as DbProduct[]).map((product) => ({
      product,
      defaults: labelDefaults(product, settings.data as StoreSettings | null),
      changes: saved.get(product.id) ?? {},
    }));
  });
