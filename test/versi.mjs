// File dari dua deploy tidak boleh tercampur, dan susunan Tebak Gambar benar di layar laptop besar.
import assert from 'node:assert/strict';
import { OUT, berdua, both, browser, buka, errors, hp, lap, line, mulai, on, ring, role } from './alat.mjs';

const muat = (p) => p.evaluate(() => performance.getEntriesByType('navigation')[0].type);
await berdua();
const html = await lap.evaluate(() => fetch('/').then((r) => r.text()));
const v = /data-versi="([^"]+)"/.exec(html)[1];
for (const f of ['style.css', 'app.js']) assert.ok(html.includes(`"/v/${v}/${f}"`), f + ' tanpa versi');

// CSS lama terkirim sekali: halaman harus memperbaiki dirinya sendiri
let basi = 0;
await lap.route('**/style.css', async (r) => { if (basi++) return r.continue(); await r.fulfill({ contentType: 'text/css', body: ':root { --versi: lama; } .feed { color: red; }' }); });
await lap.goto(lap.url()); await lap.waitForFunction((v) => document.body?.dataset.screen === 'lobby' && getComputedStyle(document.documentElement).getPropertyValue('--versi').trim() === v, v);
assert.equal(basi, 2); assert.equal(await muat(lap), 'reload');
await lap.unroute('**/style.css');
// Server sudah versi baru sementara halaman masih lama
let lama = true;
await lap.routeWebSocket(/\/ws\//, (ws) => { const s = ws.connectToServer(); s.onMessage((d) => { ws.send(lama && d !== 'pong' ? d.replace(`"v":"${v}"`, '"v":"baru"') : d); if (d.includes('"v":')) lama = false; }); });
await lap.evaluate(() => sessionStorage.clear());
await lap.goto(lap.url()); await lap.waitForFunction(() => performance.getEntriesByType('navigation')[0].type === 'reload' && document.querySelector('#roomCode')?.textContent);
assert.equal(lama, false);

// Layar laptop besar, dan laptop kecil
await buka('tebak'); await hp.click('[data-set=words] [data-v="4"]'); await lap.click('#start');
for (let r = 1; r <= 2; r++) {
  await both((p) => on(p, 'countdown')); await mulai();
  const [a, w] = await role();
  await line(a, ring(.5, .5, .3)); await w.fill('#guess', 'apapula'); await w.press('#guess', 'Enter'); await a.waitForSelector('.feed .salah');
  for (const [width, height] of [[1916, 955], [1280, 600]]) {
    await lap.setViewportSize({ width, height }); await lap.waitForTimeout(150);
    await lap.screenshot({ path: `${OUT}v-${lap === a ? 'gambar' : 'tebak'}-${width}.png` });
    assert.equal(await lap.locator('.draw .paper:visible').count(), 1, 'kertas harus satu');
    assert.equal(await lap.locator('.tools').isVisible(), lap === a); assert.equal(await lap.locator('#guessForm').isVisible(), lap === w);
    const box = (s) => lap.locator(s).boundingBox(), paper = await box('.paper.mine'), feed = await box('#feed');
    assert.ok(feed.x >= paper.x + paper.width, 'tebakan harus di kanan kertas');
    for (const s of ['.paper.mine', lap === a ? '.tools' : '#giveUp']) { const b = await box(s); assert.ok(b.y + b.height <= height && b.x + b.width <= width, s + ' terpotong'); }
  }
  await w.click('#giveUp'); await w.click('#giveUp'); await both((p) => on(p, 'reveal')); await hp.click('#next'); await lap.click('#next');
}
assert.deepEqual(errors, []);
await browser.close();
