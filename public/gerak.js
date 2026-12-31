// Semua gerak tambahan Yuzui, ditulis sendiri tanpa pustaka. Hanya transform dan opacity yang dianimasikan supaya ringan di HP.
// Layar menggambar dan menebak sengaja tenang: tidak ada yang bergerak di atas kertas atau kolom tebakan.
import { ekspresi } from './art.js';

const tenang = matchMedia('(prefers-reduced-motion: reduce)');
const diam = () => tenang.matches || document.hidden;
const layar = () => document.body.dataset.screen;
const $$ = (s) => [...document.querySelectorAll(s)];
const LENTUR = 'cubic-bezier(.2, 1.7, .4, 1)';
const main = (el, frames, opt) => (el && !diam() ? el.animate(frames, opt) : null);
const buat = (className) => { const el = document.createElement('div'); el.className = className; el.setAttribute('aria-hidden', 'true'); return el; };
const sampai = (el, anim) => { if (!anim) return el.remove(); anim.onfinish = anim.oncancel = () => el.remove(); };

// ---------- ganti layar: TV tabung dinyalakan ----------
const tirai = [buat('tirai atas'), buat('tirai bawah')], garis = buat('tirai garis');
for (const t of [...tirai, garis]) t.hidden = true;
document.body.append(...tirai, garis);
function nyala() {
  if (diam()) return;
  for (const t of [...tirai, garis]) { t.hidden = false; for (const a of t.getAnimations()) a.cancel(); }
  const selesai = (t) => (a) => { a.onfinish = () => (t.hidden = true); };
  for (const t of tirai) selesai(t)(t.animate([{ transform: 'none' }, { transform: 'none', offset: .35, easing: 'cubic-bezier(.6, 0, .3, 1)' }, { transform: 'scaleY(0)' }], { duration: 420 }));
  selesai(garis)(garis.animate([{ transform: 'scaleX(0)' }, { transform: 'none', offset: .35 }, { transform: 'none', opacity: 0 }], { duration: 420 }));
}
let dulu = layar();
new MutationObserver(() => {
  const kini = layar();
  if (kini === dulu) return;
  // Waktu sudah berjalan saat layar gambar muncul, jadi layar itu tidak pernah ditutupi.
  if (kini !== 'draw' && dulu !== 'memuat') nyala();
  if (dulu === 'memuat') main(document.querySelector('.scene'), [{ transform: 'scale(1, .02)' }, { transform: 'scale(1, .02)', offset: .25 }, { transform: 'none' }], { duration: 520, easing: 'ease-out' });
  dulu = kini;
}).observe(document.body, { attributes: true, attributeFilter: ['data-screen'] });

// ---------- mata mengikuti kursor atau jari, dan berkedip ----------
const MATA = '.lobby .art, .setup .art, .final > .lizard .art';
let titik = null, antre = 0;
function lirik() {
  antre = 0;
  if (layar() === 'draw') return;
  const semua = $$(MATA).filter((a) => a.querySelector('.pupil')).map((a) => [a, a.getBoundingClientRect()]);
  for (const [a, r] of semua) {
    if (!r.width || r.bottom < 0 || r.top > innerHeight) continue;
    const x = titik ? titik[0] - r.left - r.width / 2 : 0, y = titik ? titik[1] - r.top - r.height / 3 : 0, d = Math.max(60, Math.hypot(x, y));
    a.style.setProperty('--lx', `${((x / d) * 4).toFixed(1)}px`); a.style.setProperty('--ly', `${((y / d) * 4).toFixed(1)}px`);
  }
}
const lihat = (p) => { titik = p; if (!diam()) antre ||= requestAnimationFrame(lirik); };
let lupa = 0;
addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && layar() !== 'draw') lihat([e.clientX, e.clientY]); }, { passive: true });
setInterval(() => {
  if (diam() || layar() === 'draw') return;
  const a = $$(MATA).filter((x) => x.querySelector('.pupil')), pilih = a[Math.floor(Math.random() * a.length)];
  if (!pilih) return;
  pilih.classList.add('kedip'); setTimeout(() => pilih.classList.remove('kedip'), 150);
}, 1700);

// ---------- umpan balik tekan ----------
const WARNA = ['#ffdc3d', '#f5a623', '#d23424', '#c3dc55', '#f7afd3'];
/** Cipratan tinta kecil di titik yang ditekan. */
function ciprat(x, y) {
  if (diam()) return;
  for (let i = 0; i < 6; i++) {
    const el = buat('ciprat'), putar = `translate(${x}px, ${y}px) rotate(${i * 60 + 15}deg)`;
    document.body.append(el);
    sampai(el, el.animate([{ transform: `${putar} translateX(14px) scaleX(.3)` }, { transform: `${putar} translateX(34px)`, offset: .5 }, { transform: `${putar} translateX(46px) scaleX(0)` }], { duration: 320, easing: 'ease-out' }));
  }
}
addEventListener('pointerdown', (e) => {
  if (layar() === 'draw') return;
  if (e.pointerType !== 'mouse') { lihat([e.clientX, e.clientY]); clearTimeout(lupa); lupa = setTimeout(() => lihat(null), 1500); }
  const b = e.target.closest?.('.btn, .game, .avatar, .pick button');
  if (b && !b.disabled && !b.closest('dialog')) ciprat(e.clientX, e.clientY);
}, { passive: true });

// Tokoh yang diketuk melompat. Kadal penakut lari keluar, lalu mengintip lagi.
addEventListener('click', (e) => {
  const kadal = e.target.closest?.('.setup .lizard, .final > .lizard, .soon > div'), tokoh = e.target.closest?.('.cast > div, .seat .art');
  if (kadal) { ekspresi(kadal.firstElementChild, 'kaget', 1700); main(kadal.firstElementChild, [
    { transform: 'none' }, { transform: 'scale(1.2, .7)', offset: .1 }, { transform: 'translateY(-30%) scale(.8, 1.25)', offset: .22 },
    { transform: 'translateX(120vw) rotate(20deg)', offset: .45 }, { transform: 'translateX(120vw)', offset: .7 }, { transform: 'translateX(24px) rotate(-8deg)', offset: .88 }, { transform: 'none' },
  ], { duration: 1900, easing: 'ease-in-out' }); }
  else if (tokoh) { const art = tokoh.closest('.art') ?? tokoh.querySelector('.art'); if (art) ekspresi(art, art.matches('.kakek') ? 'marah' : 'kaget'); main(tokoh.closest('.cast > div')?.firstElementChild ?? tokoh, [
    { transform: 'none' }, { transform: 'translateY(6%) scale(1.14, .82)', offset: .2 }, { transform: 'translateY(-20%) scale(.9, 1.14) rotate(-4deg)', offset: .5 }, { transform: 'translateY(4%) scale(1.1, .9)', offset: .8 }, { transform: 'none' },
  ], { duration: 520, easing: 'ease-out' }); }
});

// ---------- kartu permainan masuk saat digulir ----------
const intip = new IntersectionObserver((list) => {
  for (const { target, isIntersecting } of list) if (isIntersecting) {
    intip.unobserve(target);
    const i = [...target.parentNode.children].indexOf(target);
    main(target, [{ transform: `translateY(56px) rotate(${i % 2 ? 4 : -4}deg)` }, { transform: 'none' }], { duration: 480, delay: (i % 4) * 60, easing: LENTUR, fill: 'backwards' });
  }
});
for (const el of $$('.game, .soon')) intip.observe(el);

// ---------- dipanggil permainan ----------
/** Angka hitung mundur menghentak setiap detik. */
export const hentak = (el) => main(el, [{ transform: 'scale(1.7)' }, { transform: 'none' }], { duration: 300, easing: LENTUR });
/** Tebakan meleset: hanya tombolnya yang menggeleng, supaya kolom ketik tetap diam. */
export const geleng = (el) => main(el, [0, -6, 6, -4, 4, 0].map((x) => ({ transform: `translateX(${x}px)` })), { duration: 320 });
/** Stiker baru: kertasnya terhentak ke arah stiker. */
export const tempel = (el) => main(el, [{ transform: 'scale(1.06) rotate(1.5deg)' }, { transform: 'scale(.98) rotate(-1deg)', offset: .5 }, { transform: 'none' }], { duration: 340, easing: 'ease-out' });
/** Potongan kertas dan krayon beterbangan saat ada yang benar atau permainan selesai. */
export function pesta() {
  if (diam()) return;
  for (let i = 0; i < 22; i++) {
    const el = buat('sobek'), kiri = i % 2, x = kiri ? -20 : innerWidth + 20, y = innerHeight * .7;
    const dx = (kiri ? 1 : -1) * innerWidth * (.12 + Math.random() * .4), naik = innerHeight * (.3 + Math.random() * .35), r = (Math.random() - .5) * 900;
    el.style.background = WARNA[i % WARNA.length];
    if (i % 3 === 0) el.classList.add('krayon');
    document.body.append(el);
    sampai(el, el.animate([
      { transform: `translate(${x}px, ${y}px)`, easing: 'cubic-bezier(.1, .7, .4, 1)' },
      { transform: `translate(${x + dx}px, ${y - naik}px) rotate(${r / 2}deg)`, offset: .45, easing: 'cubic-bezier(.5, 0, .9, .6)' },
      { transform: `translate(${x + dx * 1.3}px, ${innerHeight + 40}px) rotate(${r}deg)` },
    ], { duration: 1300 + Math.random() * 500, delay: 250 + Math.random() * 150, fill: 'backwards' }));
  }
}
