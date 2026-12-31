// Alat bersama untuk tes: dua pemain, HP Android dan laptop.
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { mkdirSync, readFileSync } from 'node:fs';
export const URL_ = process.env.URL || 'http://localhost:8787';
export const OUT = fileURLToPath(new URL('./out/', import.meta.url));
mkdirSync(OUT, { recursive: true });
export const sandi = process.env.SANDI || 'coba-lokal';
export const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
export const errors = [];
export const open = async (opt) => {
  const p = await (await browser.newContext({ acceptDownloads: true, ...opt })).newPage();
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => m.type() === 'error' && !/401|403/.test(m.text()) && errors.push(m.text()));
  return p;
};
export const hp = await open({ viewport: { width: 360, height: 664 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
export const lap = await open({ viewport: { width: 1366, height: 650 } });
export const jaringan = { link: null, cut: false }; // sambungan HP yang bisa diputus oleh tes
await hp.routeWebSocket(/\/ws\//, (ws) => { if (jaringan.cut) return ws.close(); jaringan.link = ws; ws.connectToServer(); });
export const shot = (n) => Promise.all([hp.screenshot({ path: `${OUT}${n}-hp.png` }), lap.screenshot({ path: `${OUT}${n}-laptop.png` })]);
export const on = (p, s) => p.waitForFunction((s) => document.body?.dataset.screen === s, s, { timeout: 15000 });
export const pixels = (p, id) => p.evaluate((id) => { const d = document.querySelector(id).getContext('2d').getImageData(0, 0, 1000, 1000).data; let h = 0; for (let i = 0; i < d.length; i++) h = (h * 31 + d[i]) | 0; return h; }, id);
export const same = async (a, ia, b, ib, why) => { for (let i = 0; i < 20; i++) { if (await pixels(a, ia) === await pixels(b, ib)) return; await a.waitForTimeout(100); } assert.fail(why); };
export const line = async (p, pts) => {
  const b = await p.locator('#mine').boundingBox(), at = ([x, y]) => [b.x + b.width * x, b.y + b.height * y];
  await p.mouse.move(...at(pts[0])); await p.mouse.down();
  for (const q of pts.slice(1)) await p.mouse.move(...at(q), { steps: 5 });
  await p.mouse.up();
};
export const ring = (cx, cy, r) => Array.from({ length: 19 }, (_, i) => [cx + r * Math.cos(i / 18 * 6.4), cy + r * Math.sin(i / 18 * 6.4)]);
export const main = (p) => p.click('.game[data-play=gambar]');
export const hint = (p, re) => p.waitForFunction((re) => new RegExp(re).test(document.querySelector('#feature').textContent), re);
export const masuk = async (p) => { await p.goto(URL_); await p.fill('#sandi', sandi); await p.click('.btn'); await on(p, 'lobby'); };
export const gabung = async (p, name, code) => { if (!(await p.locator('#joinBox').isVisible())) { await p.click('#openJoin'); await p.fill('#code', code); } await p.fill('#joinName', name); await p.click('#joinBox .btn'); };

// Permainan dengan satu kertas: Tebak Gambar dan Lanjut Gambar
export const both = (f) => Promise.all([hp, lap].map(f));
export const buka = async (id) => { await lap.click(`.game[data-play=${id}]`); await hp.waitForSelector('.feature.called'); await hp.click('#featurePlay'); await both((p) => on(p, 'setup')); };
export const role = async () => ((await hp.locator('.draw.artist').count()) ? [hp, lap] : [lap, hp]);
export const mulai = async () => { await both((p) => p.waitForFunction(() => document.body.dataset.screen === 'draw' && document.querySelector('#handoff').hidden, null, { timeout: 15000 })); };
export const berdua = async () => {
  for (const p of [hp, lap]) await masuk(p);
  await lap.click('#create'); await lap.fill('#name', 'Raka'); await lap.click('#profileBox .btn.red'); await lap.waitForSelector('#inRoom:not([hidden])');
  await gabung(hp, 'Sinta', await lap.textContent('#roomCode')); await hp.waitForSelector('#inRoom:not([hidden])');
};
