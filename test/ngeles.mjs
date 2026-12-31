// Pintu Ngeles: isi soal, rebutan poin, jebakan, dan jawaban yang tidak boleh bocor.
import assert from 'node:assert/strict';
import { OUT, berdua, both, browser, buka, errors, hp, jaringan, lap, on, shot } from './alat.mjs';
import { SOAL, kembar, urai } from '../src/soal.js';

const semua = SOAL.map(urai);
for (const p of semua) {
  assert.ok(p.q && p.why && /^[a-z]+$/.test(p.text + p.trap), 'soal tidak lengkap: ' + p.q);
  assert.equal(p.trap.length, p.text.length, p.q); assert.notEqual(p.trap, p.text, p.q); assert.ok(kembar(p).length >= 2, p.q);
}
assert.equal(new Set(semua.map((p) => p.q)).size, semua.length);

await berdua();
const got = new Map([[hp, []], [lap, []]]);
for (const p of [hp, lap]) { const c = await p.context().newCDPSession(p); await c.send('Network.enable'); c.on('Network.webSocketFrameReceived', ({ response: { payloadData: d } }) => got.get(p).push(d)); }
await hp.screenshot({ path: OUT + 'n0-lobi-hp.png', fullPage: true }); await lap.screenshot({ path: OUT + 'n0-lobi-laptop.png', fullPage: true });
await buka('ngeles'); await hp.click('[data-set=words] [data-v="5"]'); await hp.click('[data-set=dur] [data-v="45"]'); await lap.waitForSelector('[data-set=dur] [data-v="45"][aria-pressed=true]'); await shot('n1-persiapan');
await lap.click('#start');

const tebak = async (p, t) => { await p.fill('#guess', t); await p.press('#guess', 'Enter'); };
const feed = (p, re) => p.waitForFunction((re) => new RegExp(re).test(document.querySelector('#feed').textContent), re);
const chat = async (p, t) => { await p.locator('.chatopen:visible').click(); await p.fill('#chatText', t); await p.press('#chatText', 'Enter'); };
const skor = [0, 0], muncul = new Set();
for (let r = 1; r <= 5; r++) {
  for (const p of [hp, lap]) got.get(p).length = 0;
  await both((p) => on(p, 'countdown')); if (r === 1) { await hp.waitForTimeout(900); await shot('n2-hitung'); };
  await both((p) => on(p, 'draw'));
  const q = await hp.textContent('#question'), p = semua.find((x) => x.q === q);
  assert.equal(await lap.textContent('#question'), q); assert.ok(!muncul.has(q)); muncul.add(q);
  const huruf = await hp.locator('#tiles i').allTextContents();
  assert.deepEqual(await lap.locator('#tiles i').allTextContents(), huruf);
  assert.equal(huruf.length, p.text.length); assert.ok(huruf.some(Boolean) && huruf.filter((h) => !h).length >= 2);
  huruf.forEach((h, i) => h && assert.ok(h === p.text[i] && h === p.trap[i], 'huruf awal membedakan jebakan'));
  const aman = () => { for (const [, list] of got) for (const d of list) if (d !== 'pong') { assert.ok(!d.includes(`"${p.text}"`) && !d.includes(JSON.stringify(p.why)), 'jawaban bocor'); } };
  const [cepat, lain] = r % 2 ? [hp, lap] : [lap, hp], nama = cepat === hp ? 'Sinta' : 'Raka';
  if (r === 1) {
    await tebak(lain, 'zzzz'); await feed(cepat, 'zzzz');
    await tebak(lain, p.trap); await feed(lain, p.trap); await feed(cepat, 'kejebak!');
    assert.ok(!got.get(cepat).some((d) => d.includes(`"${p.trap}"`)), 'jebakan bocor ke lawan');
    await hp.waitForTimeout(700); await shot('n3-kejebak');
    // Jawaban di obrolan ditolak dan tidak sampai ke lawan
    await chat(lain, `kayaknya ${p.text} deh`); await lain.waitForFunction(() => /kolom tebakan/.test(document.querySelector('#chatNote').textContent));
    assert.ok(!got.get(cepat).some((d) => d.includes('kayaknya'))); await lain.click('#chatClose');
    // HP putus lalu tersambung lagi, dan halaman dimuat ulang
    jaringan.cut = true; await jaringan.link.close(); await hp.waitForSelector('#banner:not([hidden])'); jaringan.cut = false; await hp.waitForSelector('#banner', { state: 'hidden' });
    await lap.reload(); await on(lap, 'draw'); await feed(lap, 'zzzz'); assert.equal(await lap.textContent('#question'), q);
    for (const [w, h, n] of [[360, 364, 'keyboard'], [740, 340, 'miring']]) {
      await hp.setViewportSize({ width: w, height: h }); await hp.waitForTimeout(100); await hp.screenshot({ path: `${OUT}n4-${n}.png` });
      const kotak = await hp.evaluate(() => ['.ngeles .top', '#question', '#tiles', '#feed', '#guessForm'].map((s) => { const b = document.querySelector(s).getBoundingClientRect(); return [s, b.top, b.bottom]; }));
      kotak.forEach(([s, a, b], i) => assert.ok(a >= 0 && b <= h && (!i || a >= kotak[i - 1][2] - 1), `${n}: ${s} tertutup ${JSON.stringify(kotak)}`));
    }
    await hp.setViewportSize({ width: 360, height: 664 });
  }
  if (r === 5) { // menyerah perlu keduanya, dan bisa dibatalkan; huruf bantuan muncul di setengah waktu
    const buka = huruf.filter(Boolean).length;
    await hp.click('#giveUp'); await lap.waitForFunction(() => /Nyerah juga/.test(document.querySelector('#giveUp').textContent)); await hp.waitForFunction(() => /Batal/.test(document.querySelector('#giveUp').textContent)); await hp.click('#giveUp'); await lap.waitForFunction(() => document.querySelector('#giveUp').textContent === 'Nyerah');
    await hp.waitForFunction((n) => [...document.querySelectorAll('#tiles i')].filter((i) => i.textContent).length > n, buka, { timeout: 30000 });
    aman(); await hp.click('#giveUp'); await lap.click('#giveUp');
  } else { aman(); await tebak(cepat, ` ${p.text.toUpperCase()} `); }
  await both((x) => on(x, 'reveal')); await hp.waitForTimeout(r === 1 ? 2300 : 200);
  assert.equal(await lap.getAttribute('#answer .kata', 'aria-label'), 'Jawabannya ' + p.text); assert.equal(await hp.textContent('#answer .why'), p.why);
  const v = await hp.textContent('#verdict');
  if (r === 5) assert.match(v, /Pintunya menang/);
  else { assert.ok(v.startsWith(nama + ' menjawab'), v); const n = +/dapat (\d+) poin/.exec(v)[1]; assert.ok(n >= 5 && n <= 10); skor[cepat === hp ? 1 : 0] += n; }
  if (r === 1) { assert.match(v, /Raka sempat kejebak/); await shot('n5-jawaban'); }
  assert.ok(v.includes(`Skor: Raka ${skor[0]}, Sinta ${skor[1]}.`), v);
  await hp.click('#next'); await lap.click('#next');
}
await both((p) => on(p, 'final')); await hp.waitForSelector('#album .answer'); await hp.waitForTimeout(300);
assert.match(await hp.textContent('#finalScore'), /Paling sering kejebak: Raka, 1 kali/); assert.equal(await lap.locator('#album article').count(), 5); assert.equal(await hp.locator('#saveAll').isVisible(), false);
await hp.screenshot({ path: OUT + 'n6-akhir-hp.png', fullPage: true }); await lap.screenshot({ path: OUT + 'n6-akhir-laptop.png', fullPage: true });
await hp.click('#again'); await both((p) => on(p, 'setup')); await hp.click('.setup [data-lobby]'); await both((p) => on(p, 'lobby'));
assert.deepEqual(errors, []);
await browser.close();
