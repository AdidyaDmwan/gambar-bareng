import { Board, COLORS, COLOR_NAMES, SIZE, WIDTHS, render } from './board.js';
import { INK, PAIR, SAMPUL, STICKERS, cicak, drawSticker, kadal, kakek, nenek, pintu, svgImage } from './art.js';
import { PERMAINAN, permainan } from './permainan.js';
import { Net } from './net.js';
import { Chat } from './chat.js';
import { VERSI } from './versi.js';
import { geleng, hentak, pesta, tempel } from './gerak.js';
import './titipan.js';

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const store = {
  get(k) { try { return localStorage.getItem('gambreng.' + k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem('gambreng.' + k, v); } catch { /* mode privat */ } },
};
const pid = store.get('pid') || crypto.randomUUID();
store.set('pid', pid);

// HTML, CSS, JS, dan server harus dari deploy yang sama. Kalau campur, halaman dimuat ulang sendiri.
const versi = document.documentElement.dataset.versi;
function matchVersion(...others) {
  if (others.every((v) => v === versi)) return true;
  try {
    const [n, t] = (sessionStorage.getItem('gambreng.muat') || '0 0').split(' ').map(Number), tries = Date.now() - t > 60000 ? 0 : n;
    if (tries >= 4) return false; // jangan memuat ulang tanpa henti
    sessionStorage.setItem('gambreng.muat', `${tries + 1} ${Date.now()}`);
    clearTimeout(matchVersion.t);
    matchVersion.t = setTimeout(() => location.reload(), tries * 1500);
  } catch { /* tanpa sessionStorage, percobaan tidak bisa dihitung */ }
  return false;
}
matchVersion(VERSI, getComputedStyle(document.documentElement).getPropertyValue('--versi').trim());

let net = null, S = null, skew = 0;
const draws = {}; // draws[ronde][kursi] = daftar langkah
let gid = null;
const mine = new Board($('#mine')), peer = new Board($('#peer'));
const tool = { kind: 'brush', c: 0, w: 1 };
const now = () => Date.now() + skew;
// Tebak Gambar dan Lanjut Gambar memakai satu kertas (#mine), yang digambar oleh satu orang per giliran.
const solo = () => S.game !== 'gambar';
// Pintu Ngeles tidak memakai kertas sama sekali.
const quiz = () => S.game === 'ngeles';
const iDraw = () => !solo() || S.artist === S.you;
const incoming = () => (solo() ? mine : peer);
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
  if (!S || S.phase === 'lobby') showLobby();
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
  try { const img = await shrink(file); store.set('face', img); saveFace(img); }
  catch { $('#faceError').textContent = 'Gambar itu tidak bisa dibuka. Coba file JPG atau PNG.'; }
};
$('#faceReset').onclick = () => { store.set('face', ''); saveFace(null); };
/** Tanpa room, gambarnya cukup disimpan di perangkat ini dan dikirim saat masuk room. */
function saveFace(img) { if (S) net.send({ t: 'face', img }); else { faces[0] = img; paintFaces(); } }

// ---------- obrolan ----------
const chat = new Chat({
  store, pid, who, send: (m) => !!net?.send(m), state: () => S,
  // Penggambar di Tebak Gambar baru boleh mengirim suara setelah katanya selesai.
  guarding: () => S?.game === 'tebak' && S.artist === S.you && (S.phase === 'countdown' || S.phase === 'draw'),
});

// ---------- hiasan ----------
for (const el of $$('[data-art]')) {
  const [name, mood] = el.dataset.art.split(':');
  el.innerHTML = { kakek, nenek, cicak, kadal }[name](mood);
}
const banner = (msg) => { $('#banner').hidden = !msg; $('#banner').textContent = msg || ''; };
const flash = (msg) => { banner(msg); clearTimeout(flash.t); flash.t = setTimeout(() => net?.open !== false && banner(''), 2500); };

// ---------- nama, kode, dan room ----------
const invited = /^[A-Za-z]{4}$/.exec(new URLSearchParams(location.search).get('room') || '')?.[0].toUpperCase();
let wanted = null; // permainan yang dipilih sebelum punya room
let afterName = null;

for (const b of $$('[data-close]')) b.onclick = () => b.closest('dialog').close();
function openJoin(error = '', code = '') {
  $('#joinName').value = store.get('name') || '';
  $('#code').value = code;
  $('#joinError').textContent = error;
  $('#joinBox').showModal();
  ($('#joinName').value ? $('#code') : $('#joinName')).focus();
}
$('#openJoin').onclick = () => openJoin();
$('#joinBox form').onsubmit = (e) => {
  e.preventDefault();
  const name = $('#joinName').value.trim();
  if (!name) { $('#joinError').textContent = 'Tulis namamu dulu.'; return; }
  store.set('name', name);
  $('#joinBox').close();
  enter($('#code').value.toUpperCase(), name);
};
function openProfile(then = null) {
  afterName = then;
  $('#name').value = store.get('name') || '';
  $('#faceError').textContent = '';
  $('#profileBox').showModal();
}
$('#openProfile').onclick = () => openProfile();
$('#profileBox form').onsubmit = (e) => {
  e.preventDefault();
  const name = $('#name').value.trim(), renamed = name !== store.get('name');
  if (!name) return;
  store.set('name', name);
  $('#profileBox').close();
  if (S && renamed) enter(S.code, name); else showLobby();
  afterName?.();
};
async function openHouse() {
  if (!store.get('name')) return openProfile(openHouse);
  $('#create').disabled = true;
  try {
    const res = await fetch('/api/room', { method: 'POST' });
    if (res.status === 401) return location.reload();
    enter((await res.json()).code, store.get('name'));
  } catch { wanted = null; flash('Rumahnya gagal dibuka. Periksa internetmu, lalu coba lagi.'); }
  finally { $('#create').disabled = false; }
}
$('#create').onclick = () => { wanted = null; openHouse(); };
function play(id) {
  if (S) return net.send({ t: 'pick', id: S.at[S.you] === id ? null : id });
  wanted = id;
  openHouse();
}
function enter(code, name) {
  net?.close();
  history.replaceState(null, '', '?room=' + code);
  store.set('room', code);
  net = new Net(code, { pid, name }, receive);
}
function leave(reason = '') {
  const code = S?.code ?? net?.code;
  net?.close();
  net = null; S = null; gid = null;
  chat.reset();
  store.set('room', '');
  history.replaceState(null, '', '/');
  banner('');
  wanted = null;
  faces[0] = store.get('face') || null; faces[1] = null;
  document.body.dataset.screen = 'lobby';
  paintFaces();
  if (reason) openJoin(reason, code);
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
    case 'chats': chat.load(m.list); break;
    case 'chat': chat.add(m.m); break;
    case 'chatno': chat.refused(m.id); break;
    case 'faces':
      faces[0] = m.faces[0]; faces[1] = m.faces[1];
      paintFaces();
      if (S && !faces[S.you] && m.fresh && store.get('face')) net.send({ t: 'face', img: store.get('face') });
      break;
    case 's': {
      const b = incoming();
      if (b.live?.i !== m.i) { if (b.live) b.end(); b.begin(m); }
      b.extend(m.p);
      break;
    }
    case 'e': if (incoming().live?.i === m.i) incoming().end(); break;
    case 'op': incoming().add(m.op); break;
    case 'undo': incoming().undo(); break;
  }
}
const sendMine = () => net.send({ t: 'mine', gid: S.gid, round: S.round, ops: mine.own });
const slotOf = (ops, round, slot) => ((draws[round] ||= {})[slot] = ops);

function onDrawing(m) {
  if (m.gid !== gid) return;
  if (m.fin) { slotOf(m.ops, m.round, m.slot); if (S.phase === 'final') laterAlbum(); return; }
  const live = m.round === S.round && (S.phase === 'draw' || S.phase === 'countdown');
  if (live && solo() && !iDraw()) {
    if (m.slot === S.artist) { mine.sync([...before(), ...m.ops], before().length); mine.key = key(); }
  } else if (live && m.slot === S.you) {
    // Setelah sambungan putus, versi di layar ini lebih baru daripada versi server.
    if (mine.key === key() && mine.own.length) { sendMine(); return; }
    mine.sync([...before(), ...m.ops], before().length); mine.key = key();
  } else if (live) peer.reset(m.ops);
  slotOf(m.ops, m.round, m.slot);
  if (S.phase === 'reveal' && m.round === S.round) paintReveal();
}
/** Isi kertas sebelum giliran ini. Hanya Lanjut Gambar yang meneruskan kertas lama. */
function before() {
  if (S.game !== 'lanjut') return [];
  const out = [];
  for (let r = 1; r < S.round; r++) for (const s of [0, 1]) out.push(...(draws[r]?.[s] ?? []));
  return out;
}
const key = () => `${S.gid}:${S.round}`;

function onState(m) {
  matchVersion(m.v);
  const old = S;
  let invite = false;
  skew = m.now - Date.now();
  if (m.gid !== gid) { gid = m.gid; for (const k in draws) delete draws[k]; }
  S = m;
  if (wanted && m.phase === 'lobby') { net.send({ t: 'pick', id: wanted }); wanted = null; }
  if (m.phase === 'lobby' && m.at[1 - m.you] && m.at[m.you] !== m.at[1 - m.you] && old?.at[1 - m.you] !== m.at[1 - m.you]) invite = true;
  if (m.phase === 'countdown' && mine.key !== key()) { finishStroke(); mine.sync(before(), before().length); peer.reset([]); mine.key = key(); outbox = []; }
  if (old?.phase === 'draw' && m.phase !== 'draw') finishStroke();
  // Di Lanjut Gambar kertasnya tetap terlihat saat pergantian giliran.
  document.body.dataset.screen = m.phase === 'countdown' && m.game === 'lanjut' && m.round > 1 ? 'draw' : m.phase;
  const changed = old?.phase !== m.phase || old?.round !== m.round;
  if (changed) { scrollTo(0, 0); $('#theirs').classList.remove('big'); disarmClear(); banner(''); }

  for (const el of $$('[data-round]')) el.textContent = roundText();
  for (const el of $$('[data-prompt]')) showPrompt(el);
  $('[data-by]').textContent = byText();
  $('#swap').hidden = !(m.game === 'tebak' && m.phase === 'countdown' && iDraw() && !m.swapped);
  $('[data-name=me]').textContent = who(solo() ? m.artist ?? m.you : m.you);
  $('[data-name=peer]').textContent = who(1 - m.you) + (m.players[1 - m.you]?.online ? '' : ' (terputus)');
  if (invite) flash(`${who(1 - m.you)} mengajakmu main ${permainan(m.at[1 - m.you]).name}.`);
  ({ lobby: showLobby, setup: showSetup, countdown: showDraw, draw: showDraw, reveal: () => showReveal(changed), final: () => changed && laterAlbum() }[m.phase])?.();
  if (changed && m.phase === 'draw' && (m.game === 'tebak' || quiz()) && !iDraw()) { $('#guess').value = ''; if (matchMedia('(pointer: fine)').matches && !chat.busy()) $('#guess').focus(); }
  if (changed && m.phase !== 'draw') $('#guess').blur();
  react(old, changed);
  chat.update();
}
/** Gerak yang menanggapi kejadian di permainan. Keadaan pertama setelah memuat halaman tidak dirayakan. */
function react(old, changed) {
  if (!old) return;
  if (changed) {
    const r = S.results[S.round];
    if (S.phase === 'final' || (S.phase === 'reveal' && r && r.by !== null)) pesta();
    return;
  }
  if (S.phase === 'draw' && S.guesses.length > old.guesses.length && (quiz() ? S.guesses.at(-1).by === S.you : solo() && !iDraw())) geleng($('#guessForm .btn'));
  const was = old.stickers[S.round]?.length ?? 0, list = S.stickers[S.round] ?? [];
  if (S.phase === 'reveal' && list.length > was) tempel($('#revealPair').children[order(S.round).indexOf(list.at(-1).on)]);
}
function roundText() {
  if (quiz()) return `Soal ${S.round} dari ${S.rounds}`;
  if (S.game === 'tebak') return `Kata ${S.round} dari ${S.rounds}`;
  return S.game === 'lanjut' ? `Ronde ${Math.ceil(S.round / 2)} dari ${S.rounds / 2}` : `Ronde ${S.round} dari ${S.rounds}`;
}
function showMask(el, mask) {
  el.replaceChildren(...mask.split(' ').map((w) => { const s = document.createElement('span'); s.className = 'mask'; s.append(...[...w].map((c) => Object.assign(document.createElement('i'), { textContent: c === '_' ? '' : c, className: c === '-' ? 'dash' : '' }))); return s; }));
  // Huruf bantuan yang baru terbuka membalik sekali.
  const lama = el.dataset.mask ?? '';
  if (lama.length === mask.length) el.querySelectorAll('i').forEach((i, n) => { if (i.textContent && lama.replace(/ /g, '')[n] === '_') i.classList.add('baru'); });
  el.dataset.mask = mask;
  el.setAttribute('aria-label', `Kata dengan ${mask.replace(/[ -]/g, '').length} huruf`);
}
function showPrompt(el) {
  const p = S.prompt;
  if (quiz()) el.textContent = S.phase === 'countdown' ? 'Pintunya mau bertanya' : S.phase === 'draw' ? scoreText() : p?.q ?? '';
  else if (S.game === 'lanjut') el.textContent = !S.artist && S.artist !== 0 ? '' : S.round === 1 ? 'Gambar bebas' : iDraw() ? 'Giliranmu, lanjutkan!' : `Giliran ${who(S.artist)}`;
  else if (p?.mask) {
    showMask(el, p.mask);
    return;
  } else el.textContent = p?.text ?? (S.game === 'tebak' ? 'Siap-siap menebak' : '');
  el.removeAttribute('aria-label');
}
function byText() {
  if (quiz()) return 'Soalnya muncul bersamaan. Siapa cepat, dia dapat.';
  if (S.game === 'tebak') return iDraw() ? 'Kamu yang menggambar. Jangan ditulis, ya.' : `${who(S.artist)} yang menggambar.`;
  if (S.game === 'lanjut') return iDraw() ? 'Kamu yang mulai. Gambar apa saja.' : `${who(S.artist)} yang mulai.`;
  return S.prompt?.by ? `Titipan rahasia dari ${S.prompt.by}` : '';
}

// ---------- lobi ----------
function showSeats() {
  for (const seat of $$('[data-seat]')) {
    const s = +seat.dataset.seat, p = S ? S.players[s] : s ? null : { name: store.get('name') || 'Kamu', online: true };
    seat.classList.toggle('empty', !p?.online);
    seat.replaceChildren(character(s, p?.online ? 'senang' : 'kaget'), document.createElement('b'), document.createElement('small'));
    seat.querySelector('b').textContent = p ? p.name + (S && s === S.you ? ' (kamu)' : '') : 'Belum datang';
    seat.querySelector('small').textContent = p && !p.online ? 'sedang terputus' : S?.phase === 'setup' && p?.secrets ? `menitip ${p.secrets} prompt rahasia` : '';
  }
}
$('#games').append(...PERMAINAN.map((g) => {
  const b = document.createElement('button');
  b.className = 'game'; b.dataset.play = g.id;
  b.innerHTML = `<span class="cover-art">${SAMPUL[g.id]()}</span><b>${g.name}</b><small>${g.about}</small><em></em>`;
  return b;
}), Object.assign(document.createElement('div'), { className: 'soon', innerHTML: `<div>${kadal('kaget')}</div><p><b>Segera hadir</b>Game dan fitur lainnya sedang disiapkan.</p>` }));
for (const b of $$('[data-play]')) b.onclick = () => play(b.dataset.play);

function showLobby() {
  const name = store.get('name'), me = S?.you ?? 0, peer = S?.players[1 - me];
  $('#hello').textContent = name ? `Halo, ${name}! Main apa malam ini?` : 'Halo! Main apa malam ini?';
  $('#openProfile').replaceChildren(character(me, 'senang'));
  $('#profileFace').replaceChildren(character(me, 'senang'));
  $('#faceReset').hidden = !faces[me];
  $('#noRoom').hidden = !!S; $('#inRoom').hidden = !S;
  $('#roomCode').textContent = S?.code ?? '';
  showSeats();
  const picked = S?.at[me] ?? null, theirs = (peer?.online && S?.at[1 - me]) || null;
  const label = (id) => (picked === id ? 'Batal' : theirs === id ? 'Ikut main' : 'Mulai main');
  // Kartu utama mengikuti ajakan teman, lalu pilihan sendiri, lalu Tebak Gambar.
  const g = permainan(theirs ?? picked ?? 'tebak'), waiting = picked === g.id, called = !waiting && theirs === g.id;
  $('#feature').classList.toggle('called', called);
  $('#featureTag').textContent = called ? `${peer.name} mengajakmu main ${g.name}` : g.name;
  $('#featureTitle').textContent = g.title;
  if ($('#featureArt').dataset.id !== g.id) { $('#featureArt').dataset.id = g.id; $('#featureArt').innerHTML = SAMPUL[g.id](); }
  $('#featureHint').textContent = !waiting ? g.hint
    : !peer ? `Kirim kode ${S.code} ke teman mainmu. Permainan dibuka setelah dia datang dan ikut.`
      : peer.online ? `Menunggu ${peer.name} menekan "Ikut main".` : `${peer.name} sedang terputus. Tunggu sebentar.`;
  $('#featurePlay').textContent = label(g.id);
  $('#featurePlay').onclick = () => play(g.id);
  for (const b of $$('.game')) b.querySelector('em').textContent = picked === b.dataset.play ? 'Menunggu' : label(b.dataset.play);
}
for (const b of $$('[data-lobby]')) b.onclick = () => net.send({ t: 'lobby' });

// ---------- persiapan ----------
function showSetup() {
  const game = permainan(S.game);
  showSeats();
  $('#gameName').textContent = game.name;
  $('#rules').textContent = game.rules; $('#rules').hidden = !game.rules;
  $('#secretBox').hidden = S.game !== 'gambar';
  if ($('#options').dataset.id !== S.game) {
    $('#options').dataset.id = S.game;
    $('#options').replaceChildren(...game.options.map((o) => {
      const f = document.createElement('fieldset');
      f.innerHTML = `<legend>${o.legend}</legend><div class="pick" data-set="${o.key}">${o.values.map(([v, label]) => `<button data-v="${v}">${label}</button>`).join('')}</div>`;
      return f;
    }));
  }
  for (const g of $$('[data-set]')) for (const b of g.children) b.setAttribute('aria-pressed', String(S.settings[g.dataset.set]) === b.dataset.v);
  const both = S.players.every((p) => p?.online);
  $('#start').disabled = !both;
  $('#start').textContent = both ? game.start : 'Menunggu lawan main…';
  if (!$('#secretBox').contains(document.activeElement)) $$('.secret').forEach((el, i) => (el.value = S.mySecrets[i] ?? ''));
}
$('#options').onclick = (e) => {
  const v = e.target.dataset.v, key = e.target.closest('[data-set]')?.dataset.set;
  if (v !== undefined) net.send({ t: 'settings', [key]: permainan(S.game).options.find((o) => o.key === key).values.find(([x]) => String(x) === v)[0] });
};
$('#saveSecrets').onclick = () => { if (net.send({ t: 'secret', list: $$('.secret').map((e) => e.value) })) flash('Titipanmu aman.'); };
$('#start').onclick = () => net.send({ t: 'start' });
$('#again').onclick = () => net.send({ t: 'again' });
$('#share').onclick = async () => {
  const url = `${location.origin}/?room=${S.code}`;
  try {
    if (navigator.share && matchMedia('(pointer: coarse)').matches) await navigator.share({ title: 'Yuzui', text: `Ayo main bareng. Kode: ${S.code}`, url });
    else { await navigator.clipboard.writeText(url); flash('Tautan disalin.'); }
  } catch (e) { if (e.name !== 'AbortError') flash('Tautan gagal disalin. Sebutkan saja kodenya: ' + S.code); }
};

// ---------- waktu ----------
setInterval(() => {
  if (!S) return;
  const left = Math.max(0, S.endsAt - now());
  if (S.phase === 'countdown') {
    const n = String(Math.max(1, Math.min(5, Math.ceil(left / 1000))));
    if ($('#count').textContent !== n) { $('#count').textContent = $('#handCount').textContent = n; hentak($('#count')); hentak($('#handCount')); }
  }
  if (S.phase !== 'draw') return;
  const sec = Math.ceil(left / 1000);
  $('#clock').textContent = `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
  $('#tail').style.transform = `scaleX(${left / (S.settings.dur * 1000)})`;
  $('.timer').classList.toggle('panic', sec <= 10);
  if (!left) finishStroke();
}, 100);

// ---------- menggambar ----------
const canDraw = () => S?.phase === 'draw' && iDraw() && now() < S.endsAt && !S.done[S.you];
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
  if (pointer === null) return; // goresan yang sedang berjalan milik lawan main
  pointer = null;
  if (!mine.live) return;
  flush();
  const op = mine.end();
  net?.send({ t: 'e', i: op.i, n: op.p.length });
}
function put(op) { mine.add(op); net.send({ t: 'op', op }); }
function undo() { if (!canDraw() || mine.live || !mine.own.length) return; mine.undo(); net.send({ t: 'undo' }); }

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
$('#swap').onclick = () => net.send({ t: 'swap' });
$('#guessForm').onsubmit = (e) => {
  e.preventDefault();
  const text = $('#guess').value.trim();
  if (text && net.send({ t: 'guess', text })) $('#guess').value = '';
  $('#guess').focus();
};
$('#giveUp').onclick = () => {
  const b = $('#giveUp');
  if (quiz()) { net.send({ t: 'giveup' }); return; }
  if (b.classList.contains('armed')) { disarmGiveUp(); net.send({ t: 'giveup' }); return; }
  b.classList.add('armed'); b.textContent = 'Yakin?';
  disarmGiveUp.t = setTimeout(disarmGiveUp, 2500);
};
function disarmGiveUp() { clearTimeout(disarmGiveUp.t); $('#giveUp').classList.remove('armed'); $('#giveUp').textContent = 'Menyerah'; }
$('#theirs').onclick = () => $('#theirs').classList.toggle('big');
addEventListener('keydown', (e) => {
  if (S?.phase !== 'draw' || !iDraw() || e.altKey || e.target.matches('input')) return;
  const k = e.key.toLowerCase();
  if (k === 'z') { e.preventDefault(); undo(); return; }
  if (e.ctrlKey || e.metaKey) return;
  if (k === 'b') tool.kind = 'brush'; else if (k === 'e') tool.kind = 'erase'; else if (k === 'f') tool.kind = 'fill';
  else if (k === '[') tool.w = Math.max(0, tool.w - 1); else if (k === ']') tool.w = Math.min(3, tool.w + 1); else return;
  showTools();
});

// ---------- Pintu Ngeles ----------
const KEJEBAK = ['Kejebak! Itu jawaban orang waras.', 'Masuk perangkap! Pintunya senang sekali.', 'Kejebak! Terlalu masuk akal.'];
const door = (mood) => Object.assign(document.createElement('div'), { className: 'door ' + mood, innerHTML: pintu(mood) });
const span = (className, textContent) => Object.assign(document.createElement('span'), { className, textContent });
function showRiddle() {
  const p = S.prompt, last = S.guesses.at(-1), me = S.done[S.you], they = S.done[1 - S.you], name = who(1 - S.you);
  $('.draw').className = 'draw ngeles';
  if (!p?.mask) return;
  const mood = { jebak: 'ngakak', hampir: 'panik' }[last?.v] ?? 'tanya', beat = `${key()}:${S.guesses.length}`;
  if ($('#door').dataset.beat !== beat) { $('#door').dataset.beat = beat; $('#door').replaceChildren(door(mood)); }
  $('#question').textContent = p.q;
  showMask($('#tiles'), p.mask);
  $('#taunt').textContent = !last ? 'Jawaban yang jelas biasanya jebakan.'
    : last.by !== S.you ? { jebak: `${name} kejebak!`, hampir: `${name} hampir benar. Cepat!` }[last.v] ?? `${name} salah.`
      : last.v === 'jebak' ? KEJEBAK[S.guesses.length % KEJEBAK.length] : last.v === 'hampir' ? 'Hampir! Pintunya mulai keringatan.' : 'Bukan itu.';
  $('#feed').replaceChildren(...S.guesses.map((g) => span(g.v, `${g.by === S.you ? 'Kamu' : who(g.by)}: ${g.text ?? (g.v === 'jebak' ? 'kejebak!' : 'hampir!')}`)));
  $('#feed').scrollTo($('#feed').scrollWidth, $('#feed').scrollHeight);
  $('#giveUp').textContent = me ? 'Batal nyerah' : they ? 'Nyerah juga' : 'Nyerah';
  $('#giveUp').classList.toggle('armed', me);
  if (they && showRiddle.told !== key()) { showRiddle.told = key(); flash(`${name} mau menyerah. Soal dibuka kalau kamu juga menyerah.`); }
}
/** Jebakannya dicoret dulu, lalu jawaban benar dan alasannya muncul. */
function answerEl(p) {
  const el = document.createElement('div'), right = document.createElement('p'), why = Object.assign(document.createElement('p'), { className: 'why', textContent: p.why });
  const trap = Object.assign(document.createElement('p'), { className: 'trap' }), s = document.createElement('s');
  s.textContent = p.trap; trap.append('Bukan ', s);
  right.className = 'kata'; right.setAttribute('aria-label', 'Jawabannya ' + p.text);
  right.append(...[...p.text].map((c, i) => { const t = span('', c); t.style.setProperty('--i', i); t.setAttribute('aria-hidden', 'true'); return t; }));
  el.className = 'card answer';
  el.append(trap, right, why);
  return el;
}
function riddleVerdict() {
  const r = S.results[S.round], fell = [0, 1].filter((s) => r.trapped?.[s]).map(who);
  return (r.by === null ? 'Tidak ada yang bisa jawab. Pintunya menang.' : `${who(r.by)} menjawab dalam ${r.sec} detik dan dapat ${r.points[r.by]} poin.`)
    + (fell.length ? ` ${fell.join(' dan ')} sempat kejebak.` : '') + ` Skor: ${scoreText()}.`;
}
/** Semua soal di layar akhir, dan siapa yang paling sering terjebak. */
function riddleCards() {
  return S.prompts.map((p, i) => {
    const el = document.createElement('article'), h = document.createElement('h3'), r = S.results[i + 1];
    h.textContent = p.q;
    el.append(h, answerEl(p), Object.assign(document.createElement('p'), { className: 'verdict', textContent: r?.by == null ? 'Tidak terjawab' : `${who(r.by)}, ${r.points[r.by]} poin` }));
    return el;
  });
}
function trapText() {
  const [a, b] = [0, 1].map((s) => Object.values(S.results).filter((r) => r.trapped?.[s]).length);
  return a === b ? (a ? `Sama-sama kejebak ${a} kali.` : 'Tidak ada yang kejebak. Mencurigakan.') : `Paling sering kejebak: ${who(a > b ? 0 : 1)}, ${Math.max(a, b)} kali.`;
}

function showDraw() {
  if (quiz()) return showRiddle();
  const role = iDraw() ? 'artist' : 'watcher';
  $('.draw').className = solo() ? `draw solo ${S.game} ${role}` : 'draw';
  if (solo()) {
    $('#cover').hidden = true;
    $('.paper.mine').classList.remove('locked');
    $('#done').hidden = S.game === 'tebak'; $('#clear').hidden = S.game === 'lanjut';
    $('#done').textContent = 'Selesai';
    $('#handoff').hidden = S.phase !== 'countdown';
    $('#handText').textContent = iDraw() ? 'Giliranmu sebentar lagi' : `${who(S.artist)} meneruskan gambar`;
    $('#watching').textContent = `${who(S.artist)} sedang menggambar. Tunggu giliranmu.`;
    if (S.phase === 'countdown') $('#clock').textContent = '';
    showFeed();
    return;
  }
  $('#handoff').hidden = true; $('#done').hidden = $('#clear').hidden = false;
  if (S.phase !== 'draw') return;
  const me = S.done[S.you], they = S.done[1 - S.you];
  $('#done').textContent = me ? 'Lanjut gambar' : they ? 'Selesai juga' : 'Selesai';
  $('.paper.mine').classList.toggle('locked', me);
  $('#cover').hidden = !S.settings.surprise;
  if (S.settings.surprise && !$('#cover').children.length) { const b = document.createElement('b'); b.textContent = 'Rahasia'; $('#cover').append(character(1 - S.you, 'senang'), b); }
  if (they) flash(`${who(1 - S.you)} sudah selesai.`);
}
function showFeed() {
  const feed = $('#feed');
  feed.replaceChildren(...S.guesses.map((g) => Object.assign(document.createElement('span'), { className: g.v, textContent: g.v === 'hampir' ? `${g.text} (hampir!)` : g.text })));
  if (!S.guesses.length) feed.append(Object.assign(document.createElement('small'), { textContent: iDraw() ? `Tebakan ${who(1 - S.you)} muncul di sini.` : 'Tebakanmu muncul di sini.' }));
  feed.scrollTo(feed.scrollWidth, feed.scrollHeight);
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
/** Kursi yang gambarnya ada di ronde itu, gambar sendiri lebih dulu. */
const order = (round) => (solo() ? [0, 1].filter((s) => draws[round]?.[s]) : [S.you, 1 - S.you]);
function paintReveal() { $('#revealPair').classList.toggle('one', solo()); $('#revealPair').replaceChildren(...order(S.round).map((s) => paperEl(S.round, s))); }
const scoreText = () => `${who(0)} ${S.score[0]}, ${who(1)} ${S.score[1]}`;
function verdictText() {
  if (quiz()) return riddleVerdict();
  if (S.game !== 'tebak') return '';
  const r = S.results[S.round];
  return (r ? `${who(r.by)} menebak dalam ${r.sec} detik dan dapat ${r.points[r.by]} poin. ${who(1 - r.by)} dapat ${r.points[1 - r.by]}.` : 'Tidak tertebak, jadi belum ada poin.') + ` Skor: ${scoreText()}.`;
}
function showReveal(changed) {
  $('.reveal').classList.toggle('ngeles', quiz());
  if (changed && quiz()) $('#answer').replaceChildren(door(S.results[S.round].by === null ? 'ngakak' : 'panik'), answerEl(S.prompt));
  if (changed || S.stickers[S.round]) paintReveal();
  $('#verdict').textContent = verdictText();
  const left = 10 - (S.stickers[S.round] ?? []).filter((s) => s.by === S.you).length, waiting = S.ready[S.you];
  $('#stickHint').textContent = left ? `Tempel reaksi di gambar ${who(solo() ? S.artist : 1 - S.you)}` : 'Stikermu habis untuk ronde ini.';
  for (const b of $('#stickers').children) b.disabled = !left;
  $('#next').disabled = waiting;
  $('#next').textContent = waiting ? `Menunggu ${who(1 - S.you)}…` : S.round < S.rounds ? (quiz() ? 'Soal berikutnya' : S.game === 'tebak' ? 'Kata berikutnya' : 'Ronde berikutnya') : 'Lihat semua hasil';
}
document.fonts.load('46px Bangers').finally(() => {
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
// Gambar datang satu per satu, jadi album dilukis sekali setelah semuanya tiba.
function laterAlbum() { clearTimeout(laterAlbum.t); laterAlbum.t = setTimeout(() => S?.phase === 'final' && paintAlbum(), 80); }
function article(title, papers, className, onSave) {
  const el = document.createElement('article'), h = document.createElement('h3'), pair = document.createElement('div');
  h.textContent = title;
  pair.className = className;
  pair.append(...papers);
  el.append(h, pair);
  if (onSave) { const b = Object.assign(document.createElement('button'), { className: 'btn yellow small', textContent: 'Unduh ronde ini' }); b.onclick = onSave; el.append(b); }
  return el;
}
function paintAlbum() {
  const [a, b] = S.score;
  $('#finalTitle').textContent = S.game === 'gambar' ? 'Tiga ronde, dua korban' : S.game === 'lanjut' ? 'Karya kalian berdua' : a === b ? 'Seri!' : `${who(a > b ? 0 : 1)} menang!`;
  $('#finalScore').textContent = S.game === 'tebak' ? scoreText() : quiz() ? `${scoreText()}. ${trapText()}` : '';
  $('#saveAll').hidden = quiz(); $('#album').classList.toggle('ngeles', quiz());
  if (quiz()) return $('#album').replaceChildren(...riddleCards());
  $('#saveAll').textContent = S.game === 'gambar' ? 'Unduh semua ronde' : S.game === 'tebak' ? 'Unduh semua gambar' : 'Unduh gambar';
  if (S.game === 'gambar') $('#album').replaceChildren(...S.prompts.map((p, i) => article(p.text, order(i + 1).map((s) => paperEl(i + 1, s)), 'pair', () => download([i + 1]))));
  else if (S.game === 'tebak') $('#album').replaceChildren(article('Semua kata', S.prompts.flatMap((p, i) => order(i + 1).map((s) => { const f = paperEl(i + 1, s); f.lastChild.textContent = `${p.text} (${who(s)})`; f.classList.toggle('missed', !S.results[i + 1]); return f; })), 'shots'));
  else {
    const { last, steps } = journey();
    const f = document.createElement('figure');
    f.className = 'paper'; f.append(last);
    $('#album').replaceChildren(article('Hasil akhir', [f], 'pair one'), article('Dari giliran ke giliran', steps, 'shots'));
  }
}
/** Lanjut Gambar: gambar akhir, dan potret kecil kertasnya setelah setiap giliran. */
function journey() {
  const board = new Board(document.createElement('canvas')), steps = [];
  for (let r = 1; r <= S.rounds; r++) for (const s of order(r)) {
    for (const op of draws[r][s]) board.paint(op);
    const c = document.createElement('canvas'), f = document.createElement('figure');
    c.width = c.height = 360;
    c.getContext('2d').drawImage(board.canvas, 0, 0, 360, 360);
    f.className = 'paper';
    f.append(c, Object.assign(document.createElement('figcaption'), { textContent: `${r}. ${who(s)}` }));
    steps.push(f);
  }
  return { last: board.canvas, steps };
}
/** Isi unduhan: setiap blok punya judul dan satu atau dua kertas. */
function blocks(rounds) {
  const title = (r) => (S.prompts?.length ? S.prompts[r - 1].text : S.prompt.text);
  if (S.game === 'lanjut') return [{ title: `Karya ${who(0)} dan ${who(1)}`, sheets: [{ c: journey().last, name: '' }] }];
  if (S.game === 'gambar') return rounds.map((r) => ({ title: title(r), sheets: [0, 1].map((s) => ({ c: sheet(r, s), name: who(s) })) }));
  const all = rounds.map((r) => { const s = order(r)[0]; return { word: title(r), c: sheet(r, s), name: who(s) }; });
  if (all.length === 1) return [{ title: all[0].word, sheets: all }];
  const out = [];
  for (let i = 0; i < all.length; i += 2) out.push({ title: i ? '' : scoreText(), sheets: all.slice(i, i + 2).map((x) => ({ c: x.c, name: `${x.word} (${x.name})` })) });
  return out;
}
function wrap(ctx, text, width) {
  const out = [];
  let row = '';
  for (const w of text.split(' ')) { const t = row ? row + ' ' + w : w; if (ctx.measureText(t).width > width && row) { out.push(row); row = w; } else row = t; }
  return [...out, row];
}
async function poster(rounds) {
  const list = blocks(rounds), cols = list[0].sheets.length;
  const P = 900, M = 60, HEAD = 250, FOOT = 120, W = P * cols + M * (cols + 1);
  let y = 0;
  for (const b of list) { b.head = b.title ? HEAD : 30; b.top = y; y += b.head + P + FOOT; }
  const c = document.createElement('canvas');
  c.width = W; c.height = y + 60;
  const x = c.getContext('2d');
  x.fillStyle = '#8f3d22'; x.fillRect(0, 0, c.width, c.height);
  x.strokeStyle = '#994528'; x.lineWidth = 6;
  for (let i = 0; i < c.height; i += 110) { x.beginPath(); x.moveTo(0, i); x.lineTo(W, i); x.stroke(); }
  await Promise.all(['46px Bangers', '800 48px Nunito'].map((f) => document.fonts.load(f)));
  const art = await Promise.all([0, 1].map(async (s) => { if (!faces[s]) return svgImage(PAIR[s](s ? 'senang' : 'kaget')); const i = new Image(); i.src = faces[s]; await i.decode(); return i; }));
  const stamp = (img, bx, by) => { const k = Math.min(180 / img.width, 216 / img.height), w = img.width * k, h = img.height * k; x.drawImage(img, bx + (180 - w) / 2, by + (216 - h) / 2, w, h); };
  for (const { title, head, top, sheets } of list) {
    x.textAlign = 'center'; x.textBaseline = 'middle';
    if (title) {
      stamp(art[0], 50, top + 26); stamp(art[1], W - 230, top + 26);
      x.fillStyle = '#ffdc3d'; x.font = '76px Bangers, sans-serif';
      const rows = wrap(x, title, W - 520);
      rows.forEach((t, i) => x.fillText(t, W / 2, top + head / 2 + 8 + (i - (rows.length - 1) / 2) * 76, W - 480));
    }
    sheets.forEach((s, i) => {
      const px = M + i * (P + M), py = top + head;
      x.fillStyle = INK; x.fillRect(px - 4, py - 4, P + 22, P + 22);
      x.drawImage(s.c, px, py, P, P);
      x.strokeStyle = INK; x.lineWidth = 10; x.strokeRect(px, py, P, P);
      x.fillStyle = '#fff'; x.font = '800 48px Nunito, sans-serif';
      x.fillText(s.name, px + P / 2, py + P + 66, P);
    });
  }
  x.fillStyle = '#ffe2b0'; x.font = '700 32px Nunito, sans-serif';
  x.fillText('Yuzui, ' + new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }), W / 2, c.height - 38);
  return c;
}
async function download(rounds) {
  const c = await poster(rounds);
  const blob = await new Promise((ok) => c.toBlob(ok, 'image/png'));
  if (!blob) return flash('Gambarnya gagal dibuat. Coba unduh per ronde.');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `yuzui-${new Date().toLocaleDateString('sv')}-${S.phase === 'final' && rounds.length === S.rounds ? 'semua' : 'ronde-' + rounds[0]}.png`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
$('#save').onclick = () => download([S.round]);
$('#saveAll').onclick = () => download(Array.from({ length: S.rounds }, (_, i) => i + 1));

// Halaman dimuat ulang di tengah permainan: langsung kembali ke room yang sama.
faces[0] = store.get('face') || null;
paintFaces();
document.body.dataset.screen = 'lobby'; // baru tampil setelah semua tombol berfungsi
if (invited && store.get('room') === invited && store.get('name')) enter(invited, store.get('name'));
else if (invited) openJoin('', invited);
