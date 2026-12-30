// Semua karakter dan stiker digambar sendiri di sini sebagai SVG/canvas. Tidak ada gambar dari luar.
export const INK = '#141021';
const line = `stroke="${INK}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"`;
const eye = (x, y, r, dx = 0, dy = 0, pr = r * 0.32) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" ${line}/><circle class="pupil" cx="${x + dx}" cy="${y + dy}" r="${pr}" fill="${INK}"/>`;

const mouth = '#7d1420';
const limb = (d) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="18" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#c98a5e" stroke-width="8" stroke-linecap="round"/>`;

/** Kakek: pendek, lebar, kumisnya lebih besar daripada kesabarannya. mood: biasa | senang | kaget */
export function kakek(mood = 'biasa') {
  const shock = mood === 'kaget';
  const cap = `<path d="M62 74q-2-26 6-40 32-10 66 1 7 15 4 40-38 9-76-1Z" fill="#251b3d" ${line}/><path d="M66 61q34 8 71 1" fill="none" stroke="#f0b429" stroke-width="5"/>`;
  const tash = (y) => `<path d="M100 ${y}c-14-16-42-14-58 2-9 9-20 8-26 1 2 22 30 32 52 22 14-6 24-10 32-10s18 4 32 10c22 10 50 0 52-22-6 7-17 8-26-1-16-16-44-18-58-2Z" fill="#f3efe6" ${line}/>`;
  const face = {
    biasa: `${eye(78, 98, 15, 4, 3, 5)}${eye(120, 96, 19, -4, 4, 5)}<path d="M54 90l42 6M146 80l-42 14" fill="none" stroke="#f3efe6" stroke-width="15" stroke-linecap="round"/><path d="M54 80l43 7M146 70l-43 14" fill="none" ${line}/>`,
    senang: `${eye(78, 97, 15, 0, -2, 7)}${eye(120, 95, 19, 0, -2, 8)}<path d="M56 78q18-14 34-4M108 70q20-12 38 2" fill="none" stroke="#f3efe6" stroke-width="13" stroke-linecap="round"/>`,
    kaget: `<ellipse cx="66" cy="86" rx="25" ry="34" fill="#fff" ${line}/><ellipse cx="130" cy="80" rx="31" ry="41" fill="#fff" ${line}/><circle cx="72" cy="90" r="4"/><circle cx="122" cy="86" r="4"/>`,
  }[mood];
  return `<svg class="art kakek" viewBox="0 0 200 240" aria-hidden="true">
  ${shock ? limb('M42 160C4 152 14 118 4 92') + limb('M160 160c36-6 26-42 36-66') : limb('M40 164c-28 8-32 34-10 42') + limb('M162 164c28 8 32 34 8 42')}
  <path d="M72 218v12h-20M130 218v12h22" fill="none" ${line}/>
  <path d="M48 146q52-18 106 0c18 24 20 44 16 62H32c-5-20 0-42 16-62Z" fill="#1f9d94" ${line}/>
  <path d="M30 184q70 14 142 0l-8 38q-62 9-126 0Z" fill="#e4572e" ${line}/><path d="M60 191l2 30M96 194v31M134 192l-3 31M33 204q68 12 135 0" fill="none" stroke="#ffd35c" stroke-width="5"/>
  <path d="M50 76q50-14 101 0c13 26 12 54-1 72q-50 24-100 0c-13-20-12-48 0-72Z" fill="#c98a5e" ${line}/>
  <path d="M46 104c-20-8-24 24-2 26M154 104c20-8 24 24 2 26" fill="#c98a5e" ${line}/>
  ${shock ? `<path d="M74 140q26-10 54 0l5 50q-32 20-64 0Z" fill="${mouth}" ${line}/><path d="M92 139v15h14v-15" fill="#ffe08a" ${line}/>` : ''}
  ${mood === 'senang' ? `<path d="M74 136q26 36 54 0Z" fill="${mouth}" ${line}/><path d="M104 140v12h11v-12" fill="#ffe08a" stroke="${INK}" stroke-width="4"/>` : ''}
  ${face}
  <ellipse cx="100" cy="114" rx="20" ry="15" fill="#e09a72" ${line}/>
  ${tash(shock ? 126 : 124)}
  <g ${shock ? 'transform="translate(14 -28) rotate(15 100 50)"' : ''}>${cap}</g></svg>`;
}

/** Nenek: tinggi, kurus, sanggulnya miring dan menyimpan sendok sayur. mood: biasa | senang | kaget */
export function nenek(mood = 'biasa') {
  const shock = mood === 'kaget';
  const face = {
    biasa: `${eye(84, 104, 13, 2, 1, 5)}${eye(114, 102, 13, 0, 1, 5)}<path d="M70 98q14-12 28 0M101 96q14-12 27 0" fill="#d18fb5" ${line}/><path d="M80 134q20 16 38-4" fill="none" ${line}/>`,
    senang: `<path d="M70 106q13-20 26 0M102 104q13-20 26 0" fill="none" ${line}/><path d="M76 124q24 40 48-3Z" fill="${mouth}" ${line}/><path d="M86 127l28-2" stroke="#fff" stroke-width="7"/>`,
    kaget: `<ellipse cx="76" cy="92" rx="23" ry="30" fill="#fff" ${line}/><ellipse cx="124" cy="90" rx="19" ry="26" fill="#fff" ${line}/><circle cx="80" cy="96" r="4"/><circle cx="118" cy="94" r="4"/><path d="M84 128q16-10 32 0 6 22-3 36-14 8-26 0-9-14-3-36Z" fill="${mouth}" ${line}/>`,
  }[mood];
  return `<svg class="art nenek" viewBox="0 0 200 240" aria-hidden="true">
  <path d="M148 4l-42 58" fill="none" stroke="${INK}" stroke-width="13" stroke-linecap="round"/><path d="M148 4l-42 58" stroke="#e8c15a" stroke-width="5" stroke-linecap="round"/><ellipse cx="156" cy="6" rx="15" ry="11" transform="rotate(-50 156 6)" fill="#e8c15a" ${line}/>
  <path d="M66 82C44 66 52 34 78 32 78 8 122 0 134 24c22 4 20 34 2 40l-4 20Z" fill="#cfd3e6" ${line}/><path d="M78 34q14 12 34 4M66 62q26 14 60-2M108 14q14 4 12 18" fill="none" stroke="#8f95b8" stroke-width="5" stroke-linecap="round"/>
  ${shock ? limb('M72 172C34 172 52 128 46 118') + limb('M128 172c38 0 22-42 26-54') : limb('M74 172c-34 10-28 34 14 34') + limb('M126 172c34 10 28 34-12 34')}
  <path d="M84 228v6H68M116 228v6h18" fill="none" ${line}/>
  <path d="M78 158q22-8 44 0l10 48q-32 10-64 0Z" fill="#c2307c" ${line}/><path d="M100 158v46M88 160l12 16 13-16" fill="none" stroke="#ffd35c" stroke-width="5"/>
  <path d="M68 204q32 9 64 0l-7 25q-25 5-50 0Z" fill="#5b3a8e" ${line}/><path d="M80 216l8-6 8 6 8-6 8 6 8-6" fill="none" stroke="#ffd35c" stroke-width="4"/>
  <path d="M68 84q32-16 65 0c4 22 2 44-10 62-8 14-36 14-45 0-12-18-14-40-10-62Z" fill="#b9774f" ${line}/>
  <path d="M66 86q12-22 34-20 24-2 34 18-16-8-34-8t-34 10Z" fill="#cfd3e6" ${line}/>
  <circle cx="60" cy="128" r="10" fill="none" stroke="${INK}" stroke-width="12"/><circle cx="60" cy="128" r="10" fill="none" stroke="#ffc93c" stroke-width="5"/><circle cx="140" cy="126" r="10" fill="none" stroke="${INK}" stroke-width="12"/><circle cx="140" cy="126" r="10" fill="none" stroke="#ffc93c" stroke-width="5"/>
  ${face}<path d="M100 104q-10 18 4 17" fill="none" ${line}/></svg>`;
}

/** Kepala dan kaki Pak Cicak. Ekornya adalah penunjuk waktu di CSS. */
export const cicak = () => `<svg class="art cicak" viewBox="0 0 120 80" aria-hidden="true">
  <path d="M84 18l12-12M96 6l8 1M96 6l1-6M84 62l12 12M96 74l8-1M96 74l1 6" fill="none" ${line}/>
  <path d="M120 26C98 22 92 14 74 12 40 4 6 18 6 42s36 32 66 26c18-3 26-12 48-14Z" fill="#a8d94a" ${line}/>
  ${eye(44, 22, 17, -4, 2, 4)}${eye(46, 58, 17, -4, -1, 4)}<path d="M10 46q8 4 14 1" fill="none" ${line}/></svg>`;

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
