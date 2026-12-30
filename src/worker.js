import { DurableObject } from 'cloudflare:workers';
import { isLoggedIn, makeCookie, passwordMatches } from './auth.js';
export { Room } from './room.js';

// File yang boleh dimuat sebelum masuk, karena dipakai halaman kata sandi.
const OPEN_FILES = new Set(['/style.css', '/art.js', '/login.js', '/robots.txt', '/icon.svg', '/luar.svg', '/fonts/grandstander-latin-wght-normal.woff2']);
const ROOM = /^[A-Z]{4}$/;

export default {
  async fetch(request, env) {
    return harden(await route(request, env));
  },
};

async function route(request, env) {
  const url = new URL(request.url);
  const path = url.pathname;
  if (OPEN_FILES.has(path)) return env.ASSETS.fetch(request);

  const secret = env.SITE_PASSWORD;
  if (!secret) return new Response('SITE_PASSWORD belum diatur. Lihat README.', { status: 503 });

  if (path === '/masuk' && request.method === 'POST') return login(request, env, secret);

  if (!(await isLoggedIn(secret, request))) {
    if (path === '/' && request.method === 'GET') return page(env, url, '/login.html', 401);
    return new Response('Masuk dulu.', { status: 401 });
  }

  if (path === '/api/room' && request.method === 'POST') return Response.json({ code: await newRoom(env) });

  const ws = /^\/ws\/([A-Z]{4})$/.exec(path);
  if (ws) {
    if (request.headers.get('Upgrade') !== 'websocket') return new Response('Perlu WebSocket.', { status: 426 });
    if (request.headers.get('Origin') !== url.origin) return new Response('Asal tidak dikenal.', { status: 403 });
    return env.ROOM.get(env.ROOM.idFromName(ws[1])).fetch(request);
  }
  if (path === '/login.html') return Response.redirect(url.origin + '/', 302);
  return env.ASSETS.fetch(request);
}

async function page(env, url, file, status) {
  const res = await env.ASSETS.fetch(new Request(new URL(file.replace('.html', ''), url)));
  return new Response(res.body, { status, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}

async function login(request, env, secret) {
  const guard = env.GUARD.get(env.GUARD.idFromName(request.headers.get('CF-Connecting-IP') || 'lokal'));
  if (!(await guard.allowed())) return Response.json({ error: 'Terlalu sering salah. Coba lagi 15 menit lagi.' }, { status: 429 });
  const body = await request.json().catch(() => ({}));
  const attempt = String(body.sandi ?? '').slice(0, 200);
  if (!(await passwordMatches(secret, attempt))) {
    await guard.failed();
    return Response.json({ error: 'Kata sandinya belum cocok.' }, { status: 403 });
  }
  return Response.json({ ok: true }, { headers: { 'Set-Cookie': await makeCookie(secret) } });
}

async function newRoom(env) {
  const pick = (s) => s[crypto.getRandomValues(new Uint8Array(1))[0] % s.length];
  const skip = new Set(['BABI', 'TETE', 'PEPE', 'TITI', 'KIMA', 'PUKI', 'NETE']);
  for (;;) {
    // Konsonan-vokal supaya gampang disebut lewat telepon, misalnya "KUDA".
    const code = pick('BDGHJKLMNPRST') + pick('AEIOU') + pick('BDGHJKLMNPRST') + pick('AEIOU');
    if (!ROOM.test(code) || skip.has(code)) continue;
    if (await env.ROOM.get(env.ROOM.idFromName(code)).claim(code)) return code;
  }
}

function harden(res) {
  if (res.status === 101) return res;
  const out = new Response(res.body, res);
  out.headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
  out.headers.set('Referrer-Policy', 'no-referrer');
  out.headers.set('X-Content-Type-Options', 'nosniff');
  out.headers.set('Content-Security-Policy',
    "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
  if (!out.headers.has('Cache-Control') || (out.headers.get('Content-Type') || '').includes('html')) out.headers.set('Cache-Control', 'no-cache');
  return out;
}

// Menghitung salah sandi per alamat IP: maksimal 10 kali dalam 15 menit.
export class LoginGuard extends DurableObject {
  async allowed() {
    const r = await this.ctx.storage.get('r');
    return !r || r.until < Date.now() || r.n < 10;
  }
  async failed() {
    let r = await this.ctx.storage.get('r');
    if (!r || r.until < Date.now()) r = { n: 0, until: Date.now() + 9e5 };
    r.n++;
    await this.ctx.storage.put('r', r);
    await this.ctx.storage.setAlarm(r.until + 1000);
  }
  async alarm() { await this.ctx.storage.deleteAll(); }
}
