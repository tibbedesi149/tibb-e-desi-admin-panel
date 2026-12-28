/** A choice such as "4 bottles". `units` is how many it takes from the stock. */
export interface Variant {
  id: string;
  name: string;
  price: number;
  original_price: number;
  units: number;
}

export interface DbProduct {
  id: string;
  name: string;
  urdu_name: string | null;
  tagline: string | null;
  description: string | null;
  benefits: string[] | null;
  ingredients: string[] | null;
  how_to_use: string | null;
  /** Safety advice shown on the product page */
  care: string | null;
  /** Address of the short film, set in the database */
  video: string | null;
  price: number;
  original_price: number;
  category: string | null;
  image: string | null;
  card_bg: string | null;
  accent_color: string | null;
  stock_quantity: number;
  unlimited_stock: boolean;
  variants: Variant[];
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string | null;
  product_name: string;
  quantity: number;
  unit_price: number;
  total_price: number;
}

export interface Order {
  id: string;
  order_number: string;
  customer_name: string;
  customer_id: string | null;
  customer_email: string | null;
  customer_phone: string;
  shipping_address: string;
  city: string;
  state: string | null;
  postal_code: string | null;
  subtotal: number | null;
  discount_amount: number;
  shipping_fee: number;
  coupon_code: string | null;
  courier: string | null;
  tracking_number: string | null;
  total_amount: number;
  payment_method: 'COD' | 'ONLINE' | 'ONLINE TEST';
  payment_status: 'pending' | 'paid' | 'refunded';
  razorpay_payment_id: string | null;
  shadowfax_awb: string | null;
  shadowfax_attempt: number;
  courier_status: string | null;
  order_status: 'awaiting_payment' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
  notes: string | null;
  created_at: string;
  order_items?: OrderItem[];
}

export interface JournalPost {
  id: string;
  slug: string;
  title: string;
  tag: string;
  excerpt: string;
  content: string;
  image: string;
  bg_color: string;
  published_date: string;
  is_published: boolean;
  created_at?: string;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  message: string;
  status: 'unread' | 'read' | 'replied';
  created_at: string;
}

export interface NewsletterSubscriber {
  id: string;
  email: string;
  is_active: boolean;
  created_at: string;
}

export interface OrderEvent {
  id: number;
  order_id: string;
  event: string;
  created_at: string;
}

export interface CustomerSummary {
  id: string;
  phone: string;
  name: string;
  email: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  postal_code: string | null;
  tags: string[];
  follow_up_on: string | null;
  created_at: string;
  order_count: number;
  total_spent: number;
  last_order_at: string | null;
}

export interface CustomerNote {
  id: string;
  customer_id: string;
  body: string;
  created_at: string;
}

export interface Coupon {
  code: string;
  percent_off: number;
  min_order: number;
  first_order_only: boolean;
  max_uses: number | null;
  used_count: number;
  expires_on: string | null;
  is_active: boolean;
  created_at: string;
}

export interface StoreSettings {
  phone: string | null;
  whatsapp: string | null;
  email: string | null;
  address: string | null;
  hours: string | null;
  shipping_fee: number;
  free_shipping_above: number;
}

export interface DashboardStats {
  orders_today: number;
  sales_today: number;
  orders_30d: number;
  sales_30d: number;
  cash_to_collect: number;
  cash_collected: number;
  paid_online: number;
  by_status: Partial<Record<Order['order_status'], number>>;
  daily: { day: string; sales: number; orders: number }[];
  top_products: { name: string; quantity: number; sales: number }[];
  low_stock: { id: string; name: string; stock: number }[];
  follow_ups: { id: string; name: string; phone: string; follow_up_on: string }[];
  customers: number;
  unread_messages: number;
  subscribers: number;
}
