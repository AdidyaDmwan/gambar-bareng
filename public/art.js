// Semua karakter dan stiker digambar sendiri di sini sebagai SVG/canvas. Tidak ada gambar dari luar.
export const INK = '#141021';
const line = `stroke="${INK}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"`;
const eye = (x, y, r, dx = 0, dy = 0, pr = r * 0.32) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" ${line}/><circle class="pupil" cx="${x + dx}" cy="${y + dy}" r="${pr}" fill="${INK}"/>`;

/** Kecap: botol kecap yang gampang panik. mood: takut | senang | kaget */
export function kecap(mood = 'takut') {
  const face = {
    takut: `${eye(84, 128, 17, 5, 3, 4)}${eye(119, 124, 21, -6, 4, 4)}<path d="M80 164q6-9 12 0t12 0 12 0 10-2" fill="none" ${line}/><path d="M62 102l18-9M142 94l-18-8" fill="none" ${line}/>`,
    senang: `${eye(84, 128, 16, 2, -1, 6)}${eye(118, 125, 19, 0, -1, 7)}<path d="M78 154q22 26 46-2Z" fill="#fff" ${line}/>`,
    kaget: `${eye(83, 124, 20, 0, 0, 3)}${eye(122, 121, 23, 0, 0, 3)}<ellipse cx="102" cy="165" rx="11" ry="14" fill="#7d1420" ${line}/>`,
  }[mood];
  return `<svg class="art kecap" viewBox="0 0 200 240" aria-hidden="true">
  <path class="arm-l" d="M58 138C30 134 34 100 14 104" fill="none" ${line}/><path class="arm-r" d="M146 140c30 0 20 36 44 30" fill="none" ${line}/>
  <path d="M84 206c-2 14-6 20-20 22M120 206c2 14 4 20 20 22" fill="none" ${line}/>
  <path d="M82 58C80 80 52 82 54 116l6 82c1 12 82 14 84 0l5-82c2-34-29-38-29-60Z" fill="#43202b" ${line}/>
  <path d="M66 190c-3-20-5-50-4-72 1-14 8-20 14-26" fill="none" stroke="#7d4350" stroke-width="7" stroke-linecap="round"/>
  <path d="M56 106q46-18 92 0l-4 70q-42 16-83 0Z" fill="#ffc93c" ${line}/>
  <path d="M76 60l3-32q22-12 42 0l4 32q-24 10-49 0Z" fill="#e8432e" ${line}/><path d="M91 28l2 30M108 28l0 31" fill="none" stroke="${INK}" stroke-width="4"/>
  <path d="M93 22q7-14 15 0Z" fill="#e8432e" ${line}/>
  ${face}</svg>`;
}

const cracker = (() => {
  let d = '';
  for (let i = 0; i <= 120; i++) {
    const a = (i / 120) * Math.PI * 2, r = 74 + 6 * Math.sin(a * 11) + 4 * Math.sin(a * 3 + 1);
    d += `${i ? 'L' : 'M'}${(102 + r * Math.cos(a) * 1.06).toFixed(1)} ${(112 + r * Math.sin(a) * 0.98).toFixed(1)}`;
  }
  return d + 'Z';
})();

/** Kerupuk: sok berani, padahal gampang remuk. mood: sombong | senang | kaget */
export function kerupuk(mood = 'sombong') {
  const face = {
    sombong: `${eye(82, 98, 19, 5, 4, 6)}${eye(124, 96, 16, 4, 3, 5)}<path d="M61 92q20-12 42 4l-1-20q-22-14-40 2ZM107 93q16-9 34 3l0-18q-18-12-34 0Z" fill="#f2b65a" ${line}/><path d="M80 138q28 14 50-12" fill="none" ${line}/>`,
    senang: `${eye(82, 98, 19, 2, -2, 7)}${eye(124, 96, 16, 0, -2, 6)}<path d="M74 130q30 38 62-3Z" fill="#7d1420" ${line}/><path d="M90 147q16-10 28 2-14 10-28-2Z" fill="#ef7a6d"/>`,
    kaget: `${eye(80, 96, 23, 0, 0, 3)}${eye(128, 95, 20, 0, 0, 3)}<path d="M84 146q8-14 18-3 12-14 22 2-18 18-40 1Z" fill="#7d1420" ${line}/>`,
  }[mood];
  return `<svg class="art kerupuk" viewBox="0 0 200 240" aria-hidden="true">
  <path class="arm-l" d="M30 122C6 126 8 156 24 164" fill="none" ${line}/><path class="arm-r" d="M178 120c22-4 18-34 2-44" fill="none" ${line}/>
  <path d="M82 184c0 22-4 36-22 40M124 184c0 22 6 36 24 40" fill="none" ${line}/>
  <path d="${cracker}" fill="#ffe9bd" ${line}/>
  <path d="M50 70q14 8 26-8t28 0 30-6 22 12M44 132q8 14 20 6M150 140q-10 22-30 18t-34 8" fill="none" stroke="#f2c883" stroke-width="7" stroke-linecap="round"/>
  ${face}</svg>`;
}

/** Kepala dan kaki Pak Cicak. Ekornya adalah penunjuk waktu di CSS. */
export const cicak = () => `<svg class="art cicak" viewBox="0 0 120 80" aria-hidden="true">
  <path d="M84 18l12-12M96 6l8 1M96 6l1-6M84 62l12 12M96 74l8-1M96 74l1 6" fill="none" ${line}/>
  <path d="M120 26C98 22 92 14 74 12 40 4 6 18 6 42s36 32 66 26c18-3 26-12 48-14Z" fill="#a8d94a" ${line}/>
  ${eye(42, 24, 13, -3, 2, 4)}${eye(44, 56, 13, -3, -1, 4)}<path d="M10 46q8 4 14 1" fill="none" ${line}/></svg>`;

export const PAIR = [kecap, kerupuk];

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
  ctx.font = "900 40px Grandstander, sans-serif";
  ctx.fillText(s.label, 0, 4, 156);
  ctx.restore();
}

export const svgImage = (svg) => new Promise((ok, no) => {
  const img = new Image();
  img.onload = () => ok(img);
  img.onerror = no;
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="480" '));
});
