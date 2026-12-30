// Kunci pintu: satu kata sandi untuk seluruh website, disimpan sebagai cookie bertanda tangan.
const enc = new TextEncoder();
const DAYS = 60;

async function sign(secret, text) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const mac = new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(text)));
  return [...mac].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function sameText(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function passwordMatches(secret, attempt) {
  return sameText(await sign(secret, 'sandi:' + attempt), await sign(secret, 'sandi:' + secret));
}

export async function makeCookie(secret) {
  const until = Date.now() + DAYS * 864e5;
  const value = `${until}.${await sign(secret, 'masuk:' + until)}`;
  return `gambreng=${value}; Path=/; Max-Age=${DAYS * 86400}; HttpOnly; Secure; SameSite=Lax`;
}

export async function isLoggedIn(secret, request) {
  const m = /(?:^|;\s*)gambreng=(\d+)\.([0-9a-f]{64})/.exec(request.headers.get('Cookie') || '');
  if (!m || Number(m[1]) < Date.now()) return false;
  return sameText(m[2], await sign(secret, 'masuk:' + m[1]));
}
