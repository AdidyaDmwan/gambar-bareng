// Semua karakter dan stiker digambar sendiri di sini sebagai SVG/canvas. Tidak ada gambar dari luar.
export const INK = '#141021';
const line = `stroke="${INK}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"`;
const eye = (x, y, r, dx = 0, dy = 0, pr = r * 0.32) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" ${line}/><circle class="pupil" cx="${x + dx}" cy="${y + dy}" r="${pr}" fill="${INK}"/>`;

const mouth = '#7d1420';
const limb = (d, c) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="22" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${c}" stroke-width="10" stroke-linecap="round"/>`;

/** Kakek: baru terbangun jam tiga pagi, berjanggut sampai lutut. mood: biasa | senang | kaget */
export function kakek(mood = 'biasa') {
  const shock = mood === 'kaget', skin = '#f3b08a';
  const face = {
    biasa: `${eye(80, 84, 15, 4, 4, 5)}${eye(117, 82, 20, -5, 5, 5)}<path d="M62 78q18-4 34 6l-2-20q-18-10-34-2ZM98 80q18-8 40-4l0-18q-24-8-42 4Z" fill="${skin}" ${line}/><path d="M68 102q10 6 22 1M106 106q14 5 26-3" fill="none" stroke="#b56a63" stroke-width="5" stroke-linecap="round"/>`,
    senang: `${eye(80, 84, 15, 0, -2, 7)}${eye(117, 82, 20, 0, -2, 9)}<path d="M62 62q14-12 28-3M104 55q20-10 34 4" fill="none" stroke="${INK}" stroke-width="9" stroke-linecap="round"/>`,
    kaget: `<path d="M80 88L50 50M118 86l30-44" fill="none" stroke="${INK}" stroke-width="20"/><path d="M80 88L50 50M118 86l30-44" fill="none" stroke="${skin}" stroke-width="9"/>${eye(48, 46, 25, 2, 3, 4)}${eye(150, 40, 30, -3, 3, 4)}`,
  }[mood];
  const lips = { biasa: `<path d="M86 138q14-9 30 0" fill="none" ${line}/>`, senang: `<path d="M76 128q24 34 50-1Z" fill="${mouth}" ${line}/>`, kaget: `<path d="M80 124q20-10 42 0l6 66q-28 18-54 0Z" fill="${mouth}" ${line}/><path d="M84 178q16-16 34 0-16 14-34 0Z" fill="#ef7a6d"/><path d="M92 123v13h15v-14" fill="#fff" stroke="${INK}" stroke-width="4"/>` }[mood];
  return `<svg class="art kakek" viewBox="0 0 200 240" aria-hidden="true">
  <path d="M74 214c-6 14-20 10-26 18h38M126 214c6 14 20 10 26 18h-38" fill="${skin}" ${line}/>
  <path d="M66 126L34 216q66 14 132 0l-30-90Z" fill="#8fd0e0" ${line}/><path d="M62 146l-18 70M138 146l18 70M52 217l12-42M148 217l-11-42" fill="none" stroke="#3f7fa8" stroke-width="7"/>
  ${shock ? limb('M56 160C20 166 24 128 8 112', '#8fd0e0') + limb('M144 160c36 6 32-32 48-48', '#8fd0e0') : limb('M54 158c-30 14-28 32-10 40', '#8fd0e0') + limb('M146 158c30 14 28 32 10 40', '#8fd0e0')}
  <path d="M58 74q-4 36 6 58 36 18 74-2 10-26 4-58-40-20-84 2Z" fill="${skin}" ${line}/>
  <path d="M58 96c-12 24-14 52 0 66-2 14 8 22 18 24 2 12 14 20 26 24 10-6 20-12 22-24 12-4 18-14 16-26 14-16 12-44 2-66-6 20-18 28-42 28s-38-8-42-26Z" fill="#e9e4f2" ${line}/>
  <path d="M74 146q-6 14 2 26M126 146q6 14-2 26M100 164v26" fill="none" stroke="#a9a1c4" stroke-width="5" stroke-linecap="round"/>
  ${lips}${shock ? '' : face}<circle cx="99" cy="106" r="12" fill="#e8574a" ${line}/>
  <g ${shock ? 'transform="translate(4 -14) rotate(-8 100 40)"' : ''}><path d="M54 66C60 24 96 4 134 18c30 10 46 34 40 62-14-22-24-28-36-26l4 14q-44-18-88 0Z" fill="#7b4bb3" ${line}/><path d="M80 32l16 24M106 18l12 36M136 20l-6 30" fill="none" stroke="#b58be0" stroke-width="7"/><path d="M50 58q46-20 94 1v15q-48-18-94 0Z" fill="#fff1c9" ${line}/><circle cx="174" cy="86" r="12" fill="#fff1c9" ${line}/></g>${shock ? face : ''}</svg>`;
}

/** Nenek: kecil, penuh rol rambut, sandalnya punya gigi. mood: biasa | senang | kaget */
export function nenek(mood = 'biasa') {
  const shock = mood === 'kaget', skin = '#f6c6a0', robe = '#d8407f';
  const roll = (x, y, r) => `<g transform="rotate(${r} ${x} ${y})"><rect x="${x - 19}" y="${y - 12}" width="38" height="24" rx="9" fill="#ff9a56" ${line}/><path d="M${x - 7} ${y - 10}v20M${x + 6} ${y - 10}v20" stroke="${INK}" stroke-width="4"/></g>`;
  const rolls = [[42, 100, -60], [62, 72, -28], [100, 60, 0], [138, 72, 28], [158, 100, 60]].map(([x, y, r]) => (shock ? roll(100 + (x - 100) * 1.22, 100 + (y - 100) * 1.75 - 12, r * 1.4) : roll(x, y, r))).join('');
  const face = {
    biasa: `${eye(78, 126, 17, 3, 2, 6)}${eye(122, 126, 17, -1, 2, 6)}<path d="M60 121q18-14 36 1M104 122q18-15 36-1" fill="none" ${line}/><path d="M82 158q18 12 38-3" fill="none" ${line}/>`,
    senang: `${eye(78, 124, 18, 0, -2, 8)}${eye(122, 124, 18, 0, -2, 8)}<path d="M72 150q28 34 58-2Z" fill="${mouth}" ${line}/><path d="M92 152v9h12v-9" fill="#fff" stroke="${INK}" stroke-width="4"/>`,
    kaget: `${eye(70, 116, 29, 3, 2, 4)}${eye(132, 114, 25, -2, 2, 4)}<path d="M82 154q18-8 38 0 8 22-2 34-18 8-34 0-10-14-2-34Z" fill="${mouth}" ${line}/>`,
  }[mood];
  const slipper = (x) => `<path d="M${x - 24} 234q-4-22 22-22 26 0 24 22Z" fill="#8bd17c" ${line}/><circle cx="${x - 8}" cy="216" r="6" fill="#fff" stroke="${INK}" stroke-width="4"/><circle cx="${x + 8}" cy="216" r="6" fill="#fff" stroke="${INK}" stroke-width="4"/><path d="M${x - 16} 230l5-5 5 5 6-5 5 5 5-5 5 5" fill="none" stroke="${INK}" stroke-width="4"/>`;
  return `<svg class="art nenek" viewBox="0 0 200 240" aria-hidden="true">
  <path d="M40 126C28 82 60 58 100 58s74 24 60 68q-60 14-120 0Z" fill="#6fd0b8" ${line}/>${rolls}
  <path d="M66 172L52 216q48 10 96 0l-14-44Z" fill="${robe}" ${line}/><path d="M100 176v42" fill="none" stroke="${INK}" stroke-width="5"/><g fill="#ffd1e3"><circle cx="78" cy="200" r="5"/><circle cx="122" cy="198" r="5"/><circle cx="84" cy="184" r="4"/><circle cx="118" cy="182" r="4"/></g>
  ${slipper(76)}${slipper(126)}
  ${shock ? limb('M64 190C24 194 34 164 18 152', robe) + limb('M136 190c40 4 30-26 46-38', robe) : limb('M62 184c-26 6-22 24-4 26', robe) + limb('M138 184c26 6 22 24 4 26', robe)}
  <path d="M42 122q4-26 58-26t58 26c4 30-14 58-58 58s-62-28-58-58Z" fill="${skin}" ${line}/>
  ${shock ? '' : `<path d="M48 104q52-22 104 0l-4 13q-20 4-32-6-16-6-32 0-12 10-32 6Z" fill="#4b3a8c" ${line}/>`}
  ${face}<path d="M94 138q7 8 14 0" fill="none" ${line}/><path d="M56 150q8 5 14 0M130 150q8 5 14 0" stroke="#ea8d7c" stroke-width="7" fill="none" stroke-linecap="round"/></svg>`;
}

/** Kepala dan kaki kadal penakut. Ekornya adalah penunjuk waktu di CSS. */
export const cicak = () => `<svg class="art cicak" viewBox="0 0 120 80" aria-hidden="true">
  <path d="M84 18l12-12M96 6l8 1M96 6l1-6M84 62l12 12M96 74l8-1M96 74l1 6" fill="none" ${line}/>
  <path d="M120 26C98 22 92 14 74 12 40 4 6 18 6 42s36 32 66 26c18-3 26-12 48-14Z" fill="#a8d94a" ${line}/>
  ${eye(44, 22, 17, -4, 2, 4)}${eye(46, 58, 17, -4, -1, 4)}<path d="M10 46q8 4 14 1" fill="none" ${line}/></svg>`;

/** Kadal penakut, versi utuh. Selalu memeluk ekornya sendiri. mood: takut | kaget */
export function kadal(mood = 'takut') {
  const shock = mood === 'kaget', skin = '#a8d94a';
  return `<svg class="art kadal" viewBox="0 0 160 180" aria-hidden="true">
  <path d="M96 150c40 16 62-14 46-40-12-18-36-8-30 10 4 10 16 8 16-1" fill="none" stroke="${INK}" stroke-width="24" stroke-linecap="round"/><path d="M96 150c40 16 62-14 46-40-12-18-36-8-30 10 4 10 16 8 16-1" fill="none" stroke="${skin}" stroke-width="12" stroke-linecap="round"/>
  <path d="M58 158l-6 14H34M88 158l6 14h18" fill="none" ${line}/>
  <path d="M50 92c-10 26-10 50-2 66 16 8 34 8 50 0 8-18 6-44-4-66Z" fill="${skin}" ${line}/><path d="M60 122q12 6 26 0M58 138q14 6 30 0" fill="none" stroke="#6f9e2a" stroke-width="5" stroke-linecap="round"/>
  <path d="M16 74c0-26 26-34 58-34s56 10 56 34-24 34-56 34-58-10-58-34Z" fill="${skin}" ${line}/>
  <path d="M60 42l4-16 10 14 8-16 8 18" fill="#7b4bb3" ${line}/>
  ${shock ? eye(42, 42, 30, 4, 4, 4) + eye(106, 40, 34, -4, 4, 4) : eye(44, 50, 23, 5, 5, 6) + eye(102, 48, 26, -5, 5, 6)}
  ${shock ? `<path d="M46 84q28-10 56 0-4 24-28 24T46 84Z" fill="${mouth}" ${line}/>` : `<path d="M46 90q7-9 14 0t14 0 14 0 12-3" fill="none" ${line}/>`}
  ${shock ? `<path d="M50 122C22 122 22 96 10 90M94 122c14 0 16-6 20-14" fill="none" ${line}/>` : `<path d="M52 118c-12 14 4 26 18 18M94 118c12 12 2 26-14 20" fill="none" ${line}/>`}</svg>`;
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
