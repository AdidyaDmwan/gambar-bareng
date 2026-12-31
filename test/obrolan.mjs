// Obrolan: chat teks, voice note, pesan belum dibaca, dan kata rahasia yang tidak boleh bocor.
import assert from 'node:assert/strict';
import { OUT, URL_, berdua, both, browser, buka, errors, hp, jaringan, lap, line, mulai, on, open, ring, role, same, shot } from './alat.mjs';
import { memuat } from '../src/words.js';

for (const [pesan, kata, ya] of [['itu api', ['api'], true], ['sapi rapi', ['api'], false], ['kura kura!', ['kura-kura'], true], ['ku-cing', ['kucing'], true], ['kucingnya lucu', ['kucing'], true], ['jangan', ['tangan'], false], ['naik motor', ['sepeda motor', 'motor'], true], ['b i s', ['bus', 'bis'], true]]) assert.equal(memuat(pesan, kata), ya, pesan);

const tulis = async (p, t) => { await p.fill('#chatText', t); await p.press('#chatText', 'Enter'); };
const buat = (p) => p.locator('.chatopen:visible').click();
const tutup = (p) => p.click('#chatClose');
const ada = (p, t) => p.waitForFunction((t) => [...document.querySelectorAll('.msg:not(.wait)')].some((m) => m.textContent.includes(t)), t);
const lencana = (p, n) => p.waitForFunction((n) => [...document.querySelectorAll('.unread')].every((b) => (b.hidden ? 0 : +b.textContent) === n), n);
const rekam = async (p, ms) => { await p.click('#recStart'); await p.waitForSelector('#recBar:not([hidden])'); await p.waitForTimeout(ms); };
const suara = (p, n) => p.waitForFunction((n) => document.querySelectorAll('.msg:not(.wait) .vn').length === n, n);
const putar = async (p) => { await p.locator('.vn button').last().click(); await p.waitForSelector('.vn button[data-run=true]'); await p.waitForFunction(() => +/[\d.]+/.exec([...document.querySelectorAll('.vn i')].at(-1).style.transform)[0] > 0); };

await berdua();
assert.equal(await lap.locator('.chatopen:visible').count(), 1);
await buat(lap); await tulis(lap, 'Halo <b>Sinta</b>'); await ada(lap, '<b>Sinta</b>');
await hp.waitForSelector('#chatToast:not([hidden])'); await lencana(hp, 1); await shot('o1-lobi');
await hp.reload(); await lencana(hp, 1); // masih belum dibaca setelah dimuat ulang
await buat(hp); await ada(hp, 'Raka'); await lencana(hp, 0); await hp.reload(); await lencana(hp, 0); await buat(hp);
await tulis(hp, 'Halo juga! '.repeat(12)); await ada(lap, 'Halo juga!');

// Voice note dari HP, diputar di laptop
await rekam(hp, 2300); await hp.screenshot({ path: OUT + 'o2-rekam-hp.png' }); await hp.click('#recSend'); await suara(hp, 1); await suara(lap, 1); await putar(lap); await shot('o3-suara');
assert.match(await lap.textContent('.vn b'), /0:0/);
await rekam(lap, 700); await lap.click('#recCancel'); await lap.waitForTimeout(300); assert.equal(await lap.locator('.vn').count(), 1); // dibatalkan
// Pesan yang ditulis saat putus tetap sampai, sekali saja
jaringan.cut = true; await jaringan.link.close(); await hp.waitForSelector('#banner:not([hidden])'); await tulis(hp, 'pesan saat putus'); await hp.waitForSelector('.msg.wait'); jaringan.cut = false;
await ada(lap, 'pesan saat putus'); assert.equal(await lap.locator('.msg', { hasText: 'pesan saat putus' }).count(), 1);
// Mikrofon ditolak
await lap.evaluate(() => { navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('', 'NotAllowedError')); }); await lap.click('#recStart'); await lap.waitForFunction(() => /belum diizinkan/.test(document.querySelector('#chatNote').textContent)); await lap.reload(); await on(lap, 'lobby');

// Orang yang belum masuk, atau bukan pemain room ini, tidak bisa mengambil atau mengirim suara
const kode = await hp.textContent('#roomCode'), id = await hp.locator('.msg:has(.vn)').getAttribute('data-id');
const asing = await open({}); await asing.goto(URL_); assert.equal(await asing.evaluate((u) => fetch(u).then((r) => r.status), `/api/suara/${kode}/${id}`), 401); await asing.context().close();
assert.equal(await lap.evaluate((u) => fetch(u, { method: 'POST', body: 'x', headers: { 'Content-Type': 'audio/webm', 'X-Pemain': 'asing', 'X-Detik': '1' } }).then((r) => r.status), `/api/suara/${kode}/palsu-12345`), 404);

// Tebak Gambar: kata rahasia tidak lolos, suara penggambar menunggu
await tutup(hp); await buka('tebak'); await hp.click('[data-set=words] [data-v="4"]'); await lap.click('#start'); await both((p) => on(p, 'countdown')); await mulai();
const [a, w] = await role(), kata = await a.textContent('.prompt b');
await buat(a); await tulis(a, `gampang, ${kata.toUpperCase()} tuh`); await a.waitForFunction(() => /kata rahasianya/.test(document.querySelector('#chatNote').textContent)); assert.match(await a.inputValue('#chatText'), /gampang/);
await tulis(a, 'zebe zebe ayo tebak'); await ada(a, 'zebe'); await w.waitForSelector('#chatToast:not([hidden])'); await shot('o4-tebak');
await rekam(a, 1200); await a.click('#recSend'); await a.waitForFunction(() => /setelah kata ini/.test(document.querySelector('.msg.wait')?.textContent)); await a.screenshot({ path: OUT + 'o5-menunggu.png' });
assert.equal(await a.evaluate(({ kode }) => fetch(`/api/suara/${kode}/langsung-123`, { method: 'POST', body: 'x', headers: { 'Content-Type': 'audio/webm', 'X-Pemain': localStorage.getItem('gambreng.pid'), 'X-Detik': '1' } }).then((r) => r.status), { kode }), 409);
await tutup(a); await line(a, ring(.5, .5, .3)); await same(a, '#mine', w, '#mine', 'gambar tidak sama setelah chat ditutup');
await buat(w); assert.ok(!(await w.textContent('#chatLog')).toLowerCase().includes(kata.toLowerCase())); assert.equal(await w.locator('.vn').count(), 1);
await lap.waitForTimeout(200); await shot('o6-tebak-terbuka');
if (w !== hp) await buat(hp); await hp.setViewportSize({ width: 360, height: 364 }); await hp.waitForTimeout(150); await hp.screenshot({ path: OUT + 'o7-keyboard.png' }); { const b = await hp.locator('#chatForm').boundingBox(); assert.ok(b.y + b.height <= 364); } assert.ok(await hp.evaluate(() => { const l = document.querySelector('#chatLog'); return l.scrollHeight - l.scrollTop - l.clientHeight < 3; }), 'pesan terakhir tertutup keyboard'); await tutup(hp); await hp.setViewportSize({ width: 360, height: 664 });
if (w === lap) await tutup(lap);
await w.click('#giveUp'); await w.click('#giveUp'); await both((p) => on(p, 'reveal'));
await buat(w); await suara(w, 2); await putar(w); await shot('o8-hasil');
// Dua penolakan yang sengaja dipicu di atas: pemain asing (404) dan suara penggambar (409)
assert.deepEqual(errors.map((e) => /status of (\d+)/.exec(e)?.[1] ?? e), ['404', '409']);
await browser.close();
