import { Board, COLORS, COLOR_NAMES, SIZE, WIDTHS, render } from './board.js';
import { INK, PAIR, STICKERS, cicak, drawSticker, kadal, kakek, nenek, pintu, svgImage } from './art.js';
import { PINTU } from './pintu.js';
import { Net } from './net.js';

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const store = {
  get(k) { try { return localStorage.getItem('gambreng.' + k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem('gambreng.' + k, v); } catch { /* mode privat */ } },
};
const pid = store.get('pid') || crypto.randomUUID();
store.set('pid', pid);

let net = null, S = null, skew = 0;
const draws = {}; // draws[ronde][kursi] = daftar langkah
let gid = null;
const mine = new Board($('#mine')), peer = new Board($('#peer'));
const tool = { kind: 'brush', c: 0, w: 1 };
const now = () => Date.now() + skew;
const who = (s) => S?.players[s]?.name ?? 'Kursi kosong';

// ---------- karakter ----------
// Pemain boleh memakai gambar sendiri. Gambarnya dikecilkan di perangkat, lalu dibagikan hanya ke room ini.
const faces = [null, null];
function character(slot, mood) {
  if (!faces[slot]) { const d = document.createElement('div'); d.innerHTML = PAIR[slot](mood); return d.firstChild; }
  const img = new Image();
  img.src = faces[slot]; img.alt = ''; img.className = 'art own';
  return img;
}
function paintFaces() {
  for (const el of $$('[data-char]')) { const [slot, mood] = el.dataset.char.split(':'); el.replaceChildren(character(+slot, mood)); }
  $('#cover').replaceChildren();
  if (S?.phase === 'lobby') showLobby();
  if (S?.phase === 'setup') showSetup();
  if (S?.phase === 'draw') showDraw();
}
async function shrink(file) {
  const bmp = await createImageBitmap(file), c = document.createElement('canvas');
  for (const max of [420, 300, 200]) {
    const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
    c.width = Math.max(1, Math.round(bmp.width * k)); c.height = Math.max(1, Math.round(bmp.height * k));
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    const url = c.toDataURL('image/webp', 0.85);
    if (url.length < 300000) return url;
  }
  throw new Error('terlalu besar');
}
$('#faceFile').onchange = async (e) => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  $('#faceError').textContent = '';
  try { const img = await shrink(file); store.set('face', img); net.send({ t: 'face', img }); }
  catch { $('#faceError').textContent = 'Gambar itu tidak bisa dibuka. Coba file JPG atau PNG.'; }
};
$('#faceReset').onclick = () => { store.set('face', ''); net.send({ t: 'face', img: null }); };

// ---------- hiasan ----------
for (const el of $$('[data-art]')) {
  const [name, mood] = el.dataset.art.split(':');
  el.innerHTML = { kakek, nenek, cicak, kadal }[name](mood);
}
const banner = (msg) => { $('#banner').hidden = !msg; $('#banner').textContent = msg || ''; };
const flash = (msg) => { banner(msg); clearTimeout(flash.t); flash.t = setTimeout(() => net?.open !== false && banner(''), 2500); };

// ---------- halaman depan ----------
$('#name').value = store.get('name') || '';
const invited = /^[A-Za-z]{4}$/.exec(new URLSearchParams(location.search).get('room') || '')?.[0].toUpperCase();
if (invited) $('#code').value = invited;

function needName() {
  const name = $('#name').value.trim();
  if (!name) { $('#homeError').textContent = 'Tulis namamu dulu.'; $('#name').focus(); return null; }
  store.set('name', name);
  return name;
}
$('#create').onclick = async () => {
  const name = needName();
  if (!name) return;
  $('#create').disabled = true;
  try {
    const res = await fetch('/api/room', { method: 'POST' });
    if (res.status === 401) return location.reload();
    enter((await res.json()).code, name);
  } catch { $('#homeError').textContent = 'Rumahnya gagal dibuka. Periksa internetmu, lalu coba lagi.'; }
  finally { $('#create').disabled = false; }
};
$('#joinForm').onsubmit = (e) => {
  e.preventDefault();
  const name = needName(), code = $('#code').value.trim().toUpperCase();
  if (!name) return;
  if (!/^[A-Z]{4}$/.test(code)) { $('#homeError').textContent = 'Kodenya terdiri dari 4 huruf.'; return; }
  enter(code, name);
};
function enter(code, name) {
  $('#homeError').textContent = '';
  net?.close();
  history.replaceState(null, '', '?room=' + code);
  store.set('room', code);
  net = new Net(code, { pid, name }, receive);
}
function leave(reason = '') {
  net?.close();
  net = null; S = null; gid = null;
  store.set('room', '');
  history.replaceState(null, '', '/');
  banner('');
  $('#homeError').textContent = reason;
  document.body.dataset.screen = 'home';
}
for (const b of $$('[data-leave]')) b.onclick = () => leave();

// ---------- pesan dari server ----------
function receive(m) {
  switch (m.t) {
    case 'online': banner(''); break;
    case 'offline':
      banner('Sambungan putus. Sedang menyambung lagi…');
      break;
    case 'gone': leave('Rumah dengan kode itu tidak ada. Cek kodenya, atau buka yang baru.'); break;
    case 'full': leave('Rumah itu sudah terisi dua orang.'); break;
    case 'replaced': leave('Permainan ini dibuka di tab atau perangkat lain.'); break;
    case 'state': onState(m); break;
    case 'draw': onDrawing(m); break;
    case 'need': sendMine(); break;
    case 'busy': busy(); break;
    case 'faces':
      faces[0] = m.faces[0]; faces[1] = m.faces[1];
      paintFaces();
      if (!faces[S.you] && m.fresh && store.get('face')) net.send({ t: 'face', img: store.get('face') });
      break;
    case 's':
      if (peer.live?.i !== m.i) { if (peer.live) peer.end(); peer.begin(m); }
      peer.extend(m.p);
      break;
    case 'e': if (peer.live?.i === m.i) peer.end(); break;
    case 'op': peer.add(m.op); break;
    case 'undo': peer.undo(); break;
  }
}
const sendMine = () => net.send({ t: 'mine', gid: S.gid, round: S.round, ops: mine.ops });
const slotOf = (ops, round, slot) => ((draws[round] ||= {})[slot] = ops);

function onDrawing(m) {
  if (m.gid !== gid) return;
  const live = m.round === S.round && (S.phase === 'draw' || S.phase === 'countdown');
  if (live && m.slot === S.you) {
    // Setelah sambungan putus, versi di layar ini lebih baru daripada versi server.
    if (mine.key === key() && mine.ops.length) { sendMine(); return; }
    mine.reset(m.ops); mine.key = key();
  } else if (live) peer.reset(m.ops);
  slotOf(m.ops, m.round, m.slot);
  if (S.phase === 'reveal' && m.round === S.round) paintReveal();
  if (S.phase === 'final') paintAlbum();
}
const key = () => `${S.gid}:${S.round}`;

function onState(m) {
  const before = S;
  skew = m.now - Date.now();
  if (m.gid !== gid) { gid = m.gid; for (const k in draws) delete draws[k]; }
  S = m;
  if (m.phase === 'countdown' && mine.key !== key()) { finishStroke(); mine.reset([]); peer.reset([]); mine.key = key(); }
  if (before?.phase === 'draw' && m.phase !== 'draw') finishStroke();
  document.body.dataset.screen = m.phase;
  const changed = before?.phase !== m.phase || before?.round !== m.round;
  if (changed) { scrollTo(0, 0); $('#theirs').classList.remove('big'); disarmClear(); banner(''); }

  for (const el of $$('[data-round]')) el.textContent = `Ronde ${m.round} dari ${m.rounds}`;
  for (const el of $$('[data-prompt]')) el.textContent = m.prompt?.text ?? '';
  $('[data-by]').textContent = m.prompt?.by ? `Titipan rahasia dari ${m.prompt.by}` : '';
  $('[data-name=me]').textContent = who(m.you);
  $('[data-name=peer]').textContent = who(1 - m.you) + (m.players[1 - m.you]?.online ? '' : ' (terputus)');
  ({ lobby: showLobby, setup: showSetup, draw: showDraw, reveal: () => showReveal(changed), final: () => changed && paintAlbum() }[m.phase])?.();
}

// ---------- lobi ----------
function showSeats() {
  for (const seat of $$('[data-seat]')) {
    const s = +seat.dataset.seat, p = S.players[s];
    seat.classList.toggle('empty', !p?.online);
    seat.replaceChildren(character(s, p?.online ? 'senang' : 'kaget'), document.createElement('b'), document.createElement('small'));
    seat.querySelector('b').textContent = p ? p.name + (s === S.you ? ' (kamu)' : '') : 'Belum datang';
    seat.querySelector('small').textContent = p && !p.online ? 'sedang terputus' : S.phase === 'setup' && p?.secrets ? `menitip ${p.secrets} prompt rahasia` : '';
  }
}
$('#doors').append(...PINTU.map((d) => {
  const b = document.createElement('button');
  b.className = 'door'; b.dataset.door = d.id;
  b.innerHTML = `${pintu(d)}<span class="visitors"></span><span class="sign"><b>${d.name}</b><small>${d.about}</small>${d.open ? '' : '<em>Segera hadir</em>'}</span>`;
  b.onclick = () => net.send({ t: 'pick', id: S.at[S.you] === d.id ? null : d.id });
  return b;
}));
function hallHint() {
  const me = PINTU.find((d) => d.id === S.at[S.you]), they = PINTU.find((d) => d.id === S.at[1 - S.you]), peer = S.players[1 - S.you];
  if (me && !me.open) return `${me.name} belum bisa dimainkan. Pintunya masih dikunci.`;
  if (!peer) return me ? 'Bagikan kode rumahnya. Pintu terbuka kalau kalian berdua memilihnya.' : 'Bagikan kode rumahnya supaya bisa memilih berdua.';
  if (!peer.online) return `${peer.name} sedang terputus. Tunggu sebentar.`;
  if (me) return `Kamu menunggu di pintu ${me.name}. Ajak ${peer.name} mengetuk pintu yang sama.`;
  if (they?.open) return `${peer.name} mengajakmu ke ${they.name}. Ketuk pintunya untuk ikut.`;
  if (they) return `${peer.name} penasaran dengan ${they.name}, tapi pintunya masih dikunci.`;
  return 'Ketuk pintu yang sama untuk masuk berdua.';
}
function showLobby() {
  $('#roomCode').textContent = S.code;
  showSeats();
  for (const b of $('#doors').children) {
    const here = [0, 1].filter((s) => S.at[s] === b.dataset.door && S.players[s]?.online);
    b.setAttribute('aria-pressed', String(S.at[S.you] === b.dataset.door));
    b.classList.toggle('visited', here.length > 0);
    b.classList.toggle('invited', here.includes(1 - S.you));
    b.querySelector('.visitors').replaceChildren(...here.map((s) => character(s, PINTU.find((d) => d.id === b.dataset.door).open ? 'senang' : 'kaget')));
  }
  $('#hallHint').textContent = hallHint();
  $('#faceReset').hidden = !faces[S.you];
}
for (const b of $$('[data-lobby]')) b.onclick = () => net.send({ t: 'lobby' });

// ---------- persiapan Gambar Bareng ----------
function showSetup() {
  showSeats();
  for (const g of $$('[data-set]')) for (const b of g.children) b.setAttribute('aria-pressed', String(S.settings[g.dataset.set]) === b.dataset.v);
  const both = S.players.every((p) => p?.online);
  $('#start').disabled = !both;
  $('#start').textContent = both ? 'Mulai menggambar' : 'Menunggu lawan main…';
  if (!$('#secretBox').contains(document.activeElement)) $$('.secret').forEach((el, i) => (el.value = S.mySecrets[i] ?? ''));
}
for (const g of $$('[data-set]')) g.onclick = (e) => {
  const v = e.target.dataset.v;
  if (v !== undefined) net.send({ t: 'settings', [g.dataset.set]: { dur: Number(v), surprise: v === 'true' }[g.dataset.set] ?? v });
};
$('#saveSecrets').onclick = () => { if (net.send({ t: 'secret', list: $$('.secret').map((e) => e.value) })) flash('Titipanmu aman.'); };
$('#start').onclick = () => net.send({ t: 'start' });
$('#again').onclick = () => net.send({ t: 'again' });
$('#share').onclick = async () => {
  const url = `${location.origin}/?room=${S.code}`;
  try {
    if (navigator.share && matchMedia('(pointer: coarse)').matches) await navigator.share({ title: 'Gambreng', text: `Ayo main bareng. Kode: ${S.code}`, url });
    else { await navigator.clipboard.writeText(url); flash('Tautan disalin.'); }
  } catch (e) { if (e.name !== 'AbortError') flash('Tautan gagal disalin. Sebutkan saja kodenya: ' + S.code); }
};

// ---------- waktu ----------
setInterval(() => {
  if (!S) return;
  const left = Math.max(0, S.endsAt - now());
  if (S.phase === 'countdown') $('#count').textContent = Math.max(1, Math.min(5, Math.ceil(left / 1000)));
  if (S.phase !== 'draw') return;
  const sec = Math.ceil(left / 1000);
  $('#clock').textContent = `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
  $('#tail').style.transform = `scaleX(${left / (S.settings.dur * 1000)})`;
  $('.timer').classList.toggle('panic', sec <= 10);
  if (!left) finishStroke();
}, 100);

// ---------- menggambar ----------
const canDraw = () => S?.phase === 'draw' && now() < S.endsAt && !S.done[S.you];
const box = $('#mine');
let pointer = null, outbox = [], seq = 0;
const opId = () => `${Date.now().toString(36)}${(seq++).toString(36)}`;
const at = (e) => { const r = box.getBoundingClientRect(); return [Math.round(((e.clientX - r.left) / r.width) * SIZE), Math.round(((e.clientY - r.top) / r.height) * SIZE)]; };

box.addEventListener('pointerdown', (e) => {
  if (pointer !== null || e.button || !canDraw()) return;
  e.preventDefault();
  disarmClear();
  const [x, y] = at(e);
  if (tool.kind === 'fill') return put({ k: 'f', i: opId(), c: tool.c, x: Math.min(999, Math.max(0, x)), y: Math.min(999, Math.max(0, y)) });
  pointer = e.pointerId;
  box.setPointerCapture(pointer);
  mine.begin({ i: opId(), c: tool.kind === 'erase' ? -1 : tool.c, w: tool.w });
  move([x, y]);
});
box.addEventListener('pointermove', (e) => {
  if (e.pointerId !== pointer || !mine.live) return;
  const list = e.getCoalescedEvents?.() ?? [];
  for (const ev of list.length ? list : [e]) {
    const [x, y] = at(ev), p = mine.live.p, n = p.length;
    if (Math.hypot(x - p[n - 2], y - p[n - 1]) >= 3) move([x, y]);
  }
  if (mine.live.p.length > 7000) finishStroke();
});
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) box.addEventListener(t, (e) => { if (e.pointerId === pointer) finishStroke(); });
function move(p) { mine.extend(p); outbox.push(...p); }
function flush() {
  if (!outbox.length || !mine.live) return;
  net?.send({ t: 's', i: mine.live.i, c: mine.live.c, w: mine.live.w, p: outbox });
  outbox = [];
}
setInterval(flush, 40);
function finishStroke() {
  pointer = null;
  if (!mine.live) return;
  flush();
  const op = mine.end();
  net?.send({ t: 'e', i: op.i, n: op.p.length });
}
function put(op) { mine.add(op); net.send({ t: 'op', op }); }
function undo() { if (!canDraw() || mine.live || !mine.ops.length) return; mine.undo(); net.send({ t: 'undo' }); }

$('#swatches').innerHTML = COLORS.map((c, i) => `<button data-c="${i}" style="--c:${c}" aria-label="Warna ${COLOR_NAMES[i]}"></button>`).join('');
$('#sizes').innerHTML = WIDTHS.map((w, i) => `<button data-w="${i}" aria-label="Kuas ukuran ${i + 1}"><i style="--d:${[6, 11, 18, 27][i]}px"></i></button>`).join('');
function showTools() {
  for (const b of $$('[data-c]')) b.setAttribute('aria-pressed', tool.kind !== 'erase' && +b.dataset.c === tool.c);
  for (const b of $$('[data-w]')) b.setAttribute('aria-pressed', +b.dataset.w === tool.w);
  for (const b of $$('[data-tool]')) b.setAttribute('aria-pressed', b.dataset.tool === tool.kind);
}
$('#swatches').onclick = (e) => { const c = e.target.dataset.c; if (c === undefined) return; tool.c = +c; if (tool.kind === 'erase') tool.kind = 'brush'; showTools(); };
$('#sizes').onclick = (e) => { const b = e.target.closest('[data-w]'); if (!b) return; tool.w = +b.dataset.w; if (tool.kind === 'fill') tool.kind = 'brush'; showTools(); };
for (const b of $$('[data-tool]')) b.onclick = () => { tool.kind = b.dataset.tool; showTools(); };
showTools();
$('#undo').onclick = undo;
const clearLabel = $('#clear span');
function disarmClear() { clearTimeout(disarmClear.t); clearLabel.textContent = 'Bersih'; $('#clear').classList.remove('armed'); }
$('#clear').onclick = () => {
  if (!canDraw() || !mine.ops.length) return;
  if ($('#clear').classList.contains('armed')) { disarmClear(); return put({ k: 'c', i: opId() }); }
  $('#clear').classList.add('armed');
  clearLabel.textContent = 'Yakin?';
  disarmClear.t = setTimeout(disarmClear, 2500);
};
$('#done').onclick = () => { finishStroke(); net.send({ t: 'done', v: !S.done[S.you] }); };
$('#theirs').onclick = () => $('#theirs').classList.toggle('big');
addEventListener('keydown', (e) => {
  if (S?.phase !== 'draw' || e.altKey) return;
  const k = e.key.toLowerCase();
  if (k === 'z') { e.preventDefault(); undo(); return; }
  if (e.ctrlKey || e.metaKey) return;
  if (k === 'b') tool.kind = 'brush'; else if (k === 'e') tool.kind = 'erase'; else if (k === 'f') tool.kind = 'fill';
  else if (k === '[') tool.w = Math.max(0, tool.w - 1); else if (k === ']') tool.w = Math.min(3, tool.w + 1); else return;
  showTools();
});

function showDraw() {
  const me = S.done[S.you], they = S.done[1 - S.you];
  $('#done').textContent = me ? 'Lanjut gambar' : they ? 'Selesai juga' : 'Selesai';
  $('.paper.mine').classList.toggle('locked', me);
  $('#cover').hidden = !S.settings.surprise;
  if (S.settings.surprise && !$('#cover').children.length) { const b = document.createElement('b'); b.textContent = 'Rahasia'; $('#cover').append(character(1 - S.you, 'senang'), b); }
  if (they) flash(`${who(1 - S.you)} sudah selesai.`);
}
function busy() { $('#cover').classList.add('busy'); clearTimeout(busy.t); busy.t = setTimeout(() => $('#cover').classList.remove('busy'), 500); }

// ---------- hasil ronde ----------
/** Kertas jadi: gambar ditambah stiker yang menempel di atasnya. */
function sheet(round, slot) {
  const c = render(draws[round]?.[slot] ?? []), ctx = c.getContext('2d');
  for (const s of S.stickers[round] ?? []) if (s.on === slot) drawSticker(ctx, s.k, s.x, s.y, 290, s.r);
  return c;
}
function paperEl(round, slot) {
  const f = document.createElement('figure');
  f.className = 'paper';
  const cap = document.createElement('figcaption');
  cap.textContent = who(slot);
  f.append(sheet(round, slot), cap);
  return f;
}
const order = () => [S.you, 1 - S.you];
function paintReveal() { $('#revealPair').replaceChildren(...order().map((s) => paperEl(S.round, s))); }
function showReveal(changed) {
  if (changed || S.stickers[S.round]) paintReveal();
  const left = 10 - (S.stickers[S.round] ?? []).filter((s) => s.by === S.you).length, waiting = S.ready[S.you];
  $('#stickHint').textContent = left ? `Tempel reaksi di gambar ${who(1 - S.you)}` : 'Stikermu habis untuk ronde ini.';
  for (const b of $('#stickers').children) b.disabled = !left;
  $('#next').disabled = waiting;
  $('#next').textContent = waiting ? `Menunggu ${who(1 - S.you)}…` : S.round < S.rounds ? 'Ronde berikutnya' : 'Lihat semua hasil';
}
document.fonts.load('900 40px Grandstander').finally(() => {
  $('#stickers').replaceChildren(...STICKERS.map((s, k) => {
    const b = document.createElement('button'), c = document.createElement('canvas');
    c.width = 260; c.height = 180;
    drawSticker(c.getContext('2d'), k, 130, 90, 230);
    b.setAttribute('aria-label', 'Tempel ' + s.label);
    b.append(c);
    const r = (lo, hi) => Math.round(lo + Math.random() * (hi - lo));
    b.onclick = () => net.send({ t: 'stick', k, x: Math.random() < 0.5 ? r(150, 260) : r(740, 850), y: r(130, 870), r: r(-22, 22) });
    return b;
  }));
});
$('#next').onclick = () => net.send({ t: 'next' });

// ---------- album & unduhan ----------
function paintAlbum() {
  $('#album').replaceChildren(...S.prompts.map((p, i) => {
    const el = document.createElement('article'), h = document.createElement('h3'), pair = document.createElement('div'), b = document.createElement('button');
    h.textContent = p.text;
    pair.className = 'pair';
    pair.append(...order().map((s) => paperEl(i + 1, s)));
    b.className = 'btn yellow small';
    b.textContent = 'Unduh ronde ini';
    b.onclick = () => download([i + 1]);
    el.append(h, pair, b);
    return el;
  }));
}
function wrap(ctx, text, width) {
  const out = [];
  let row = '';
  for (const w of text.split(' ')) { const t = row ? row + ' ' + w : w; if (ctx.measureText(t).width > width && row) { out.push(row); row = w; } else row = t; }
  return [...out, row];
}
async function poster(rounds) {
  const P = 900, M = 60, HEAD = 250, FOOT = 120, W = P * 2 + M * 3, blockH = HEAD + P + FOOT;
  const c = document.createElement('canvas');
  c.width = W; c.height = blockH * rounds.length + 60;
  const x = c.getContext('2d');
  x.fillStyle = '#14444c'; x.fillRect(0, 0, c.width, c.height);
  x.strokeStyle = '#0f3239'; x.lineWidth = 6;
  for (let i = 0; i < c.height; i += 110) { x.beginPath(); x.moveTo(0, i); x.lineTo(W, i); x.stroke(); }
  await document.fonts.load('900 40px Grandstander');
  const art = await Promise.all([0, 1].map(async (s) => { if (!faces[s]) return svgImage(PAIR[s](s ? 'senang' : 'kaget')); const i = new Image(); i.src = faces[s]; await i.decode(); return i; }));
  const stamp = (img, bx, by) => { const k = Math.min(180 / img.width, 216 / img.height), w = img.width * k, h = img.height * k; x.drawImage(img, bx + (180 - w) / 2, by + (216 - h) / 2, w, h); };
  rounds.forEach((r, n) => {
    const top = n * blockH;
    stamp(art[0], 50, top + 26); stamp(art[1], W - 230, top + 26);
    x.fillStyle = '#ffc93c'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = '900 68px Grandstander, sans-serif';
    const rows = wrap(x, (S.prompts ?? { [r - 1]: S.prompt })[r - 1].text, W - 520);
    rows.forEach((t, i) => x.fillText(t, W / 2, top + HEAD / 2 + 8 + (i - (rows.length - 1) / 2) * 76));
    [0, 1].forEach((s) => {
      const px = M + s * (P + M), py = top + HEAD;
      x.fillStyle = INK; x.fillRect(px - 4, py - 4, P + 22, P + 22);
      x.drawImage(sheet(r, s), px, py, P, P);
      x.strokeStyle = INK; x.lineWidth = 10; x.strokeRect(px, py, P, P);
      x.fillStyle = '#fff'; x.font = '800 48px Grandstander, sans-serif';
      x.fillText(who(s), px + P / 2, py + P + 66, P);
    });
  });
  x.fillStyle = '#a5d8cf'; x.font = '700 32px Grandstander, sans-serif';
  x.fillText('Gambreng, ' + new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }), W / 2, c.height - 38);
  return c;
}
async function download(rounds) {
  const c = await poster(rounds);
  const blob = await new Promise((ok) => c.toBlob(ok, 'image/png'));
  if (!blob) return flash('Gambarnya gagal dibuat. Coba unduh per ronde.');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `gambreng-${new Date().toLocaleDateString('sv')}-${rounds.length > 1 ? 'semua' : 'ronde-' + rounds[0]}.png`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
$('#save').onclick = () => download([S.round]);
$('#saveAll').onclick = () => download(S.prompts.map((_, i) => i + 1));

// Halaman dimuat ulang di tengah permainan: langsung kembali ke room yang sama.
if (invited && store.get('room') === invited && store.get('name')) enter(invited, store.get('name'));
