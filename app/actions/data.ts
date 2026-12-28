'use server';

import type { SupabaseClient } from '@supabase/supabase-js';
import { asAdmin } from '@/lib/admin-db';
import { normalizePhone, slugify } from '@/lib/format';
import { LABEL_FIELDS, LOOKS, SHAPES, type LabelText } from '@/lib/label/fields';
import type {
  ContactMessage,
  Coupon,
  CustomerSummary,
  DbProduct,
  JournalPost,
  NewsletterSubscriber,
  Order,
  StoreSettings,
} from '@/lib/types';

// Every action below can be called directly over HTTP, so each one must go
// through asAdmin(), which checks the session before touching the database.

function pick(input: object, keys: readonly string[]) {
  return Object.fromEntries(Object.entries(input).filter(([key]) => keys.includes(key)));
}

function assertOneOf(value: string, allowed: readonly string[]) {
  if (!allowed.includes(value)) throw new Error('Invalid status');
}

// Supabase returns at most 1000 rows at a time, so ask until there are no more.
async function listAll(db: SupabaseClient, table: string) {
  const rows: unknown[] = [];
  for (;;) {
    const { data, error } = await db
      .from(table)
      .select('*')
      .order('created_at', { ascending: false })
      .order('id')
      .range(rows.length, rows.length + 999);
    if (error) throw error;
    rows.push(...data);
    if (data.length < 1000) return rows;
  }
}

/** Trimmed text, or null when empty. */
const text = (value: unknown, max: number) => String(value ?? '').trim().slice(0, max) || null;

function amount(value: unknown, name: string) {
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0 || n > 9_999_999) throw new Error(`${name} must be between 0 and 99,99,999`);
  return n;
}

async function deleteRow(db: SupabaseClient, table: string, id: string) {
  const { error } = await db.from(table).delete().eq('id', id);
  if (error) throw error;
}

async function updateRow(db: SupabaseClient, table: string, id: string, values: object) {
  const { error } = await db.from(table).update(values).eq('id', id);
  if (error) throw error;
}

// Products

const PRODUCT_FIELDS = [
  'id', 'name', 'urdu_name', 'tagline', 'description', 'price', 'original_price',
  'stock_quantity', 'image', 'card_bg', 'accent_color', 'benefits', 'ingredients',
  'how_to_use', 'care', 'is_active', 'category', 'variants', 'unlimited_stock',
] as const;

export async function listProducts() {
  return asAdmin(async (db) => (await listAll(db, 'products')) as DbProduct[]);
}

const NO_PRICE = 'Enter a price before showing this product on the website';

function productValues(input: Partial<DbProduct>) {
  const values = pick(input, PRODUCT_FIELDS) as Partial<DbProduct>;
  if ('id' in values && !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(values.id ?? '')) {
    throw new Error('The web address name can only have small letters, numbers and dashes');
  }
  if ('name' in values && !values.name?.trim()) throw new Error('Enter a product name');
  if ('price' in values) amount(values.price, 'Price');
  if ('original_price' in values) amount(values.original_price, 'Original price');
  if ('stock_quantity' in values && !Number.isInteger(amount(values.stock_quantity, 'Stock'))) {
    throw new Error('Stock must be a whole number');
  }
  if ('variants' in values) {
    values.variants = (values.variants ?? []).slice(0, 10).map((v) => {
      const name = text(v?.name, 60);
      const id = slugify(name ?? '');
      if (!name || !id) throw new Error('Name each choice in English letters or numbers, such as "4 bottles"');
      const price = amount(v.price, `Price of ${name}`);
      if (!price) throw new Error(`Enter a price for ${name}`);
      const units = amount(v.units, `Stock used by ${name}`);
      if (!Number.isInteger(units) || units < 1) throw new Error(`Stock used by ${name} must be 1 or more`);
      return { id, name, price, original_price: amount(v.original_price || price, `MRP of ${name}`), units };
    });
    if (new Set(values.variants.map((v) => v.id)).size < values.variants.length) {
      throw new Error('Two choices have the same name');
    }
    // Lists and cards show the product's own price, so it follows the first choice.
    const [first] = values.variants;
    if (first) Object.assign(values, { price: first.price, original_price: first.original_price });
  }
  if (values.is_active && 'price' in values && !Number(values.price)) throw new Error(NO_PRICE);
  return values;
}

export async function createProduct(product: Partial<DbProduct>) {
  return asAdmin(async (db) => {
    const { error } = await db.from('products').insert([productValues(product)]);
    if (error) throw error;
  });
}

export async function updateProduct(id: string, changes: Partial<DbProduct>) {
  return asAdmin(async (db) => {
    const values = productValues(changes);
    // The "On website" switch sends no price, so look up the saved one.
    if (values.is_active && !('price' in values)) {
      const { data, error } = await db.from('products').select('price').eq('id', id).single();
      if (error) throw error;
      if (!Number(data.price)) throw new Error(NO_PRICE);
    }
    await updateRow(db, 'products', id, values);
  });
}

export async function deleteProduct(id: string) {
  return asAdmin((db) => deleteRow(db, 'products', id));
}

// Labels

/** Saves only what differs from the label's own starting text. An empty box is saved as empty. */
export async function saveLabel(productId: string, input: Partial<LabelText>) {
  return asAdmin(async (db) => {
    const details: Partial<LabelText> = {};
    for (const [key, max] of Object.entries(LABEL_FIELDS) as [keyof LabelText, number][]) {
      if (typeof input?.[key] === 'string') details[key] = input[key].trim().slice(0, max);
    }
    if (details.shape !== undefined && !Object.hasOwn(SHAPES, details.shape)) throw new Error('Choose a shape');
    if (details.look !== undefined && !Object.hasOwn(LOOKS, details.look)) throw new Error('Choose a colour');
    for (const key of ['height_cm', 'around_cm'] as const) {
      const cm = Number(details[key]);
      if (details[key] !== undefined && !(cm >= 2 && cm <= 60)) throw new Error('Label sizes must be between 2 and 60 cm');
    }
    const { error } = await db.from('product_labels')
      .upsert({ product_id: productId, details, updated_at: new Date().toISOString() }, { onConflict: 'product_id' });
    if (error) throw error;
  });
}

// Orders

export async function exportOrders() {
  return asAdmin(async (db) => (await listAll(db, 'orders')) as Order[]);
}

async function logEvent(db: SupabaseClient, orderId: string, event: string) {
  const { error } = await db.from('order_events').insert({ order_id: orderId, event });
  if (error) throw error;
}

export async function updateOrderStatus(id: string, status: string) {
  return asAdmin(async (db) => {
    assertOneOf(status, ['processing', 'shipped', 'delivered', 'cancelled']);
    if (status === 'cancelled') {
      const { data, error } = await db.from('orders').select('order_status, shadowfax_awb').eq('id', id).single();
      if (error) throw error;
      // Otherwise the courier would still come for it.
      if (data.shadowfax_awb && data.order_status === 'processing') throw new Error('Cancel the Shadowfax pickup first');
    }
    // The database function also returns stock when an order is cancelled.
    const { error } = await db.rpc('set_order_status', { p_order_id: id, p_status: status });
    if (error) throw error;
  });
}

export async function updatePaymentStatus(id: string, status: string) {
  return asAdmin(async (db) => {
    assertOneOf(status, ['pending', 'paid']);
    await updateRow(db, 'orders', id, { payment_status: status });
    await logEvent(db, id, status === 'paid' ? 'Cash marked as received' : 'Payment marked as not received');
  });
}

export async function updateShipment(id: string, courier: string, trackingNumber: string) {
  return asAdmin(async (db) => {
    const values = { courier: text(courier, 80), tracking_number: text(trackingNumber, 80) };
    await updateRow(db, 'orders', id, values);
    await logEvent(db, id, `Shipment details saved: ${[values.courier, values.tracking_number].filter(Boolean).join(', ') || 'none'}`);
  });
}

// Customers

function customerValues(input: Partial<CustomerSummary>) {
  const phone = normalizePhone(String(input.phone ?? ''));
  if (!/^[6-9]\d{9}$/.test(phone)) throw new Error('Enter a valid 10-digit mobile number');
  const name = text(input.name, 120);
  if (!name) throw new Error('Enter a name');
  const followUp = text(input.follow_up_on, 10);
  if (followUp && !/^\d{4}-\d{2}-\d{2}$/.test(followUp)) throw new Error('Enter a valid follow-up date');
  return {
    phone,
    name,
    email: text(input.email, 200),
    address: text(input.address, 500),
    city: text(input.city, 100),
    state: text(input.state, 100),
    postal_code: text(input.postal_code, 6),
    follow_up_on: followUp,
    tags: [...new Set((input.tags ?? []).map((t) => text(t, 30)).filter((t) => t !== null))].slice(0, 20),
  };
}

async function findCustomerId(db: SupabaseClient, phone: string) {
  const { data, error } = await db.from('customers').select('id').eq('phone', phone).maybeSingle();
  if (error) throw error;
  return data?.id as string | undefined;
}

export async function createCustomer(input: Partial<CustomerSummary>) {
  return asAdmin(async (db) => {
    const values = customerValues(input);
    if (await findCustomerId(db, values.phone)) throw new Error('A customer with this number already exists');
    const { data, error } = await db.from('customers').insert(values).select('id').single();
    if (error) throw error;
    return data.id as string;
  });
}

export async function updateCustomer(id: string, input: Partial<CustomerSummary>) {
  return asAdmin(async (db) => {
    const values = customerValues(input);
    const owner = await findCustomerId(db, values.phone);
    if (owner && owner !== id) throw new Error('Another customer already has this number');
    await updateRow(db, 'customers', id, values);
  });
}

export async function deleteCustomer(id: string) {
  return asAdmin((db) => deleteRow(db, 'customers', id));
}

export async function addCustomerNote(customerId: string, body: string) {
  return asAdmin(async (db) => {
    const note = text(body, 3000);
    if (!note) throw new Error('Write a note first');
    const { error } = await db.from('customer_notes').insert({ customer_id: customerId, body: note });
    if (error) throw error;
  });
}

export async function deleteCustomerNote(id: string) {
  return asAdmin((db) => deleteRow(db, 'customer_notes', id));
}

export async function exportCustomers() {
  return asAdmin(async (db) => (await listAll(db, 'customer_summary')) as CustomerSummary[]);
}

/** Opens the customer who sent a website message, adding them if they are new. */
export async function customerFromMessage(messageId: string) {
  return asAdmin(async (db) => {
    const { data: message, error } = await db.from('contact_messages').select('*').eq('id', messageId).single();
    if (error) throw error;
    const values = customerValues({ name: message.name, phone: message.phone, email: message.email });
    const existing = await findCustomerId(db, values.phone);
    if (existing) return existing;
    const created = await db.from('customers').insert(values).select('id').single();
    if (created.error) throw created.error;
    return created.data.id as string;
  });
}

// Coupons

export async function createCoupon(input: Partial<Coupon>) {
  return asAdmin(async (db) => {
    const code = String(input.code ?? '').trim().toUpperCase();
    if (!/^[A-Z0-9]{3,20}$/.test(code)) throw new Error('Use 3 to 20 letters and numbers for the code');
    const percent = Number(input.percent_off);
    if (!Number.isInteger(percent) || percent < 1 || percent > 90) throw new Error('Discount must be 1 to 90 percent');
    const maxUses = input.max_uses ? Number(input.max_uses) : null;
    if (maxUses !== null && (!Number.isInteger(maxUses) || maxUses < 1)) throw new Error('Enter a valid number of uses');
    const { error } = await db.from('coupons').insert({
      code,
      percent_off: percent,
      min_order: amount(input.min_order || 0, 'Smallest order'),
      first_order_only: Boolean(input.first_order_only),
      max_uses: maxUses,
      expires_on: text(input.expires_on, 10),
    });
    if (error) throw error;
  });
}

export async function setCouponActive(code: string, isActive: boolean) {
  return asAdmin(async (db) => {
    const { error } = await db.from('coupons').update({ is_active: isActive }).eq('code', code);
    if (error) throw error;
  });
}

// Journal

const POST_FIELDS = [
  'slug', 'title', 'tag', 'excerpt', 'content', 'image', 'bg_color', 'published_date',
  'is_published',
] as const;

export async function listPosts() {
  return asAdmin(async (db) => (await listAll(db, 'journal_posts')) as JournalPost[]);
}

function postValues(input: Partial<JournalPost>) {
  const values = pick(input, POST_FIELDS) as Partial<JournalPost>;
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(values.slug ?? '')) {
    throw new Error('The web address name can only have small letters, numbers and dashes');
  }
  if (!values.title?.trim()) throw new Error('Enter a title');
  return values;
}

export async function createPost(post: Partial<JournalPost>) {
  return asAdmin(async (db) => {
    const { error } = await db.from('journal_posts').insert([postValues(post)]);
    if (error) throw error;
  });
}

export async function updatePost(id: string, post: Partial<JournalPost>) {
  return asAdmin(async (db) => updateRow(db, 'journal_posts', id, postValues(post)));
}

export async function setPostPublished(id: string, isPublished: boolean) {
  return asAdmin((db) => updateRow(db, 'journal_posts', id, { is_published: isPublished }));
}

export async function deletePost(id: string) {
  return asAdmin((db) => deleteRow(db, 'journal_posts', id));
}

// Inquiries

export async function listMessages() {
  return asAdmin(async (db) => (await listAll(db, 'contact_messages')) as ContactMessage[]);
}

export async function updateMessageStatus(id: string, status: string) {
  return asAdmin(async (db) => {
    assertOneOf(status, ['unread', 'read', 'replied']);
    await updateRow(db, 'contact_messages', id, { status });
  });
}

export async function deleteMessage(id: string) {
  return asAdmin((db) => deleteRow(db, 'contact_messages', id));
}

// Subscribers

export async function listSubscribers() {
  return asAdmin(
    async (db) => (await listAll(db, 'newsletter_subscribers')) as NewsletterSubscriber[],
  );
}

export async function deleteSubscriber(id: string) {
  return asAdmin((db) => deleteRow(db, 'newsletter_subscribers', id));
}

// Settings and photos

export async function updateStoreSettings(input: Partial<StoreSettings>) {
  return asAdmin(async (db) => {
    const { error } = await db.from('store_settings').update({
      phone: text(input.phone, 30),
      whatsapp: text(input.whatsapp, 30),
      email: text(input.email, 200),
      address: text(input.address, 500),
      hours: text(input.hours, 120),
      shipping_fee: amount(input.shipping_fee || 0, 'Delivery fee'),
      free_shipping_above: amount(input.free_shipping_above || 0, 'Free delivery amount'),
      updated_at: new Date().toISOString(),
    }).eq('id', 1);
    if (error) throw error;
  });
}

// The first bytes of a file show what it really is, whatever its name says.
const IMAGE_TYPES = [
  { ext: 'jpg', type: 'image/jpeg', test: (b: Buffer) => b.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff])) },
  { ext: 'png', type: 'image/png', test: (b: Buffer) => b.subarray(1, 4).toString('latin1') === 'PNG' },
  {
    ext: 'webp',
    type: 'image/webp',
    test: (b: Buffer) => b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP',
  },
];

export async function uploadImage(form: FormData) {
  return asAdmin(async (db) => {
    const file = form.get('file');
    if (!(file instanceof File) || file.size === 0) throw new Error('Choose a photo first');
    if (file.size > 4 * 1024 * 1024) throw new Error('The photo must be smaller than 4 MB');
    const bytes = Buffer.from(await file.arrayBuffer());
    const kind = IMAGE_TYPES.find((t) => t.test(bytes));
    if (!kind) throw new Error('Use a JPG, PNG or WebP photo');
    const bucket = db.storage.from('store-images');
    const path = `${crypto.randomUUID()}.${kind.ext}`;
    const { error } = await bucket.upload(path, bytes, { contentType: kind.type, cacheControl: '31536000' });
    if (error) throw error;
    return bucket.getPublicUrl(path).data.publicUrl;
  });
}
