// Tebak Gambar: kata rahasia, tebakan, bantuan huruf, skor.
import assert from 'node:assert/strict';
import { OUT, berdua, both, browser, buka, errors, hp, jaringan, lap, line, mulai, on, ring, role, same, shot } from './alat.mjs';

await berdua();
// Semua yang diterima kedua browser, untuk memastikan kata rahasia tidak bocor
const got = new Map([[hp, []], [lap, []]]);
for (const p of [hp, lap]) { const c = await p.context().newCDPSession(p); await c.send('Network.enable'); c.on('Network.webSocketFrameReceived', ({ response: { payloadData: d } }) => got.get(p).push(d)); }

await shot('t0-lobi'); await lap.screenshot({ path: OUT + 't0-panjang-laptop.png', fullPage: true }); await hp.screenshot({ path: OUT + 't0-panjang-hp.png', fullPage: true });
await buka('tebak'); await hp.click('[data-set=words] [data-v="4"]'); await hp.click('[data-set=dur] [data-v="60"]'); await hp.click('[data-set=cat] [data-v=hewan]');
await lap.waitForSelector('[data-set=cat] [data-v=hewan][aria-pressed=true]'); await shot('t1-persiapan');
await lap.click('#start');
let dulu = null;
for (let r = 1; r <= 4; r++) {
  await both((p) => on(p, 'countdown'));
  const [a, w] = await role(), name = a === hp ? 'Sinta' : 'Raka';
  assert.notEqual(a, dulu, 'penggambar harus bergantian'); dulu = a;
  for (const p of [hp, lap]) got.get(p).length = 0;
  if (r === 1) {
    assert.equal(await w.locator('#swap').isVisible(), false); await hp.waitForTimeout(900); await shot('t2-hitung');
    const lama = await a.textContent('.bigprompt'); await a.click('#swap'); await a.waitForFunction((t) => document.querySelector('.bigprompt').textContent !== t, lama); await a.waitForSelector('#swap', { state: 'hidden' });
  }
  await mulai();
  const kata = await a.textContent('.prompt b');
  assert.equal(await w.locator('.prompt .mask i').count(), kata.replace(/ /g, '').length);
  await line(a, ring(.5, .5, .3)); await line(w, [[.1, .1], [.9, .9]]); // goresan penebak harus diabaikan
  await same(a, '#mine', w, '#mine', 'penebak melihat gambar yang berbeda');
  const tebak = async (t) => { await w.fill('#guess', t); await w.press('#guess', 'Enter'); };
  await tebak('zzz'); await a.waitForSelector('.feed .salah');
  if (kata.length > 3) { await tebak(kata + 'x'); await a.waitForSelector('.feed .hampir'); }
  if (r === 1) {
    await w.press('#guess', 'z'); assert.equal(await w.inputValue('#guess'), 'z'); await shot('t3-main');
    jaringan.cut = true; await jaringan.link.close(); await hp.waitForSelector('#banner:not([hidden])'); jaringan.cut = false; await hp.waitForSelector('#banner', { state: 'hidden' });
    await same(a, '#mine', w, '#mine', 'beda setelah sambungan putus');
    await w.reload(); await mulai(); await same(a, '#mine', w, '#mine', 'beda setelah penebak memuat ulang');
  }
  if (r <= 2) await shot('t4-main' + r);
  if (w === hp && r <= 2) { await hp.setViewportSize({ width: 360, height: 364 }); await hp.screenshot({ path: OUT + 't5-keyboard.png' }); assert.ok(await hp.evaluate(() => document.querySelector('#guess').getBoundingClientRect().bottom <= innerHeight)); await hp.setViewportSize({ width: 360, height: 330 }); await hp.screenshot({ path: OUT + 't5-keyboard-pendek.png' }); await hp.setViewportSize({ width: 740, height: 340 }); await hp.screenshot({ path: OUT + 't5-miring.png' }); await hp.setViewportSize({ width: 360, height: 664 }); }
  if (r === 3) { await w.waitForFunction(() => [...document.querySelectorAll('.prompt .mask i')].some((i) => i.textContent && i.textContent !== '-'), null, { timeout: 40000 }); }
  const bocor = got.get(w).filter((d) => d !== 'pong' && d.toLowerCase().includes(`"${kata.toLowerCase()}"`)); assert.deepEqual(bocor, [], 'kata rahasia bocor');
  if (r === 4) { await w.click('#giveUp'); await w.click('#giveUp'); } else await tebak(' ' + kata.toUpperCase().replace(/-/g, ' '));
  await both((p) => on(p, 'reveal')); await w.waitForTimeout(300);
  assert.equal(await w.textContent('.reveal [data-prompt]'), kata);
  assert.match(await w.textContent('#verdict'), r === 4 ? /Tidak tertebak/ : /menebak dalam/);
  assert.equal(await w.locator('#revealPair .paper').count(), 1); assert.equal(await w.textContent('#revealPair figcaption'), name);
  await w.click('#stickers button'); if (r === 1) { await w.waitForTimeout(300); await shot('t6-hasil'); }
  await hp.click('#next'); await lap.click('#next');
}
await both((p) => on(p, 'final')); await hp.waitForTimeout(500); await shot('t7-akhir');
assert.equal(await hp.locator('.shots .paper').count(), 4);
{ const [d] = await Promise.all([lap.waitForEvent('download'), lap.click('#saveAll')]); await d.saveAs(OUT + 'tebak-semua.png'); }
await hp.click('.final [data-lobby]'); await both((p) => on(p, 'lobby'));
assert.deepEqual(errors, []);
await browser.close();
