import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import webpush, { WebPushError } from 'web-push';
import { rupees } from '@/lib/format';

// New-order alerts. The database calls /api/new-orders when an order comes in, and
// this sends it to every phone or computer where alerts were turned on.

export interface AlertDevice {
  endpoint: string;
  p256dh: string;
  auth: string;
}

/** What public/sw.js shows. */
interface Alert {
  title: string;
  body: string;
  /** Page to open when it is tapped */
  url: string;
  /** A second alert with the same tag replaces the first */
  tag: string;
}

interface Keys {
  public_key: string;
  private_key: string;
}

/** The keys that sign alerts, made on first use. New keys would silence every device, so they never change. */
export async function getAlertKeys(db: SupabaseClient): Promise<Keys> {
  const read = async () => {
    const { data, error } = await db.from('alert_settings').select('public_key, private_key').eq('id', 1)
      // With a signal, Next.js does not answer the second read from memory.
      .abortSignal(new AbortController().signal).single();
    if (error) throw error;
    return data as Partial<Keys>;
  };
  let keys = await read();
  if (!keys.public_key) {
    const made = webpush.generateVAPIDKeys();
    const { error } = await db.from('alert_settings')
      .update({ public_key: made.publicKey, private_key: made.privateKey }).eq('id', 1).is('public_key', null);
    if (error) throw error;
    // Read again: another visit may have saved its keys first.
    keys = await read();
  }
  return keys as Keys;
}

/** Sends to each device and returns how many accepted it. Forgets devices that no longer exist. */
export async function sendAlert(db: SupabaseClient, devices: AlertDevice[], alert: Alert) {
  const keys = await getAlertKeys(db);
  const results = await Promise.all(devices.map(async ({ endpoint, p256dh, auth }) => {
    try {
      await webpush.sendNotification({ endpoint, keys: { p256dh, auth } }, JSON.stringify(alert), {
        vapidDetails: { subject: 'https://www.tibbedesi.com', publicKey: keys.public_key, privateKey: keys.private_key },
        // A phone that is off gets it when it is back, for up to a day.
        TTL: 86_400,
        urgency: 'high',
        timeout: 8000,
      });
      return true;
    } catch (e) {
      const status = e instanceof WebPushError ? e.statusCode : 0;
      if (status === 404 || status === 410) {
        const { error } = await db.from('alert_devices').delete().eq('endpoint', endpoint);
        if (error) console.error('Could not forget an alert device:', error);
      } else {
        console.error('Alert not sent:', status || e);
      }
      return false;
    }
  }));
  return results.filter(Boolean).length;
}

interface NewOrder {
  id: string;
  order_number: string;
  total: number;
  payment_method: string | null;
  city: string | null;
  items: { name: string; quantity: number }[];
}

// Shown on a locked screen, so no customer name, phone or address.
function orderAlert(order: NewOrder): Alert {
  const test = order.payment_method === 'ONLINE TEST';
  const pay = test ? 'Test payment, do not send' : order.payment_method === 'ONLINE' ? 'Paid online' : 'Cash on delivery';
  const items = order.items.map((i) => `${i.quantity} × ${i.name}`).join(', ');
  return {
    title: `${test ? 'Test order' : 'New order'}: ${rupees(order.total)}`,
    body: [items, [pay, order.city].filter(Boolean).join(' · ')].filter(Boolean).join('\n'),
    url: `/orders/${order.id}`,
    tag: order.order_number,
  };
}

/** Sends the alerts that are waiting. One that reaches no device is tried again within minutes. */
export async function sendOrderAlerts(db: SupabaseClient) {
  const claimed = await db.rpc('claim_order_alerts');
  if (claimed.error) throw claimed.error;
  const orders = claimed.data as NewOrder[];
  if (!orders.length) return 0;
  const { data: devices, error } = await db.from('alert_devices').select('endpoint, p256dh, auth');
  if (error) throw error;
  const sent = await Promise.all(orders.map(async (order) => {
    if (!(await sendAlert(db, devices as AlertDevice[], orderAlert(order)))) return false;
    const saved = await db.from('order_alerts').update({ sent_at: new Date().toISOString() }).eq('order_id', order.id);
    if (saved.error) throw saved.error;
    return true;
  }));
  return sent.filter(Boolean).length;
}
