// Lobi, mode kejutan, main lagi, dan kembali ke lobi.
import assert from 'node:assert/strict';
import { browser, door, errors, hint, hp, lap, line, masuk, on, ring, shot } from './alat.mjs';

for (const p of [hp, lap]) await masuk(p);
await lap.fill('#name', 'Raka'); await lap.click('#create'); await on(lap, 'lobby');
const code = await lap.textContent('#roomCode');
await hint(lap, 'Bagikan kode');
await hp.fill('#name', 'Sinta'); await hp.fill('#code', code); await hp.click('#joinForm .btn'); await on(hp, 'lobby');

// Lobi: pintu terkunci tidak bisa dimasuki, pintu terbuka perlu dua orang
await door(lap, 'foto'); await door(hp, 'foto'); await hint(hp, 'dikunci'); await hint(lap, 'dikunci'); await hp.waitForTimeout(200);
assert.equal(await lap.evaluate(() => document.body.dataset.screen), 'lobby');
await door(hp, 'foto'); await door(lap, 'gambar'); await hint(hp, 'Raka mengajakmu ke Gambar Bareng'); await hp.waitForTimeout(700); await shot('2-lobi-ajakan');
await lap.reload(); await on(lap, 'lobby'); await hint(hp, 'mengajakmu'); // pilihan tetap ada setelah dimuat ulang
await door(hp, 'gambar'); await on(hp, 'setup'); await on(lap, 'setup');
await hp.click('.setup [data-lobby]'); await on(lap, 'lobby'); await hint(lap, 'pintu yang sama');
await door(lap, 'gambar'); await door(hp, 'gambar'); await on(hp, 'setup'); await on(lap, 'setup');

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
assert.equal(await lap.textContent('#roomCode'), code); assert.equal(await lap.locator('.door.visited').count(), 0);
assert.deepEqual(errors, []);
await browser.close();
