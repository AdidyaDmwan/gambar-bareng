// Satu permainan penuh: kunci pintu, room, tiga ronde, sambung ulang, waktu habis, unduhan.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { OUT, URL_, browser, errors, gabung, hp, jaringan, lap, line, main, masuk, on, open, ring, same, sandi, shot } from './alat.mjs';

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
  await on(p, 'lobby');
}
await lap.click('#create'); await lap.fill('#name', 'Raka'); await lap.click('#profileBox .btn.red'); await lap.waitForSelector('#inRoom:not([hidden])');
const code = await lap.textContent('#roomCode');
await hp.goto(`${URL_}/?room=${code}`); 
await shot('1-depan');
await gabung(hp, 'Sinta', code); await hp.waitForSelector('#inRoom:not([hidden])');
await hp.waitForTimeout(300); await shot('2-lobi');

// Gambar sendiri sebagai karakter, terlihat oleh keduanya
await hp.click('#openProfile');
await hp.setInputFiles('#faceFile', { name: 'bukan.png', mimeType: 'image/png', buffer: Buffer.from('rusak') });
await hp.waitForSelector('#faceError:not(:empty)');
await hp.setInputFiles('#faceFile', OUT + '1-depan-laptop.png');
for (const p of [hp, lap]) await p.waitForSelector('.lobby [data-seat="1"] img.own');
assert.equal(await lap.locator('.lobby [data-seat="0"] img.own').count(), 0);
await hp.reload(); await on(hp, 'lobby'); await hp.waitForSelector('.lobby [data-seat="1"] img.own'); await shot('2b-gambar-sendiri');
await hp.click('#openProfile'); await hp.click('#faceReset'); await hp.fill('#name', 'Sinta B'); await hp.click('#profileBox .btn.red'); await lap.waitForFunction(() => /Sinta B/.test(document.querySelector('.lobby [data-seat="1"]').textContent)); await lap.waitForSelector('.lobby [data-seat="1"] svg');

// Orang ketiga ditolak
const third = await open(); await masuk(third); await gabung(third, 'Tamu', code);
await third.waitForFunction(() => /dua orang/.test(document.querySelector('#joinError').textContent)); await third.context().close();

await main(lap); await hp.waitForSelector('.feature.called'); await main(hp); await on(hp, 'setup'); await on(lap, 'setup');
await hp.click('[data-v="60"]'); await hp.click('summary'); await hp.fill('.secret', 'Raka dikejar panci'); await hp.click('#saveSecrets');
await lap.waitForFunction(() => /menitip 1/.test(document.querySelector('.setup [data-seat="1"]').textContent));
await hp.waitForTimeout(300); await shot('2c-persiapan');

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
    jaringan.cut = true; await jaringan.link.close(); await hp.waitForSelector('#banner:not([hidden])');
    await line(hp, [[.1, .1], [.3, .15]]);
    jaringan.cut = false; await hp.waitForSelector('#banner', { state: 'hidden' });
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

await hp.click('.final [data-lobby]'); await on(hp, 'lobby'); await on(lap, 'lobby');
assert.equal(await lap.textContent('#roomCode'), code);
assert.deepEqual(errors, []);
await browser.close();
