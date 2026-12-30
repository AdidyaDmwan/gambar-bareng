// Lobi, mode kejutan, main lagi, dan kembali ke lobi.
import assert from 'node:assert/strict';
import { OUT, browser, errors, gabung, hint, hp, lap, line, main, masuk, on, ring, shot } from './alat.mjs';

// Koneksi lambat: tombol tidak boleh bisa ditekan sebelum kodenya siap
await lap.route('**/app.js', async (r) => { await new Promise((ok) => setTimeout(ok, 1500)); await r.continue(); });
for (const p of [hp, lap]) await masuk(p);
assert.doesNotMatch(await lap.textContent('body'), /photobooth|truth or dare|kenangan|kerja sama/i);
await shot('1-lobi-kosong');
// Menekan main tanpa room: isi nama, room dibuat, lalu menunggu teman
await main(lap); await lap.fill('#name', 'Raka'); await lap.click('#profileBox .btn.red'); await hint(lap, 'Kirim kode');
const code = await lap.textContent('#roomCode');
await gabung(hp, 'Sinta', 'ZZZZ'); await hp.waitForFunction(() => /tidak ada/.test(document.querySelector('#joinError').textContent));
await hp.fill('#code', code); await gabung(hp, 'Sinta', code); await hint(hp, 'Raka mengajakmu'); await hint(lap, 'Menunggu Sinta');
await hp.waitForTimeout(3000); await shot('2-lobi-ajakan'); await hp.screenshot({ path: OUT + '2-lobi-panjang-hp.png', fullPage: true }); await lap.screenshot({ path: OUT + '2-lobi-panjang-laptop.png', fullPage: true });
await lap.reload(); await hint(lap, 'Menunggu Sinta'); await hint(hp, 'mengajakmu'); // pilihan tetap ada setelah dimuat ulang
await main(lap); await hint(hp, 'Mulai main'); await main(lap); // batal, lalu mengajak lagi
await hint(hp, 'mengajakmu'); await main(hp); await on(hp, 'setup'); await on(lap, 'setup');
await hp.click('.setup [data-lobby]'); await on(lap, 'lobby'); await hint(lap, 'Mulai main');
await hp.click('.game[data-play=tebak]'); await main(lap); await hint(lap, 'Sinta mengajakmu main Tebak'); await hint(hp, 'Raka mengajakmu main Gambar'); await main(hp); // beda pilihan, lalu sepakat
 await on(hp, 'setup'); await on(lap, 'setup');

// Mode kejutan: goresan tidak bocor sebelum waktunya
await lap.click('[data-v="true"]'); await lap.waitForTimeout(200);
const got = [];
const cdp = await lap.context().newCDPSession(lap); await cdp.send('Network.enable'); cdp.on('Network.webSocketFrameReceived', ({ response: { payloadData: d } }) => d !== 'pong' && got.push(JSON.parse(d).t));
await lap.click('#start'); await on(hp, 'draw'); await on(lap, 'draw');
got.length = 0; await line(hp, ring(.5, .5, .3)); await lap.waitForTimeout(300);
assert.ok(got.includes('busy') && !got.some((t) => ['s', 'e', 'op', 'draw'].includes(t)), 'mode kejutan bocor: ' + got); await shot('7-kejutan');
await hp.click('#done'); await lap.click('#done'); await on(lap, 'reveal'); await lap.waitForTimeout(300);
for (const r of [1, 2, 3]) {
  if (r > 1) { await on(hp, 'draw'); await on(lap, 'draw'); await hp.click('#done'); await lap.click('#done'); }
  await on(hp, 'reveal'); await on(lap, 'reveal'); await hp.click('#next'); await lap.click('#next');
}
await on(hp, 'final'); await lap.click('#again'); await on(hp, 'setup'); await on(lap, 'setup'); await hp.click('.setup [data-lobby]'); await on(hp, 'lobby'); await on(lap, 'lobby');
assert.equal(await lap.textContent('#roomCode'), code); await hint(lap, 'Mulai main');
await hp.click('[data-leave]'); await hp.waitForSelector('#noRoom:not([hidden])');
assert.deepEqual(errors, []);
await browser.close();
