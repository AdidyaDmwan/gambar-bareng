// Lanjut Gambar: satu kertas, bergantian meneruskan.
import assert from 'node:assert/strict';
import { OUT, berdua, both, browser, buka, errors, hp, jaringan, lap, line, mulai, on, ring, role, same, shot } from './alat.mjs';

await berdua();
await buka('lanjut'); await hp.click('[data-set=rounds] [data-v="2"]'); await hp.click('[data-set=dur] [data-v="30"]'); await lap.waitForSelector('[data-v="30"][aria-pressed=true]'); await shot('l1-persiapan');
await lap.click('#start'); await both((p) => on(p, 'countdown')); await shot('l2-hitung');
for (let r = 1; r <= 4; r++) {
  await mulai();
  const [a, w] = await role();
  assert.equal(await a.locator('#clear').isVisible(), false);
  await a.keyboard.press('z'); await a.click('#undo'); // tidak boleh menghapus giliran sebelumnya
  await same(a, '#mine', w, '#mine', 'undo menghapus gambar orang lain');
  await a.click(`[data-c="${r + 2}"]`); await line(a, ring(.2 * r, .5, .15)); await line(a, [[.1, .1 * r], [.9, .1 * r]]); await line(a, [[.1, .9], [.9, .9]]); await a.click('#undo');
  await line(w, [[.1, .1], [.9, .9]]);
  await same(a, '#mine', w, '#mine', 'kertas berbeda di giliran ' + r);
  assert.equal(await a.evaluate(() => { const d = document.querySelector('#mine').getContext('2d').getImageData(500, 900, 1, 1).data; return d[0] + d[1] + d[2]; }), 765);
  if (r === 2) { await shot('l3-main'); await a.reload(); await mulai(); await same(a, '#mine', w, '#mine', 'beda setelah dimuat ulang'); await a.click('#undo'); await same(a, '#mine', w, '#mine', 'undo setelah dimuat ulang'); }
  if (r === 3) { // waktu habis saat masih menggambar
    const b = await a.locator('#mine').boundingBox(); await a.waitForFunction(() => document.querySelector('#clock').textContent === '0:01', null, { timeout: 40000 });
    await a.mouse.move(b.x + 20, b.y + 20); await a.mouse.down(); await a.mouse.move(b.x + 200, b.y + 60, { steps: 5 }); await a.waitForSelector('#handoff:not([hidden])'); await a.mouse.up(); await shot('l4-ganti');
  } else { await a.click('#done'); if (r < 4) await both((p) => p.waitForSelector('#handoff:not([hidden])')); }
}
await both((p) => on(p, 'final')); await hp.waitForTimeout(500); await shot('l5-akhir'); await hp.screenshot({ path: OUT + 'l5-panjang-hp.png', fullPage: true });
assert.equal(await hp.locator('.shots .paper').count(), 4);
{ const [d] = await Promise.all([hp.waitForEvent('download'), hp.click('#saveAll')]); await d.saveAs(OUT + 'lanjut.png'); }
await lap.click('#again'); await both((p) => on(p, 'setup'));
assert.equal(await lap.textContent('#gameName'), 'Lanjut Gambar');
assert.deepEqual(errors, []);
await browser.close();
