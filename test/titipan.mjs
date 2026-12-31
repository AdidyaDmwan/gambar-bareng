// Amplop di lobi: tidak menutupi tombol, isinya bersuara tetapi terbatas, mudah ditutup, dan sekali sehari.
import assert from 'node:assert/strict';
import { OUT, browser, errors, hp, lap, masuk, shot } from './alat.mjs';
import { PUNCAK, jerit } from '../public/bunyi.js';

const s = jerit(48000), puncak = Math.max(...s.map(Math.abs)), rms = Math.sqrt(s.slice(0, 38400).reduce((a, v) => a + v * v, 0) / 38400);
assert.ok(puncak <= PUNCAK + 1e-6 && PUNCAK <= .7, 'puncak suara dibatasi');
assert.ok(s.length / 48000 <= 1.5, 'suara pendek');
assert.ok(rms > .25, `suara terasa kencang (${rms.toFixed(2)})`);

// Merekam yang benar-benar sampai ke pengeras suara.
const intai = () => { const asli = AudioNode.prototype.connect; window.keras = 0; AudioNode.prototype.connect = function (t, ...r) {
  if (t === this.context.destination) { const a = this.context.createAnalyser(), d = new Float32Array(2048); asli.call(this, a); setInterval(() => { a.getFloatTimeDomainData(d); window.keras = Math.max(window.keras, ...d.map(Math.abs)); }, 20); }
  return asli.call(this, t, ...r); }; };
await Promise.all([hp, lap].map((p) => p.addInitScript(intai)));
await Promise.all([hp, lap].map(masuk));
await Promise.all([hp, lap].map((p) => p.waitForSelector('.gantungan')));
await hp.waitForTimeout(900);
await shot('t1-amplop');
for (const p of [hp, lap]) {
  const tertutup = await p.evaluate(() => { const a = document.querySelector('.gantungan').getBoundingClientRect(); return [...document.querySelectorAll('button:not(.gantungan), .scene h2, .cast > div')].filter((el) => { const b = el.getBoundingClientRect(); return b.width && a.right > b.left && a.left < b.right && a.bottom > b.top && a.top < b.bottom; }).map((el) => `${el.tagName}#${el.id}.${el.className}`); });
  assert.deepEqual(tertutup, [], 'amplop tidak menutupi tombol, sapaan, atau tokoh');
  assert.doesNotMatch(await p.locator('.gantungan').evaluate((e) => e.outerHTML), /setan|hantu|jebakan|kaget/i);
}
// Amplopnya terus berayun, jadi posisinya diketuk langsung.
const tengah = async (p) => { const b = await p.locator('.gantungan .amplop').boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
await Promise.all([hp.touchscreen.tap(...await tengah(hp)), lap.mouse.click(...await tengah(lap))]);
await hp.waitForTimeout(1080);
await shot('t2-buka');
await Promise.all([hp, lap].map((p) => p.waitForSelector('.titipan.isi')));
await hp.waitForTimeout(450);
await shot('t3-isi');
for (const p of [hp, lap]) { const k = await p.evaluate(() => window.keras); assert.ok(k > .4 && k <= .71, `suara keluar dan terbatas (${k})`); }
await hp.touchscreen.tap(180, 300); await lap.keyboard.press('Escape');
for (const p of [hp, lap]) { await p.waitForSelector('.titipan', { state: 'detached', timeout: 600 }); assert.equal(await p.locator('.gantungan').count(), 0); }

// Hari yang sama tidak muncul lagi, besoknya muncul. Permainan yang dimulai menutup isinya.
await Promise.all([hp.reload(), lap.evaluate(() => localStorage.setItem('gambreng.titipan', '2020-01-01'))]);
await lap.reload();
await lap.waitForSelector('.gantungan'); await lap.waitForTimeout(800); await lap.mouse.click(...await tengah(lap));
await lap.waitForSelector('.titipan.isi');
await lap.evaluate(() => { document.body.dataset.screen = 'setup'; });
await lap.waitForSelector('.titipan', { state: 'detached', timeout: 600 });
assert.equal(await hp.locator('.gantungan').count(), 0);
assert.deepEqual(errors, []);
console.log('Amplop aman. Gambar di ' + OUT);
await browser.close();
