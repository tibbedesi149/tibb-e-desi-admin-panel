'use server';

import type { SupabaseClient } from '@supabase/supabase-js';
import { asAdmin } from '@/lib/admin-db';
import { normalizePhone } from '@/lib/format';
import { book, cancelBooking, labelUrl, saveCourierNews, shadowfaxLive, track, type PickupAddress } from '@/lib/shadowfax';
import type { Order } from '@/lib/types';

// Every action goes through asAdmin(), which checks the session first.

async function find(db: SupabaseClient, id: string) {
  const { data, error } = await db.from('orders').select('*, order_items(*)').eq('id', id).single();
  if (error) throw error;
  return data as Order;
}

async function findBooked(db: SupabaseClient, id: string) {
  const order = await find(db, id);
  if (!order.shadowfax_awb) throw new Error('This order is not booked with Shadowfax');
  return { ...order, awb: order.shadowfax_awb };
}

async function log(db: SupabaseClient, orderId: string, event: string) {
  const { error } = await db.from('order_events').insert({ order_id: orderId, event });
  if (error) throw error;
}

export async function bookShadowfax(id: string, grams: number) {
  return asAdmin(async (db) => {
    if (!Number.isInteger(grams) || grams < 10 || grams > 50_000) throw new Error('Enter the packed weight in grams, from 10 to 50,000');
    const [order, pickup] = await Promise.all([
      find(db, id),
      db.from('pickup_address').select('*').eq('id', 1).maybeSingle(),
    ]);
    if (pickup.error) throw pickup.error;
    if (!pickup.data) throw new Error('First save your pickup address in Settings');
    if (order.shadowfax_awb) throw new Error('This order is already booked');
    if (order.order_status !== 'processing') throw new Error('Only an order that is waiting to be packed can be booked');
    if (order.payment_method === 'ONLINE TEST') throw new Error('This was a test payment, so there is nothing to send');
    if (order.payment_status === 'refunded') throw new Error('This order was refunded');
    if (!/^[1-9]\d{5}$/.test(order.postal_code ?? '')) throw new Error('This order has no valid PIN code');
    if (!order.order_items?.length) throw new Error('This older order was saved without its items');
    if (Number(order.total_amount) >= 50_000) throw new Error('Parcels of ₹50,000 or more need an e-way bill. Book this one in Shadowfax 360.');

    const awb = await book(order, order.shadowfax_attempt, pickup.data as PickupAddress, grams);
    const { error } = await db.from('orders').update({
      shadowfax_awb: awb, tracking_number: awb, courier: 'Shadowfax', courier_status: 'Pickup booked',
    }).eq('id', id);
    if (error) throw new Error(`Booked with Shadowfax as ${awb}, but it could not be saved here. Write this number down.`);
    await log(db, id, `Booked with Shadowfax${shadowfaxLive() ? '' : ' practice system'}: ${awb}, ${grams} g`);
  });
}

export async function refreshShadowfax(id: string) {
  return asAdmin(async (db) => {
    const { awb } = await findBooked(db, id);
    const news = await track(awb);
    await saveCourierNews(db, awb, news.code, news.label);
  });
}

export async function getShadowfaxLabel(id: string) {
  return asAdmin(async (db) => labelUrl((await findBooked(db, id)).awb));
}

export async function cancelShadowfax(id: string) {
  return asAdmin(async (db) => {
    const order = await findBooked(db, id);
    if (order.order_status !== 'processing') throw new Error('The courier already has this parcel. Ask Shadowfax to bring it back.');
    await cancelBooking(order.awb);
    const { error } = await db.from('orders').update({
      shadowfax_awb: null, tracking_number: null, courier: null, courier_status: null,
      shadowfax_attempt: order.shadowfax_attempt + 1,
    }).eq('id', id);
    if (error) throw error;
    await log(db, id, `Shadowfax booking cancelled: ${order.awb}`);
  });
}

export async function savePickupAddress(input: PickupAddress) {
  return asAdmin(async (db) => {
    const clean = (value: unknown, max: number) => String(value ?? '').trim().slice(0, max);
    const values = {
      id: 1, name: clean(input?.name, 100), phone: normalizePhone(clean(input?.phone, 20)), address: clean(input?.address, 500),
      city: clean(input?.city, 50), postal_code: clean(input?.postal_code, 6), updated_at: new Date().toISOString(),
    };
    if (!values.name || !values.address || !values.city) throw new Error('Fill in the name, address and city');
    if (!/^[6-9]\d{9}$/.test(values.phone)) throw new Error('Enter a valid 10-digit mobile number');
    if (!/^[1-9]\d{5}$/.test(values.postal_code)) throw new Error('Enter a valid 6-digit PIN code');
    const { error } = await db.from('pickup_address').upsert(values, { onConflict: 'id' });
    if (error) throw error;
  });
}
