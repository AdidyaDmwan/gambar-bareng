// Suara dihitung sendiri dari rumus, bukan rekaman. Setiap fungsi mengembalikan sampel mono.
/** Batas puncak suara (1 = maksimum perangkat). Jangan dinaikkan: pemain bisa memakai earphone. */
export const PUNCAK = 0.7;
const TAU = Math.PI * 2;
/** Penyaring pita sederhana, dipakai sebagai rongga mulut. */
function pita(rate, f, q) {
  const w = TAU * f / rate, a = Math.sin(w) / (2 * q), n = 1 + a, b0 = a / n, a1 = -2 * Math.cos(w) / n, a2 = (1 - a) / n;
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  return (x) => { const y = b0 * (x - x2) - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; return y; };
}
function ratakan(s, puncak) {
  let m = 0;
  for (const v of s) m = Math.max(m, Math.abs(v));
  return s.map((v) => v / m * puncak);
}
/** Jeritan 1,3 detik: hentakan rendah, suara serak yang melengking, dan nada sumbang. */
export function jerit(rate) {
  const s = new Float32Array(Math.round(rate * 1.3)), mulut = [pita(rate, 1150, 3), pita(rate, 2500, 4), pita(rate, 3700, 5)];
  const fase = [0, .3, .6, .8, .1], beda = [1, 1.013, .985, 1.06, .5];
  let geram = 0, sub = 0, goyang = 0;
  for (let i = 0; i < s.length; i++) {
    const t = i / rate, acak = Math.random() * 2 - 1;
    goyang += (acak * .5 - goyang) * .004;
    const f = (560 + 620 * (1 - Math.exp(-t * 22)) - 330 * Math.max(0, t - .55)) * (1 + .035 * Math.sin(TAU * 11 * t) + goyang);
    let gergaji = 0;
    for (let k = 0; k < 5; k++) { fase[k] = (fase[k] + f * beda[k] / rate) % 1; gergaji += fase[k] * 2 - 1; }
    const serak = .62 + .38 * Math.sin(TAU * 73 * t + 2 * Math.sin(TAU * 31 * t)), napas = gergaji * .4 * serak + acak * .5;
    const teriak = mulut[0](napas) * 1.5 + mulut[1](napas) * 1.8 + mulut[2](napas) * 1.1;
    const sumbang = Math.sin(TAU * 1481 * t) + Math.sin(TAU * 1567 * t) + Math.sin(TAU * 2217 * t);
    geram = (geram + 58 / rate) % 1; sub = (sub + (42 + 90 * Math.exp(-t * 14)) / rate) % 1;
    const hentak = Math.sin(TAU * sub) * 1.5 * Math.exp(-t * 4) + acak * 1.2 * Math.exp(-t * 28);
    s[i] = Math.tanh(1.7 * (teriak + sumbang * .11 + (geram * 2 - 1) * .3 * serak + hentak)) * Math.min(1, t / .002) * (t < .8 ? 1 : ((1.3 - t) / .5) ** 1.6);
  }
  return ratakan(s, PUNCAK);
}
/** Denting pelan saat amplop dibuka. Sengaja jauh lebih pelan. */
export function denting(rate) {
  const s = new Float32Array(Math.round(rate * .8));
  for (let i = 0; i < s.length; i++) [784, 988, 1319].forEach((f, k) => {
    const t = i / rate - k * .11;
    if (t > 0) s[i] += (Math.sin(TAU * f * t) + .3 * Math.sin(TAU * f * 3 * t) * Math.exp(-t * 20)) * Math.min(1, t / .004) * Math.exp(-t * 7);
  });
  return ratakan(s, .12);
}
