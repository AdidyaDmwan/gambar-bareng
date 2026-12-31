// Animasi: ada saat perlu, tidak mengganggu menggambar atau mengetik, dan mati kalau gerak dikurangi.
import assert from 'node:assert/strict';
import { OUT, berdua, both, browser, buka, errors, hp, lap, mulai, on, role } from './alat.mjs';

// Mencatat setiap animasi dari gerak.js beserta layar tempatnya terjadi
const catat = () => { window.gerak = []; const asli = Element.prototype.animate; Element.prototype.animate = function (f, o) { window.gerak.push([document.body.dataset.screen, this.className?.baseVal ?? (this.className || this.id)]); for (const k of f) for (const p of Object.keys(k)) if (!['transform', 'opacity', 'offset', 'easing'].includes(p)) throw new Error('animasi berat: ' + p); return asli.call(this, f, o); }; };
for (const p of [hp, lap]) await p.addInitScript(catat);
const ada = (p, layar, nama) => p.waitForFunction(([l, n]) => window.gerak.some(([a, b]) => a === l && b.includes(n)), [layar, nama]);
await berdua();
await ada(lap, 'lobby', 'scene');
assert.equal(await lap.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
// Mata tetap diam saat kursor bergerak (permintaan pemain), tokoh melompat, tombol memercik
const mata = () => lap.evaluate(() => [...document.querySelectorAll('.pupil')].map((x) => { const c = getComputedStyle(x), g = x.closest('.art').getAttribute('style'); return [c.translate, c.scale, c.transform, g].join(); }).join('|'));
await lap.mouse.move(1300, 200); await lap.waitForTimeout(200); const diam = await mata();
await lap.mouse.move(5, 200); await lap.waitForTimeout(200); assert.equal(await mata(), diam); assert.match(diam, /^none,none,none/);
await lap.click('.cast > div', { force: true }); await ada(lap, 'lobby', 'kakek');
// Tokoh yang diketuk marah sebentar, lalu kembali. Semua gambar tokoh termuat dan bisa masuk ke gambar unduhan.
const wajah = (m) => lap.waitForFunction((m) => document.querySelector('.cast image').href.baseVal.includes(`kakek-${m}`), m);
await wajah('marah'); await wajah('senang');
assert.deepEqual(await lap.evaluate(async () => {
  const { kakek, nenek, kadal, cicak, svgImage } = await import('/art.js'), gagal = [];
  for (const [f, moods] of [[kakek, ['biasa', 'kaget', 'marah', 'senang']], [nenek, ['biasa', 'kaget', 'marah', 'senang']], [kadal, ['biasa', 'kaget', 'marah', 'senang']], [cicak, ['biasa']]]) for (const m of moods) {
    const x = Object.assign(document.createElement('canvas'), { width: 50, height: 60 }).getContext('2d'); x.drawImage(await svgImage(f(m)), 0, 0, 50, 60);
    if (x.getImageData(0, 0, 50, 60).data.filter((v, i) => i % 4 === 3 && v > 200).length < 300) gagal.push(m);
  }
  return gagal;
}), []);
await buka('tebak'); await ada(lap, 'lobby', 'ciprat'); await ada(hp, 'setup', 'tirai');
await hp.waitForTimeout(120); await hp.locator('.setup .lizard').click({ force: true }); await ada(hp, 'setup', 'kadal'); await hp.waitForTimeout(700);
assert.equal(await hp.evaluate(() => document.documentElement.scrollWidth <= screen.width), true, 'kadal membuat halaman melebar');
await hp.click('[data-set=words] [data-v="4"]'); await lap.click('#start');
await both((p) => on(p, 'countdown')); await ada(hp, 'countdown', 'count'); await mulai();
const [a, w] = await role(), kata = await a.textContent('.prompt b');
for (const p of [hp, lap]) assert.equal(await p.locator('.tirai:visible').count(), 0, 'layar gambar tertutup');
await w.fill('#guess', 'zzz'); await w.press('#guess', 'Enter'); await ada(w, 'draw', 'btn red small');
await w.press('#guess', 'a'); assert.equal(await w.inputValue('#guess'), 'a'); assert.ok(await w.evaluate(() => document.activeElement.id === 'guess'));
for (const p of [hp, lap]) assert.deepEqual(await p.evaluate(() => window.gerak.filter(([l, n]) => l === 'draw' && !/btn|handCount|count/.test(n))), [], 'gerak lain di layar gambar');
await w.fill('#guess', kata); await w.press('#guess', 'Enter'); await both((p) => on(p, 'reveal')); await ada(hp, 'reveal', 'sobek');
await hp.waitForTimeout(750); await both((p) => p.screenshot({ path: `${OUT}g-pesta-${p === hp ? 'hp' : 'laptop'}.png` }));
await w.click('#stickers button'); await ada(a, 'reveal', 'paper');
await hp.waitForFunction(() => !document.querySelector('.sobek, .ciprat')); // semua potongan dibersihkan
// Gerak dikurangi: tidak ada satu pun
await lap.emulateMedia({ reducedMotion: 'reduce' }); await lap.evaluate(() => { window.gerak.length = 0; });
await hp.click('#next'); await lap.click('#next'); await on(lap, 'countdown'); await lap.waitForTimeout(1200);
assert.deepEqual(await lap.evaluate(() => window.gerak), []); assert.equal(await lap.locator('.tirai:visible').count(), 0);
assert.equal(await lap.evaluate(() => document.getAnimations().length), 0);
assert.deepEqual(errors, []);
await browser.close();
