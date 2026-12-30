// Dua pemain (HP Android dan laptop) memainkan satu permainan penuh. Jalankan `npm run dev` dulu.
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync } from 'node:fs';
const URL_ = process.env.URL || 'http://localhost:8787';
const OUT = new URL('./out/', import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const sandi = process.env.SANDI || 'coba-lokal';
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined });
const errors = [];
const open = async (opt) => {
  const p = await (await browser.newContext({ acceptDownloads: true, ...opt })).newPage();
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => m.type() === 'error' && !/401|403/.test(m.text()) && errors.push(m.text()));
  return p;
};
const hp = await open({ viewport: { width: 360, height: 664 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
const lap = await open({ viewport: { width: 1366, height: 650 } });
let link = null, cut = false; // sambungan HP yang bisa diputus oleh tes
await hp.routeWebSocket(/\/ws\//, (ws) => { if (cut) return ws.close(); link = ws; ws.connectToServer(); });
const shot = (n) => Promise.all([hp.screenshot({ path: `${OUT}${n}-hp.png` }), lap.screenshot({ path: `${OUT}${n}-laptop.png` })]);
const on = (p, s) => p.waitForFunction((s) => document.body.dataset.screen === s, s, { timeout: 15000 });
const pixels = (p, id) => p.evaluate((id) => { const d = document.querySelector(id).getContext('2d').getImageData(0, 0, 1000, 1000).data; let h = 0; for (let i = 0; i < d.length; i++) h = (h * 31 + d[i]) | 0; return h; }, id);
const same = async (a, ia, b, ib, why) => { for (let i = 0; i < 20; i++) { if (await pixels(a, ia) === await pixels(b, ib)) return; await a.waitForTimeout(100); } assert.fail(why); };
const line = async (p, pts) => {
  const b = await p.locator('#mine').boundingBox(), at = ([x, y]) => [b.x + b.width * x, b.y + b.height * y];
  await p.mouse.move(...at(pts[0])); await p.mouse.down();
  for (const q of pts.slice(1)) await p.mouse.move(...at(q), { steps: 5 });
  await p.mouse.up();
};
const ring = (cx, cy, r) => Array.from({ length: 19 }, (_, i) => [cx + r * Math.cos(i / 18 * 6.4), cy + r * Math.sin(i / 18 * 6.4)]);

// Pintu terkunci
const raw = await fetch(URL_);
assert.equal(raw.status, 401);
assert.match(raw.headers.get('x-robots-tag'), /noindex/);
assert.equal((await fetch(URL_ + '/app.js')).status, 401);
assert.equal((await fetch(URL_ + '/index.html', { redirect: 'manual' })).status, 401);
for (const p of [hp, lap]) {
  await p.goto(URL_);
  await p.fill('#sandi', 'salah'); await p.click('.btn');
  await p.waitForSelector('#error:not(:empty)');
  if (p === hp) await shot('0-pintu');
  await p.fill('#sandi', sandi); await p.click('.btn');
  await on(p, 'home');
}
await lap.fill('#name', 'Raka'); await lap.click('#create'); await on(lap, 'lobby');
const code = await lap.textContent('#roomCode');
await hp.goto(`${URL_}/?room=${code}`); await hp.fill('#name', 'Sinta');
await shot('1-depan');
await hp.click('#joinForm .btn'); await on(hp, 'lobby');
await hp.click('[data-v="60"]'); await hp.click('summary'); await hp.fill('.secret', 'Raka dikejar panci'); await hp.click('#saveSecrets');
await lap.waitForFunction(() => /menitip 1/.test(document.querySelector('#seat1').textContent));
await hp.waitForTimeout(300); await shot('2-lobi');

// Gambar sendiri sebagai karakter, terlihat oleh keduanya
await hp.setInputFiles('#faceFile', { name: 'bukan.png', mimeType: 'image/png', buffer: Buffer.from('rusak') });
await hp.waitForSelector('#faceError:not(:empty)');
await hp.setInputFiles('#faceFile', OUT + '1-depan-laptop.png');
for (const p of [hp, lap]) await p.waitForSelector('#seat1 img.own');
assert.equal(await lap.locator('#seat0 img.own').count(), 0);
await hp.reload(); await on(hp, 'lobby'); await hp.waitForSelector('#seat1 img.own'); await shot('2b-gambar-sendiri');
await hp.evaluate(() => scrollTo(0, 0)); await hp.click('#faceReset'); await lap.waitForSelector('#seat1 svg');

// Orang ketiga ditolak
const third = await open(); await third.goto(URL_); await third.fill('#sandi', sandi); await third.click('.btn'); await on(third, 'home');
await third.fill('#name', 'Tamu'); await third.fill('#code', code); await third.click('#joinForm .btn');
await third.waitForFunction(() => /dua orang/.test(document.querySelector('#homeError').textContent)); await third.context().close();

await lap.click('#start'); await on(hp, 'countdown'); await shot('3-hitung');
const seen = [];
for (let r = 1; r <= 3; r++) {
  await on(hp, 'draw'); await on(lap, 'draw');
  seen.push(await hp.textContent('.prompt b'));
  assert.equal(seen.at(-1), await lap.textContent('.prompt b'));
  await line(hp, ring(.5, .5, .3)); await line(lap, ring(.45, .5, .35));
  await hp.click('[data-c="5"]'); await hp.click('[data-tool=fill]'); await hp.locator('#mine').click({ position: { x: 150, y: 150 } });
  await hp.click('[data-tool=brush]'); await hp.click('[data-c="3"]'); await hp.click('[data-w="2"]'); await line(hp, [[.35, .6], [.5, .7], [.65, .6]]);
  await lap.keyboard.press('e'); await line(lap, [[.1, .5], [.9, .5]]);
  await lap.keyboard.press('b'); await line(lap, [[.2, .2], [.8, .8]]); await lap.keyboard.press('z');
  await same(hp, '#mine', lap, '#peer', 'gambar HP tidak sama di laptop'); await same(lap, '#mine', hp, '#peer', 'gambar laptop tidak sama di HP');
  if (r === 1) {
    await shot('4-gambar');
    await hp.setViewportSize({ width: 740, height: 340 }); await hp.screenshot({ path: OUT + '4-miring.png' }); await hp.setViewportSize({ width: 360, height: 664 });
    // Internet HP putus di tengah menggambar, lalu tersambung lagi
    cut = true; await link.close(); await hp.waitForSelector('#banner:not([hidden])');
    await line(hp, [[.1, .1], [.3, .15]]);
    cut = false; await hp.waitForSelector('#banner', { state: 'hidden' });
    await same(hp, '#mine', lap, '#peer', 'goresan saat putus tidak ikut terkirim');
    // Halaman HP dimuat ulang di tengah ronde
    await hp.reload(); await on(hp, 'draw');
    await same(hp, '#mine', lap, '#peer', 'gambar beda setelah tersambung ulang');
    assert.ok(await hp.evaluate(() => scrollY + innerHeight >= document.documentElement.scrollHeight - 2), 'layar gambar HP perlu digulir');
  }
  if (r === 2) { // waktu habis saat jari masih menekan
    const b = await hp.locator('#mine').boundingBox();
    await hp.waitForFunction(() => document.querySelector('#clock').textContent === '0:02', null, { timeout: 60000 });
    await hp.mouse.move(b.x + 20, b.y + 20); await hp.mouse.down(); await hp.mouse.move(b.x + 200, b.y + 40, { steps: 5 });
    await on(hp, 'reveal'); await hp.mouse.up();
  } else { await hp.click('#done'); await lap.click('#done'); }
  await on(hp, 'reveal'); await on(lap, 'reveal');
  await hp.click('#stickers button:nth-child(1)'); await lap.click('#stickers button:nth-child(5)'); await lap.click('#stickers button:nth-child(2)');
  await hp.waitForTimeout(400);
  if (r === 1) {
    await shot('5-hasil');
    const [d] = await Promise.all([hp.waitForEvent('download'), hp.click('#save')]);
    await d.saveAs(OUT + 'unduhan-ronde.png'); assert.ok(readFileSync(OUT + 'unduhan-ronde.png').length > 50000);
  }
  await hp.click('#next'); await lap.click('#next');
}
assert.ok(seen.includes('Raka dikejar panci')); assert.equal(new Set(seen).size, 3);
await on(hp, 'final'); await on(lap, 'final'); await hp.waitForTimeout(500); await shot('6-album');
const [d] = await Promise.all([lap.waitForEvent('download'), lap.click('#saveAll')]); await d.saveAs(OUT + 'unduhan-semua.png');

// Main lagi dengan mode kejutan: goresan tidak bocor sebelum waktunya
await lap.click('#again'); await on(hp, 'lobby'); await lap.click('[data-v="true"]'); await lap.waitForTimeout(200);
const got = [];
const cdp = await lap.context().newCDPSession(lap); await cdp.send('Network.enable'); cdp.on('Network.webSocketFrameReceived', (f) => got.push(JSON.parse(f.response.payloadData).t));
await lap.click('#start'); await on(hp, 'draw'); await on(lap, 'draw');
got.length = 0; await line(hp, ring(.5, .5, .3)); await lap.waitForTimeout(300);
assert.ok(got.includes('busy') && !got.some((t) => ['s', 'e', 'op', 'draw'].includes(t)), 'mode kejutan bocor: ' + got); await shot('7-kejutan');
await hp.click('#done'); await lap.click('#done'); await on(lap, 'reveal'); await lap.waitForTimeout(300);
assert.deepEqual(errors, []);
await browser.close();
console.log('LULUS: satu permainan penuh, sambung ulang, waktu habis, dan mode kejutan');
