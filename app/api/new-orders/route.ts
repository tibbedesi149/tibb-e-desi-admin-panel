import { createHash, timingSafeEqual } from 'node:crypto';
import { sendOrderAlerts } from '@/lib/alerts';
import { getSupabase } from '@/lib/supabase';

const sha256 = (value: string) => createHash('sha256').update(value).digest();

export const maxDuration = 30;

// The database calls this when an order comes in (see ring_order_alerts in
// supabase/schema.sql). It has no admin session, so it sends its own secret.
export async function POST(request: Request) {
  const given = request.headers.get('authorization');
  if (!given) return new Response('Not allowed', { status: 401 });
  try {
    const db = getSupabase();
    const { data, error } = await db.from('alert_settings').select('secret').eq('id', 1).single();
    if (error) throw error;
    if (!timingSafeEqual(sha256(given), sha256(data.secret))) return new Response('Not allowed', { status: 401 });
    return Response.json({ sent: await sendOrderAlerts(db) });
  } catch (e) {
    console.error('Order alerts failed:', e);
    return new Response('Failed', { status: 500 });
  }
}
