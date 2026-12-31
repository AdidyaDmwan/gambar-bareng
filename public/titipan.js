// Amplop merah di lobi, dan isinya. Hanya muncul di lobi dan selalu boleh diabaikan.
import { denting, jerit } from './bunyi.js';

/** Seberapa sering amplop muncul lagi di perangkat yang sama setelah dibuka: 'harian', 'sekali', atau 'selalu'. */
const SERING = 'harian';
const MUNCUL = 2500;  // jeda setelah lobi terbuka
const BUKA = 1250;    // lama amplop membuka
const LAMA = 2800;    // setelah ini menutup sendiri
const KEBAL = 350;    // ketukan ganda pada amplop tidak langsung menutup isinya
const KUNCI = 'gambreng.titipan';

const hariIni = () => new Date().toLocaleDateString('sv');
function sudah() {
  if (SERING === 'selalu') return false;
  try { const v = localStorage.getItem(KUNCI); return SERING === 'sekali' ? !!v : v === hariIni(); } catch { return false; }
}
const catat = () => { try { localStorage.setItem(KUNCI, hariIni()); } catch { /* mode privat */ } };
const jeda = (ms) => new Promise((ok) => setTimeout(ok, ms));
const diLobi = () => document.body.dataset.screen === 'lobby';

const AMPLOP = `<span class="amplop" aria-hidden="true"><i class="kartu"></i>
  <svg class="badan" viewBox="0 0 120 170"><rect x="3" y="3" width="114" height="164" rx="10" fill="#d2212b" stroke="#2d2d2d" stroke-width="5"/><path d="M14 58v98h92V58" fill="none" stroke="#ffcf4a" stroke-width="3"/><g fill="none" stroke="#ffcf4a" stroke-width="4"><circle cx="60" cy="112" r="24"/><path d="M60 96c9 7 9 25 0 32-9-7-9-25 0-32ZM44 112c7-9 25-9 32 0-7 9-25 9-32 0Z"/></g></svg>
  <svg class="tutup" viewBox="0 0 120 70"><path d="M3 12Q3 3 12 3h96q9 0 9 9v14L60 66 3 26Z" fill="#b3151f" stroke="#2d2d2d" stroke-width="5" stroke-linejoin="round"/><circle cx="60" cy="48" r="13" fill="#ffcf4a" stroke="#2d2d2d" stroke-width="4"/></svg></span>`;

// ---------- suara ----------
// Chrome di HP baru mengizinkan suara setelah layar disentuh, jadi semuanya disiapkan di dalam ketukan pada amplop.
let audio = null;
function siapkanSuara() {
  try {
    audio ??= new AudioContext();
    audio.resume().catch(() => {});
    return [denting, jerit].map((f) => { const s = f(audio.sampleRate), b = audio.createBuffer(1, s.length, audio.sampleRate); b.copyToChannel(s, 0); return b; });
  } catch { return []; } // tanpa suara pun isinya tetap muncul
}
function bunyikan(buffer) {
  if (!buffer) return () => {};
  const src = audio.createBufferSource(), keras = audio.createGain();
  src.buffer = buffer;
  src.connect(keras).connect(audio.destination);
  src.start();
  return () => { keras.gain.setTargetAtTime(0, audio.currentTime, .015); src.stop(audio.currentTime + .1); };
}

// ---------- isi ----------
async function buka(tombol, gambar) {
  const kotak = document.createElement('dialog');
  kotak.className = 'titipan';
  kotak.setAttribute('aria-label', 'Titipan');
  kotak.innerHTML = AMPLOP;
  document.body.append(kotak);
  const [pelan, kencang] = siapkanSuara();
  let hentikan = () => {}, tutup = false;
  const cek = () => { if (!diLobi() || document.hidden) kotak.close(); };
  const layar = new MutationObserver(cek);
  layar.observe(document.body, { attributes: true, attributeFilter: ['data-screen'] });
  document.addEventListener('visibilitychange', cek);
  kotak.addEventListener('close', () => {
    tutup = true;
    hentikan();
    navigator.vibrate?.(0);
    layar.disconnect();
    document.removeEventListener('visibilitychange', cek);
    kotak.remove();
    if (sudah()) tombol.remove(); else tombol.disabled = false;
    setTimeout(() => audio?.suspend().catch(() => {}), 200);
  }, { once: true });
  tombol.disabled = true;
  kotak.showModal();
  hentikan = bunyikan(pelan);

  const [siap] = await Promise.all([gambar.decode().then(() => true, () => false), jeda(BUKA)]);
  if (tutup) return;
  if (!siap) return kotak.close(); // gambarnya gagal dimuat: amplop tetap ada untuk dicoba lagi
  catat();
  hentikan();
  kotak.replaceChildren(gambar);
  kotak.classList.add('isi');
  hentikan = bunyikan(kencang);
  navigator.vibrate?.([350, 60, 200]);
  const mulai = performance.now();
  kotak.addEventListener('pointerdown', () => { if (performance.now() - mulai > KEBAL) kotak.close(); });
  await jeda(LAMA);
  if (!tutup) kotak.close();
}

// ---------- amplop di lobi ----------
async function taruh() {
  if (sudah()) return;
  await jeda(MUNCUL);
  const gambar = new Image();
  gambar.alt = '';
  gambar.src = '/titipan.webp';
  const tombol = document.createElement('button');
  tombol.className = 'gantungan';
  tombol.setAttribute('aria-label', 'Buat kamu! Buka amplop');
  tombol.innerHTML = AMPLOP + '<b aria-hidden="true">Buat kamu!</b>';
  tombol.onclick = () => buka(tombol, gambar);
  document.querySelector('.lobby .scene').append(tombol);
}
taruh();
