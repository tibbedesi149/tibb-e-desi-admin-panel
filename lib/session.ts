import { createHash, createHmac, timingSafeEqual } from 'node:crypto';

export const SESSION_COOKIE = 'tibb_admin_session';
export const SESSION_SECONDS = 60 * 60 * 12;

const MIN_PASSWORD_LENGTH = 12;
const MIN_SECRET_LENGTH = 32;

function getConfig() {
  const password = process.env.ADMIN_PASSWORD ?? '';
  const secret = process.env.SESSION_SECRET ?? '';
  if (password.length < MIN_PASSWORD_LENGTH || secret.length < MIN_SECRET_LENGTH) return null;
  return { password, secret };
}

const sha256 = (value: string) => createHash('sha256').update(value).digest();

// Hash first so both sides have equal length, as timingSafeEqual requires.
const safeEqual = (a: string, b: string) => timingSafeEqual(sha256(a), sha256(b));

export function isLoginConfigured() {
  return getConfig() !== null;
}

export function checkPassword(input: string) {
  const config = getConfig();
  return config !== null && safeEqual(input, config.password);
}

// The password is part of the signed value, so changing it ends every session.
function sign(expires: string, config: { password: string; secret: string }) {
  return createHmac('sha256', config.secret)
    .update(JSON.stringify([expires, config.password]))
    .digest('hex');
}

export function createSessionToken(now = Date.now()) {
  const config = getConfig();
  if (!config) throw new Error('Admin login is not configured');
  const expires = String(now + SESSION_SECONDS * 1000);
  return `${expires}.${sign(expires, config)}`;
}

export function isValidSessionToken(token: string | undefined, now = Date.now()) {
  const config = getConfig();
  if (!config || !token) return false;
  const [expires, signature, ...rest] = token.split('.');
  if (!expires || !signature || rest.length > 0) return false;
  return safeEqual(signature, sign(expires, config)) && Number(expires) > now;
}
