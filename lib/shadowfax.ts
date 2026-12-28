import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Order } from '@/lib/types';

// Shadowfax Forward Logistics: https://developer.shadowfax.in/docs/forward-logistics/overview

export const shadowfaxReady = () => Boolean(process.env.SHADOWFAX_TOKEN);
/** Without SHADOWFAX_LIVE=yes, bookings go to Shadowfax's practice system and nobody comes. */
export const shadowfaxLive = () => process.env.SHADOWFAX_LIVE === 'yes';

export interface PickupAddress {
  name: string;
  phone: string;
  address: string;
  city: string;
  postal_code: string;
}

async function shadowfax(path: string, body?: object): Promise<any> {
  const token = process.env.SHADOWFAX_TOKEN;
  if (!token) throw new Error('Add SHADOWFAX_TOKEN to the admin panel settings in Vercel first');
  const host = shadowfaxLive() ? 'https://dale.shadowfax.in' : 'https://dale.staging.shadowfax.in';
  let response: Response;
  try {
    response = await fetch(`${host}/api${path}`, {
      method: body ? 'POST' : 'GET',
      headers: { authorization: `Token ${token}`, ...(body && { 'content-type': 'application/json' }) },
      body: body && JSON.stringify(body),
      cache: 'no-store',
      signal: AbortSignal.timeout(20_000),
    });
  } catch (e) {
    console.error('Shadowfax did not answer:', e);
    throw new Error('Shadowfax did not answer. Press the button again within 5 minutes, and it will not book twice.');
  }
  const data = await response.json().catch(() => null);
  if (response.status === 401 || response.status === 403) {
    throw new Error('Shadowfax did not accept the token. Check SHADOWFAX_TOKEN, and that it is for the same system (practice or live).');
  }
  if (!response.ok || !data) throw new Error(`Shadowfax: ${reason(data?.errors ?? data?.message) || `error ${response.status}`}`);
  return data;
}

/** Shadowfax sends errors as text, a list, or an object by field name. */
function reason(errors: any): string {
  if (!errors) return '';
  if (typeof errors !== 'object') return String(errors);
  if (Array.isArray(errors)) return errors.map(reason).filter(Boolean).join('. ');
  return Object.entries(errors).map(([field, e]) => `${field.replaceAll('_', ' ')}: ${reason(e)}`).join('. ');
}

const oneLine = (value: string) => value.replace(/\s+/g, ' ').trim();

/** Books a pickup and returns the tracking (AWB) number. */
export async function book(order: Order, attempt: number, pickup: PickupAddress, grams: number): Promise<string> {
  const prepaid = order.payment_status === 'paid';
  const total = Number(order.total_amount);
  const seller = {
    name: pickup.name, contact: pickup.phone, address_line_1: oneLine(pickup.address),
    city: pickup.city.slice(0, 50), pincode: Number(pickup.postal_code),
  };
  const answer = await shadowfax('/v3/clients/orders/', {
    order_details: {
      client_order_id: attempt > 1 ? `${order.order_number}-${attempt}` : order.order_number,
      product_value: total,
      total_amount: total,
      payment_mode: prepaid ? 'prepaid' : 'cod',
      cod_amount: prepaid ? 0 : total,
      actual_weight: grams,
      order_service: 'Regular',
    },
    customer_details: {
      name: order.customer_name.slice(0, 100),
      contact: order.customer_phone,
      address_line_1: oneLine(order.shipping_address),
      city: order.city.slice(0, 50),
      pincode: Number(order.postal_code),
      ...(order.state && { state: order.state.slice(0, 40) }),
    },
    pickup_details: { pickup_type: 'seller', ...seller },
    return_details: { return_type: 'seller', ...seller },
    product_details: (order.order_items ?? []).map((i) => ({
      sku_name: `${i.quantity} x ${i.product_name}`,
      sku_id: i.product_id ?? i.product_name.slice(0, 100),
      price: Number(i.unit_price),
    })),
  });
  // A refusal also comes with status 200. If the last answer was lost, this one
  // says the order exists already and gives its number.
  const awb = answer.message === 'Success' ? answer.data?.awb_number : answer.AWB;
  if (typeof awb === 'string' && /^\w{4,40}$/.test(awb)) return awb;
  throw new Error(`Shadowfax did not take this parcel. ${reason(answer.errors)}`);
}

export async function cancelBooking(awb: string) {
  const answer = await shadowfax('/v3/clients/orders/cancel/', { request_id: awb, cancel_remarks: 'Cancelled by the seller' });
  if (Number(answer.responseCode) !== 200) throw new Error(`Shadowfax: ${answer.responseMsg || 'the booking was not cancelled'}`);
}

export async function labelUrl(awb: string): Promise<string> {
  const answer = await shadowfax('/client/generate_label/', { awb_number: awb, file_type: 'pdf' });
  const url = String(answer.data?.label_url ?? '');
  if (!url.startsWith('https://')) throw new Error(`Shadowfax has no label for this parcel. ${reason(answer.errors)}`);
  return url;
}

export async function track(awb: string): Promise<{ code: string; label: string }> {
  const answer = await shadowfax(`/v4/clients/orders/${encodeURIComponent(awb)}/track/`);
  const details = answer.order_details;
  if (!details?.status) throw new Error(`Shadowfax has no news of this parcel. ${reason(answer.errors)}`);
  return { code: String(details.status), label: String(details.status_display || details.status) };
}

const ON_THE_WAY = ['picked', 'recd_at_fwd_hub', 'assigned_for_delivery', 'ofd', 'cid', 'nc', 'na', 'on_hold', 'reopen_ndr'];

/** Saves where a parcel is, and moves the order along. The same news twice changes nothing. */
export async function saveCourierNews(db: SupabaseClient, awb: string, code: string, label: string) {
  const { data: order, error } = await db.from('orders')
    .select('id, order_status, courier_status').eq('shadowfax_awb', awb).maybeSingle();
  if (error) throw error;
  if (!order) return;
  // News can come late or in the wrong order: a delivered parcel is not on the way again.
  if (order.order_status === 'delivered' && ON_THE_WAY.includes(code)) return;
  const status = label.trim().slice(0, 120);

  const next = code === 'delivered' ? 'delivered' : ON_THE_WAY.includes(code) ? 'shipped' : null;
  const from = next === 'delivered' ? ['processing', 'shipped'] : ['processing'];
  if (next && from.includes(order.order_status)) {
    const moved = await db.rpc('set_order_status', { p_order_id: order.id, p_status: next });
    if (moved.error) throw moved.error;
  }
  if (status && status !== order.courier_status) {
    const saved = await db.from('orders').update({ courier_status: status }).eq('id', order.id);
    if (saved.error) throw saved.error;
    const logged = await db.from('order_events').insert({ order_id: order.id, event: `Shadowfax: ${status}` });
    if (logged.error) throw logged.error;
  }
}
