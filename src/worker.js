import { DurableObject } from 'cloudflare:workers';
import { isLoggedIn, makeCookie, passwordMatches } from './auth.js';
export { Room } from './room.js';

// File yang boleh dimuat sebelum masuk, karena dipakai halaman kata sandi.
const OPEN_FILES = new Set(['/style.css', '/art.js', '/login.js', '/robots.txt', '/icon.svg', '/luar.svg', '/fonts/bangers-latin-400-normal.woff2', '/fonts/nunito-latin-wght-normal.woff2', '/fonts/vt323-latin-400-normal.woff2']);
const TOKOH = /^\/tokoh\/([a-z]+-[a-z]+\.webp|mata\.js)$/;
const ROOM = /^[A-Z]{4}$/;
const MAX_VOICE = 1_200_000;

export default {
  async fetch(request, env) {
    return harden(await route(request, env));
  },
};

async function route(request, env) {
  const url = new URL(request.url);
  // /v/<versi>/app.js berisi file yang sama dengan /app.js, tetapi alamatnya baru di setiap deploy.
  const path = url.pathname.replace(/^\/v\/[\w-]+(?=\/)/, '');
  if (OPEN_FILES.has(path) || TOKOH.test(path)) return asset(env, url, path, request);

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
  const vn = /^\/api\/suara\/([A-Z]{4})\/([\w-]{8,40})$/.exec(path);
  if (vn) return voice(request, env.ROOM.get(env.ROOM.idFromName(vn[1])), vn[2], url);
  if (path === '/login.html') return Response.redirect(url.origin + '/', 302);
  if (path === '/') return page(env, url, '/', 200);
  return asset(env, url, path, request);
}

/** Voice note: POST menyimpan rekaman, GET mengambilnya. */
async function voice(request, room, id, url) {
  if (request.method === 'GET') {
    const v = await room.voice(id);
    return v ? new Response(v.data, { headers: { 'Content-Type': v.type, 'Cache-Control': 'no-store' } }) : new Response('Tidak ada.', { status: 404 });
  }
  if (request.method !== 'POST') return new Response('Tidak bisa.', { status: 405 });
  if (request.headers.get('Origin') !== url.origin) return new Response('Asal tidak dikenal.', { status: 403 });
  const type = /^audio\/(webm|mp4|ogg)/.exec(request.headers.get('Content-Type') || '')?.[0];
  if (!type) return new Response('Bukan rekaman suara.', { status: 415 });
  if (!(+request.headers.get('Content-Length') <= MAX_VOICE)) return new Response('Terlalu besar.', { status: 413 });
  const data = await request.arrayBuffer();
  if (!data.byteLength || data.byteLength > MAX_VOICE) return new Response('Ukurannya tidak sesuai.', { status: 413 });
  return new Response(null, { status: await room.addVoice(request.headers.get('X-Pemain') || '', id, +request.headers.get('X-Detik'), type, data) });
}

const versionOf = (env) => env.VERSION?.id || 'lokal';

/** File biasa. Versi server ikut ditulis di CSS dan versi.js, supaya halaman tahu kalau file-nya campur. */
async function asset(env, url, path, request) {
  const v = versionOf(env), fresh = { 'Cache-Control': 'no-store' };
  if (path === '/versi.js') return new Response(`export const VERSI = '${v}';\n`, { headers: { ...fresh, 'Content-Type': 'text/javascript; charset=utf-8' } });
  if (path === '/style.css') {
    const css = await (await env.ASSETS.fetch(new Request(new URL(path, url)))).text();
    return new Response(`${css}\n:root { --versi: ${v}; }\n`, { headers: { ...fresh, 'Content-Type': 'text/css; charset=utf-8' } });
  }
  const res = await env.ASSETS.fetch(new Request(new URL(path, url), request));
  // Gambar tokoh disimpan perangkat selama versinya sama, supaya tidak berkedip saat layar berganti.
  if (!path.endsWith('.webp') || !res.ok || !url.pathname.startsWith(`/v/${v}/`)) return res;
  const simpan = new Response(res.body, res); simpan.headers.set('Cache-Control', 'private, max-age=31536000, immutable');
  return simpan;
}

async function page(env, url, file, status) {
  const res = await env.ASSETS.fetch(new Request(new URL(file.replace('.html', ''), url)));
  const v = versionOf(env), html = (await res.text()).replace(/(href|src)="\/(style\.css|app\.js|login\.js)"/g, `$1="/v/${v}/$2"`).replace('<html ', `<html data-versi="${v}" `);
  return new Response(html, { status, headers: { 'Cache-Control': 'no-store', 'Content-Type': 'text/html; charset=utf-8' } });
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
    "default-src 'self'; img-src 'self' data: blob:; media-src 'self' blob:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
  if (!out.headers.has('Cache-Control')) out.headers.set('Cache-Control', 'no-cache');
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
