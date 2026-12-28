import { createHash, timingSafeEqual } from 'node:crypto';
import { saveCourierNews } from '@/lib/shadowfax';
import { getSupabase } from '@/lib/supabase';

const sha256 = (value: string) => createHash('sha256').update(value).digest();

// Shadowfax calls this each time a parcel moves. It has no admin session, so it
// must send the secret we gave it in the Authorization header.
export async function POST(request: Request) {
  const secret = process.env.SHADOWFAX_WEBHOOK_SECRET ?? '';
  const given = (request.headers.get('authorization') ?? '').replace(/^(Token|Bearer)\s+/i, '');
  if (secret.length < 16 || !timingSafeEqual(sha256(given), sha256(secret))) {
    return new Response('Not allowed', { status: 401 });
  }
  const news = await request.json().catch(() => null);
  const { awb_number: awb, event, status } = news ?? {};
  if (typeof awb !== 'string' || typeof event !== 'string') return new Response('Bad request', { status: 400 });
  try {
    await saveCourierNews(getSupabase(), awb, event, String(status || event));
    return new Response('ok');
  } catch (e) {
    console.error('Shadowfax message failed:', e);
    return new Response('Failed', { status: 500 });
  }
}
