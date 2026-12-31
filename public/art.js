// Tokoh dibentuk sendiri dari tanah liat 3D (seni/tokoh.py). Sampul, pintu, dan stiker digambar di sini. Tidak ada gambar dari luar.
import { MATA } from './tokoh/mata.js';
export const INK = '#141021';
const line = `stroke="${INK}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"`;
const eye = (x, y, r, dx = 0, dy = 0, pr = r * 0.32) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" ${line}/><circle class="pupil" cx="${x + dx}" cy="${y + dy}" r="${pr}" fill="${INK}"/>`;

const mouth = '#7d1420';
const UKURAN = { kakek: [200, 240], nenek: [200, 240], kadal: [160, 180], cicak: [120, 80] };
const alamat = (nama, mood) => new URL(`./tokoh/${nama}-${mood}.webp`, import.meta.url).href;
/** Isi gambar satu tokoh: hasil render, lalu manik mata yang bisa melirik dan berkedip. */
const isi = (nama, mood) => `<image href="${alamat(nama, mood)}" width="${UKURAN[nama][0]}" height="${UKURAN[nama][1]}"/>`
  + MATA[nama][mood].map(([x, y, r]) => `<g class="pupil"><circle cx="${x}" cy="${y}" r="${r}" fill="${INK}"/><circle cx="${x - r * .35}" cy="${y - r * .4}" r="${r * .3}" fill="#fff"/></g>`).join('');
const tokoh = (nama) => (mood = 'biasa') => `<svg class="art ${nama}" data-mood="${mood}" viewBox="0 0 ${UKURAN[nama].join(' ')}" aria-hidden="true">${isi(nama, mood)}</svg>`;

/** Mood semua tokoh: biasa | kaget | marah | senang */
export const kakek = tokoh('kakek'); // Kek Gembul, pengomel berkumis raksasa, sandalnya cuma satu
export const nenek = tokoh('nenek'); // Nek Rolina, kalem dan jahil, rambutnya menara rol
export const kadal = tokoh('kadal'); // Kiko, kadal penakut yang memeluk ekornya sendiri
export const cicak = tokoh('cicak'); // kepala Kiko untuk penunjuk waktu; ekornya ada di CSS

/** Tokoh berubah ekspresi sebentar, lalu kembali. */
export function ekspresi(svg, mood, lama = 1100) {
  const nama = Object.keys(UKURAN).find((n) => svg.classList.contains(n));
  if (!nama || svg.dataset.sibuk) return;
  svg.dataset.sibuk = '1';
  const img = new Image(); img.src = alamat(nama, mood);
  img.decode().then(() => { svg.innerHTML = isi(nama, mood); setTimeout(() => { svg.innerHTML = isi(nama, svg.dataset.mood); delete svg.dataset.sibuk; }, lama); }, () => { delete svg.dataset.sibuk; });
}

/** Sampul Gambar Bareng: prompt yang sama, "ikan ikut lomba lari", menurut dua orang yang berbeda. */
export function sampul() {
  const crayon = (d, c, w = 7) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const sheet = (x, y, r, tag, inner) => `<g transform="translate(${x} ${y}) rotate(${r})"><path d="M6 8h176v190H6Z" fill="${INK}"/><path d="M0 0h176v190H0Z" fill="#fff" ${line}/>${inner}<path d="M70-14h36v28H70Z" fill="${tag}" ${line}/></g>`;
  return `<svg class="art sampul" viewBox="0 0 420 290" aria-hidden="true"><path d="M6 34q204 44 408-8" fill="none" ${line}/>
  ${sheet(26, 54, -5, '#e8432e', `<path d="M40 84c20-40 72-40 92-6l26-22-4 58-24-18c-20 34-72 30-90-12Z" fill="#7fd0d8" ${line}/>${eye(66, 78, 11, 3, 1, 4)}${crayon('M54 98q8 8 18 3M78 118l-16 26-14-2M104 116l14 24 14-6', INK)}${crayon('M16 164h142', '#7aa52f', 9)}${crayon('M150 124l16-4M152 140l18 2', '#a9a1c4')}`)}
  ${sheet(222, 46, 6, '#3f9fb0', `${crayon('M30 96c10-54 84-58 98-8 8 40-86 62-98 8ZM126 88l32-28 2 60-34-26', '#e8432e', 8)}${eye(58, 72, 15, 2, 2, 5)}${eye(84, 64, 9, 1, 0, 3)}${crayon('M48 108l10-8 10 9 11-9 9 8', INK)}${crayon('M64 128v30H50M96 124l4 32h14', '#e8432e', 8)}${crayon('M20 26l10 14M44 18l4 16', '#ffc93c', 8)}${crayon('M22 170q60-12 136 0', '#c98f4a', 9)}`)}
  <g transform="rotate(38 210 222)"><path d="M196 150h28v84l-14 30-14-30Z" fill="#ffc93c" ${line}/><path d="M196 234h28M205 254l5 10 5-10" ${line} fill="${INK}"/><path d="M196 150h28v-20h-28Z" fill="#ff9ec4" ${line}/></g></svg>`;
}

/** Sampul Tebak Gambar: gambar kucing yang belum selesai, dan dua tebakan yang meragukan. */
export function sampulTebak() {
  const crayon = (d, c, w = 8) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  return `<svg class="art sampul" viewBox="0 0 420 290" aria-hidden="true">
  <g transform="translate(96 40) rotate(-3)"><path d="M7 9h216v216H7Z" fill="${INK}"/><path d="M0 0h216v216H0Z" fill="#fff" ${line}/>
  ${crayon('M54 92l4-44 32 22q18-6 36 0l32-22 4 44c14 60-22 84-54 84s-68-24-54-84Z', '#ff8a2a', 9)}${eye(86, 104, 14, 3, 2, 5)}${eye(130, 104, 17, -4, 2, 5)}${crayon('M102 128l7 7 8-7M109 136v8q-10 10-18 2M109 144q10 10 18 2', INK, 6)}${crayon('M50 122l-30-6M50 134l-30 6M168 122l30-6', INK, 5)}</g>
  <path d="M12 24h112q14 0 14 14v36q0 14-14 14H70l-22 24 2-24H26q-14 0-14-14Z" fill="#a8d94a" ${line}/><path d="M34 56h10M60 56h10M86 56h10M112 56h6" ${line}/>
  <path d="M302 122h92q14 0 14 14v66q0 14-14 14h-20l4 26-30-26h-46q-14 0-14-14v-66q0-14 14-14Z" fill="#ffc93c" ${line}/><path d="M330 158c0-24 38-24 38 0 0 16-19 14-19 28" fill="none" stroke="${INK}" stroke-width="11" stroke-linecap="round"/><circle cx="349" cy="202" r="7" fill="${INK}"/></svg>`;
}

/** Sampul Lanjut Gambar: satu kertas. Yang satu memulai siput, yang lain memberinya roket. */
export function sampulLanjut() {
  const crayon = (d, c, w = 8) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const pencil = (x, y, deg, c) => `<g transform="translate(${x} ${y}) rotate(${deg})"><path d="M-12-96h24v72L0 0l-12-24Z" fill="${c}" ${line}/><path d="M-12-24h24M-3-7L0 0l3-7" fill="none" ${line}/><path d="M-12-96h24v-18h-24Z" fill="#ff9ec4" ${line}/></g>`;
  return `<svg class="art sampul" viewBox="0 0 420 290" aria-hidden="true">
  <path d="M44 41h344v226H44Z" fill="${INK}"/><path d="M36 32h344v226H36Z" fill="#fff" ${line}/><path d="M208 46v198" fill="none" stroke="#a9a1c4" stroke-width="5" stroke-dasharray="4 16" stroke-linecap="round"/>
  ${crayon('M60 226h296', '#5cb338', 9)}${crayon('M84 212c-14-6-16-30-6-52M84 212h124', '#1e7f86', 10)}${eye(68, 146, 13, -3, 1, 5)}${eye(94, 142, 15, -4, 1, 5)}${crayon('M76 180q8 8 16 2', INK, 6)}
  ${crayon('M208 210c-62 4-90-22-84-58 8-46 72-52 84-18 10 32-40 46-50 18-4-14 14-22 22-12', '#1e7f86', 9)}
  ${crayon('M208 134h66q44 8 58 38-14 30-58 38h-66M274 134l-22-30h-28l14 30M274 210l-22 14', '#e8432e', 9)}<circle cx="282" cy="171" r="14" fill="#7fd0d8" ${line}/>${crayon('M346 92l10-14M364 108l16-6M330 78l2-14', '#ffc93c', 8)}
  ${pencil(140, 120, -28, '#7fd0d8')}${pencil(262, 128, 26, '#ffc93c')}</svg>`;
}
/** Pintu Ngeles: pintu ungu miring yang selalu punya alasan. mood: tanya | ngakak | panik */
export function pintu(mood = 'tanya') {
  const wood = '#7b4bb3', dark = '#56318a', brow = (d) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="10" stroke-linecap="round"/>`;
  const face = {
    tanya: `${eye(72, 84, 22, 5, 4, 7)}${eye(128, 80, 26, -3, 5, 8)}${brow('M48 58q20-12 42 2M106 44q26-12 46 8')}<path d="M62 162h70l-4 20H68Z" fill="${mouth}" ${line}/><path d="M56 154q42-9 84 2" fill="none" ${line}/>`,
    ngakak: `<path d="M50 92q22-34 44 0M106 90q24-36 48 0" fill="none" stroke="${INK}" stroke-width="10" stroke-linecap="round"/><path d="M40 104c-10 14-10 24 0 24s10-10 0-24ZM164 102c-10 14-10 24 0 24s10-10 0-24Z" fill="#7fd0d8" stroke="${INK}" stroke-width="5"/><path d="M46 142q54-12 108-2-4 62-54 62-46 0-54-60Z" fill="${mouth}" ${line}/><path d="M72 188q26-20 56-2-26 20-56 2Z" fill="#ef7a6d"/><path d="M70 141v13h18v-15M108 138v15h18v-14" fill="#fff" stroke="${INK}" stroke-width="4"/>`,
    panik: `${eye(68, 82, 29, 3, 3, 5)}${eye(134, 78, 33, -3, 3, 5)}<path d="M58 168q10-12 20 0t20 0 20 0 22-4" fill="none" ${line}/><path d="M166 118c-9 13-9 22 0 22s9-9 0-22Z" fill="#7fd0d8" stroke="${INK}" stroke-width="5"/>`,
  }[mood];
  return `<svg class="art pintu" viewBox="0 0 200 240" aria-hidden="true">
  <path d="M8 234L20 30Q98-8 182 24l12 210Z" fill="#ffc93c" ${line}/><path d="M26 232L36 42q64-26 130-2l10 192Z" fill="${wood}" ${line}/>
  <path d="M66 36l-6 194M134 32l6 198" stroke="${dark}" stroke-width="5"/><path d="M44 212h112l2 14H42Z" fill="${dark}"/>
  ${face}<circle cx="104" cy="122" r="14" fill="#a8d94a" ${line}/><path d="M99 117q4-4 8-1" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/></svg>`;
}
/** Sampul Pintu Ngeles: huruf bolong, dan pintu yang menertawakan jawaban masuk akal. */
export function sampulNgeles() {
  const tile = (x, y, r, c, ch) => `<g transform="translate(${x} ${y}) rotate(${r})"><path d="M-27-29h54v60h-54Z" fill="${INK}"/><path d="M-30-34h54v60h-54Z" fill="${c}" ${line}/>${ch}</g>`;
  const A = `<path d="M-17 14L-3-22 11 14M-12 2H6" fill="none" ${line}/>`, U = `<path d="M-15-20v20q0 14 12 14T9 0v-20" fill="none" ${line}/>`, q = `<path d="M-14-10c0-16 22-16 22 0 0 9-11 8-11 15" fill="none" ${line}/><circle cx="-3" cy="15" r="4" fill="${INK}"/>`;
  return `<svg class="art sampul" viewBox="0 0 420 290" aria-hidden="true"><path d="M14 276h392" ${line}/>
  <svg x="20" y="24" width="210" height="252" viewBox="0 0 200 240">${pintu('ngakak')}</svg>
  <path d="M252 34h140q14 0 14 14v52q0 14-14 14H272l-32 22 8-30q-10-3-10-12V48q0-14 14-14Z" fill="#fff" ${line}/><path d="M276 62l24 24M300 62l-24 24M324 74h52" fill="none" stroke="#e8432e" stroke-width="10" stroke-linecap="round"/>
  ${tile(268, 190, -6, '#ffc93c', q)}${tile(326, 182, 4, '#a8d94a', A)}${tile(384, 192, -3, '#ffc93c', q)}${tile(298, 254, 3, '#a8d94a', U)}${tile(358, 252, -5, '#ffc93c', q)}</svg>`;
}
export const SAMPUL = { gambar: sampul, tebak: sampulTebak, lanjut: sampulLanjut, ngeles: sampulNgeles };

export const PAIR = [kakek, nenek];

export const STICKERS = [
  { label: 'NGAKAK!', bg: '#ffc93c', fg: INK, n: 14, a: 0.17 },
  { label: 'KEREN!', bg: '#e8432e', fg: '#fff', n: 10, a: 0.13 },
  { label: 'HAH?!', bg: '#7fd0d8', fg: INK, n: 9, a: 0.24 },
  { label: 'GEMES!', bg: '#ff9ec4', fg: INK, n: 7, a: 0.09 },
  { label: 'SERAM!', bg: '#3b2a63', fg: '#c6f06a', n: 18, a: 0.22 },
  { label: 'JUARA!', bg: '#a8d94a', fg: INK, n: 12, a: 0.1 },
];

export function drawSticker(ctx, k, x, y, size, deg = 0) {
  const s = STICKERS[k];
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((deg * Math.PI) / 180);
  ctx.scale(size / 220, size / 220);
  ctx.beginPath();
  for (let i = 0; i < s.n * 2; i++) {
    const a = (i / (s.n * 2)) * Math.PI * 2, r = i % 2 ? 1 - s.a : 1.12;
    ctx.lineTo(Math.cos(a) * 104 * r, Math.sin(a) * 68 * r);
  }
  ctx.closePath();
  ctx.lineJoin = 'round';
  ctx.fillStyle = s.bg; ctx.strokeStyle = INK; ctx.lineWidth = 9;
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = s.fg;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = "46px Bangers, sans-serif";
  ctx.fillText(s.label, 0, 4, 156);
  ctx.restore();
}

const dataUrl = async (url) => { const b = await (await fetch(url)).blob(); return new Promise((ok, no) => { const f = new FileReader(); f.onload = () => ok(f.result); f.onerror = no; f.readAsDataURL(b); }); };
/** SVG yang dipakai sebagai gambar tidak boleh memuat file lain, jadi hasil render disisipkan dulu. */
export async function svgImage(svg) {
  const url = /<image href="([^"]+)"/.exec(svg)?.[1];
  return muatSvg(url ? svg.replace(url, await dataUrl(url)) : svg);
}
const muatSvg = (svg) => new Promise((ok, no) => {
  const img = new Image();
  img.onload = () => ok(img);
  img.onerror = no;
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="480" '));
});
