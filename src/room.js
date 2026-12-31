import { DurableObject } from 'cloudflare:workers';
import { DIA, KONYOL } from './prompts.js';
import { KATA, memuat, periksa } from './words.js';
import { SOAL, kembar, urai } from './soal.js';
import { PERMAINAN, permainan } from '../public/permainan.js';

const ROUNDS = 3;
const COUNTDOWN = 5000, HANDOFF = 3000; // jeda sebelum ronde, dan sebelum giliran di Lanjut Gambar
const GRACE = 800; // waktu tambahan supaya goresan terakhir sempat sampai
const IDLE = 24 * 3600e3;
const MAX_DRAWING = 1_400_000;
const MAX_CHAT = 100, MAX_VOICES = 30; // yang lebih lama dihapus
const COLORS = 12, SIZES = 4, STICKERS = 6;

const int = (v, lo, hi) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v))) : lo);
const text = (v, n) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
const shuffle = (a) => {
  a = [...a];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};
const points = (p) => (Array.isArray(p) ? p.slice(0, 2 * Math.floor(Math.min(p.length, 4000) / 2)).map((v) => int(v, -200, 1200)) : []);

function cleanOp(o) {
  if (!o || typeof o !== 'object') return null;
  const i = text(o.i, 24);
  if (!i) return null;
  if (o.k === 's') return { k: 's', i, c: int(o.c, -1, COLORS - 1), w: int(o.w, 0, SIZES - 1), p: points(o.p) };
  if (o.k === 'f') return { k: 'f', i, c: int(o.c, 0, COLORS - 1), x: int(o.x, 0, 999), y: int(o.y, 0, 999) };
  if (o.k === 'c') return { k: 'c', i };
  return null;
}

const defaults = () => Object.fromEntries(PERMAINAN.map((p) => [p.id, Object.fromEntries(p.options.map((o) => [o.key, o.def]))]));
const isLetter = (c) => /[a-z0-9]/i.test(c);

/** Satu room untuk dua pemain. Server memegang fase, waktu, dan gambar. */
export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.live = [null, null];
    this.drawings = [[], []];
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
    ctx.blockConcurrencyWhile(async () => {
      this.g = (await ctx.storage.get('g')) || null;
      if (this.g) {
        this.g.at ||= [null, null];
        // Room dari versi yang baru punya Gambar Bareng.
        if (!this.g.settings.tebak) Object.assign(this.g, { game: 'gambar', total: ROUNDS, score: [0, 0], results: {}, settings: { ...defaults(), gambar: this.g.settings } });
        this.g.settings = { ...defaults(), ...this.g.settings }; // permainan yang datang belakangan
      }
      this.chat = (await ctx.storage.get('chat')) || [];
      if (this.g?.round) for (const s of [0, 1]) this.drawings[s] = await this.stored(this.g.round, s);
    });
  }

  /** Dipanggil saat membuat room baru. Mengembalikan false kalau kodenya masih dipakai. */
  async claim(code) {
    if (this.g) return false;
    this.g = {
      code, phase: 'lobby', at: [null, null], players: [null, null], game: 'gambar', settings: defaults(), total: ROUNDS, score: [0, 0], results: {},
      secrets: [[], []], used: [], gid: 0, round: 0, prompts: [], endsAt: 0, done: [false, false], ready: [false, false], stickers: {},
    };
    await this.save();
    await this.ctx.storage.setAlarm(Date.now() + IDLE);
    return true;
  }

  async fetch() {
    const [client, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server);
    return new Response(null, { status: 101, webSocket: client });
  }

  // ---------- penyimpanan & pengiriman ----------
  save() { return this.ctx.storage.put('g', this.g); }
  async stored(round, slot) { return JSON.parse((await this.ctx.storage.get(`d:${round}:${slot}`)) || '[]'); }
  saveDrawing(slot) { return this.ctx.storage.put(`d:${this.g.round}:${slot}`, JSON.stringify(this.drawings[slot])); }

  socketOf(slot) { return this.ctx.getWebSockets().find((w) => w.readyState === 1 && w.deserializeAttachment()?.slot === slot); }
  online(slot) { return !!this.socketOf(slot); }
  send(slot, msg) { try { this.socketOf(slot)?.send(JSON.stringify(msg)); } catch { /* sudah terputus */ } }

  // ---------- giliran ----------
  // Tebak Gambar dan Lanjut Gambar memakai satu kertas: hanya satu pemain yang menggambar per giliran.
  get solo() { return this.g.game === 'tebak' || this.g.game === 'lanjut'; }
  /** Pintu Ngeles: tidak ada yang menggambar, keduanya menebak soal yang sama. */
  get quiz() { return this.g.game === 'ngeles'; }
  get artist() { return this.solo && this.g.round ? (this.g.round + this.g.gid) % 2 : null; }
  /** Kursi yang gambarnya ada di ronde ini. */
  get drawers() { return this.quiz ? [] : this.solo ? [this.artist] : [0, 1]; }
  drawersOf(round) { return this.quiz ? [] : this.solo ? [(round + this.g.gid) % 2] : [0, 1]; }

  /** Prompt yang boleh dilihat kursi ini. Penebak hanya menerima garis kosong, tidak pernah katanya. */
  promptFor(slot) {
    const g = this.g, p = g.round ? g.prompts[g.round - 1] : null;
    if (!p) return null;
    if (this.quiz) { // jawaban, jebakan, dan alasan baru dikirim setelah soalnya selesai
      if (g.phase === 'reveal' || g.phase === 'final') return { q: p.q, trap: p.trap, text: p.text, why: p.why };
      return g.phase === 'draw' ? { q: p.q, mask: this.masked(p.text) } : null;
    }
    if (g.game !== 'tebak' || slot === this.artist || g.phase === 'reveal' || g.phase === 'final') return { text: p.text, by: p.by };
    return { mask: g.phase === 'draw' ? this.masked(p.text) : '' };
  }
  masked(word) { return [...word].map((c, i) => (!isLetter(c) || this.g.open.includes(i) ? c : '_')).join(''); }
  /** Di Pintu Ngeles, lawan hanya tahu ada yang terjebak atau hampir benar, tanpa tebakannya. */
  guessesFor(slot) { return (this.g.guesses ?? []).map((x) => (this.quiz && this.g.phase === 'draw' && x.by !== slot && x.v !== 'salah' ? { by: x.by, v: x.v } : x)); }

  view(slot) {
    const g = this.g;
    return {
      t: 'state', v: this.env.VERSION?.id || 'lokal', now: Date.now(), you: slot, code: g.code, phase: g.phase, at: g.at, game: g.game, artist: this.artist, settings: g.settings[g.game], rounds: g.total, gid: g.gid, round: g.round,
      prompt: this.promptFor(slot), prompts: g.phase === 'final' ? g.prompts.map(({ alt, ...p }) => p) : null,
      guesses: this.guessesFor(slot), swapped: !!g.swapped, score: g.score, results: g.results,
      endsAt: g.endsAt, done: g.done, ready: g.ready, stickers: g.stickers,
      players: g.players.map((p, s) => p && { name: p.name, online: this.online(s), secrets: g.secrets[s].length }),
      mySecrets: g.secrets[slot],
    };
  }
  broadcast() { for (const s of [0, 1]) this.send(s, this.view(s)); }
  hidden() { return this.g.game === 'gambar' && this.g.settings.gambar.surprise && (this.g.phase === 'draw' || this.g.phase === 'countdown'); }
  sendDrawing(to, of, round = this.g.round, ops = this.drawings[of], fin = false) { this.send(to, { t: 'draw', gid: this.g.gid, round, slot: of, ops, fin }); }
  async sendAll(to) { for (let r = 1; r <= this.g.total; r++) for (const s of this.drawersOf(r)) this.sendDrawing(to, s, r, await this.stored(r, s), true); }

  // ---------- pesan dari pemain ----------
  async webSocketMessage(ws, raw) {
    if (typeof raw !== 'string' || raw.length > MAX_DRAWING) return;
    let m;
    try { m = JSON.parse(raw); } catch { return; }
    if (!m || typeof m !== 'object') return;
    if (!this.g) { ws.send('{"t":"gone"}'); ws.close(4004, 'tidak ada'); return; }
    if (m.t === 'hello') return this.join(ws, m);
    const slot = ws.deserializeAttachment()?.slot;
    if (slot !== 0 && slot !== 1) return;
    const g = this.g, other = 1 - slot;

    if (m.t === 'chat') return this.addText(slot, m);
    if (m.t === 'face') return this.setFace(slot, m.img);
    if (g.phase === 'draw' && this.drawers.includes(slot) && this.drawMessage(m, slot, other)) return;

    if (g.phase === 'lobby') {
      if (m.t !== 'pick') return;
      g.at[slot] = PERMAINAN.some((p) => p.id === m.id) ? m.id : null;
      this.tryEnter();
    } else if (m.t === 'lobby' && (g.phase === 'setup' || g.phase === 'final')) {
      this.reset('lobby');
      g.at = [null, null];
    } else if (g.phase === 'setup') {
      if (m.t === 'settings') {
        for (const o of permainan(g.game).options) if (o.values.some(([v]) => v === m[o.key])) g.settings[g.game][o.key] = m[o.key];
      } else if (m.t === 'secret' && Array.isArray(m.list)) {
        g.secrets[slot] = m.list.map((s) => text(s, 80)).filter(Boolean).slice(0, 3);
      } else if (m.t === 'start' && this.online(0) && this.online(1)) return this.start();
      else return;
    } else if (g.phase === 'countdown' && m.t === 'swap') { // ganti kata, sekali per giliran
      if (g.game !== 'tebak' || slot !== this.artist || g.swapped) return;
      g.swapped = true;
      g.prompts[g.round - 1] = this.word();
      g.endsAt = Date.now() + COUNTDOWN;
      await this.ctx.storage.setAlarm(g.endsAt);
    } else if (g.phase === 'draw' && g.game === 'tebak') {
      if (slot === this.artist) return;
      if (m.t === 'giveup') return this.endRound();
      const guess = m.t === 'guess' ? text(m.text, 40) : '';
      if (!guess) return;
      const p = g.prompts[g.round - 1], verdict = periksa(guess, [p.text, ...p.alt]);
      g.guesses = [...g.guesses, { text: guess, v: verdict }].slice(-40);
      if (verdict === 'benar') {
        const dur = g.settings.tebak.dur * 1000, left = Math.max(0, g.endsAt - Date.now()), points = [0, 0];
        points[slot] = 5 + Math.round((5 * left) / dur);
        points[this.artist] = 5;
        g.results[g.round] = { by: slot, points, sec: Math.max(1, Math.round((dur - left) / 1000)) };
        g.score = g.score.map((n, s) => n + points[s]);
        return this.endRound();
      }
    } else if (g.phase === 'draw' && this.quiz) {
      if (m.t === 'giveup') {
        g.done[slot] = !g.done[slot];
        if ([0, 1].every((s) => g.done[s] || !this.online(s))) return this.endRound();
      } else {
        const guess = m.t === 'guess' ? text(m.text, 40) : '';
        if (!guess || Date.now() > g.endsAt + GRACE) return;
        const p = g.prompts[g.round - 1], right = periksa(guess, [p.text]);
        const v = right !== 'benar' && periksa(guess, [p.trap]) === 'benar' ? 'jebak' : right;
        g.guesses = [...g.guesses, { by: slot, text: guess, v }].slice(-40);
        if (v === 'jebak') g.trapped[slot] = true;
        if (v === 'benar') {
          const dur = g.settings.ngeles.dur * 1000, left = Math.max(0, g.endsAt - Date.now()), points = [0, 0];
          points[slot] = 5 + Math.round((5 * left) / dur);
          g.results[g.round] = { by: slot, points, sec: Math.max(1, Math.round((dur - left) / 1000)) };
          g.score = g.score.map((n, s) => n + points[s]);
          return this.endRound();
        }
      }
    } else if (g.phase === 'draw' && g.game === 'lanjut') {
      if (m.t === 'done' && slot === this.artist) return this.endRound();
      return;
    } else if (g.phase === 'draw' && m.t === 'done') {
      g.done[slot] = !!m.v;
      if (g.done[0] && g.done[1]) return this.endRound();
    } else if (g.phase === 'reveal' && m.t === 'stick' && !this.quiz) {
      const list = (g.stickers[g.round] ||= []);
      if (list.filter((s) => s.by === slot).length >= 10) return;
      list.push({ by: slot, on: this.solo ? this.artist : other, k: int(m.k, 0, STICKERS - 1), x: int(m.x, 80, 920), y: int(m.y, 80, 920), r: int(m.r, -30, 30) });
    } else if (g.phase === 'reveal' && m.t === 'next') {
      g.ready[slot] = true;
      if ([0, 1].every((s) => g.ready[s] || !this.online(s))) return this.next();
    } else if (g.phase === 'final' && m.t === 'again') {
      this.reset('setup');
    } else return;
    await this.save();
    this.broadcast();
  }

  reset(phase) { Object.assign(this.g, { phase, round: 0, stickers: {}, results: {}, score: [0, 0], guesses: [], ready: [false, false], done: [false, false] }); }

  /** Permainan dibuka kalau keduanya hadir dan memilih permainan yang sama. */
  tryEnter() {
    const g = this.g, id = g.at[0];
    if (g.phase !== 'lobby' || !id || id !== g.at[1] || !this.online(0) || !this.online(1)) return;
    g.game = id;
    this.reset('setup');
  }

  /** Gambar karakter milik pemain. Ikut terhapus bersama room. */
  async setFace(slot, img) {
    const ok = typeof img === 'string' && img.length <= 400_000 && /^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/]+=*$/.test(img);
    if (!ok && img !== null) return;
    await (ok ? this.ctx.storage.put('face:' + slot, img) : this.ctx.storage.delete('face:' + slot));
    const faces = await this.faces();
    for (const s of [0, 1]) this.send(s, { t: 'faces', faces });
  }
  async faces() { return Promise.all([0, 1].map(async (s) => (await this.ctx.storage.get('face:' + s)) ?? null)); }

  // ---------- obrolan ----------
  /** Selama kata rahasia belum selesai, penggambar tidak boleh membocorkannya. */
  guarding(slot) { return this.g.game === 'tebak' && slot === this.artist && (this.g.phase === 'countdown' || this.g.phase === 'draw'); }
  async addText(slot, m) {
    const id = text(m.id, 40), body = text(m.text, 300);
    if (!id || !body) return;
    // Di Pintu Ngeles belum ada yang tahu jawabannya. Jawaban yang benar masuk lewat kolom tebakan, bukan obrolan.
    if (this.guarding(slot) || (this.quiz && this.g.phase === 'draw')) {
      const p = this.g.prompts[this.g.round - 1];
      if (memuat(body, [p.text, ...(p.alt ?? [])])) return this.send(slot, { t: 'chatno', id });
    }
    return this.addChat({ id, by: slot, text: body });
  }
  async addChat(c) {
    const twin = this.chat.find((x) => x.id === c.id); // dikirim ulang setelah sambungan putus
    if (twin) return this.send(c.by, { t: 'chat', m: twin });
    c.at = Math.max(Date.now(), (this.chat.at(-1)?.at ?? 0) + 1);
    this.chat.push(c);
    const voices = this.chat.filter((x) => x.sec), old = new Set([...this.chat.slice(0, -MAX_CHAT), ...voices.slice(0, -MAX_VOICES)]);
    this.chat = this.chat.filter((x) => !old.has(x));
    for (const s of [0, 1]) this.send(s, { t: 'chat', m: c });
    for (const x of old) if (x.sec) await this.ctx.storage.delete('vn:' + x.id);
    await this.ctx.storage.put('chat', this.chat);
  }
  /** Voice note datang lewat HTTP, supaya kiriman besar tidak menahan goresan live. Mengembalikan kode status HTTP. */
  async addVoice(pid, id, sec, type, data) {
    const slot = this.g ? this.g.players.findIndex((p) => p && p.pid === pid) : -1;
    if (slot < 0) return 404;
    if (this.guarding(slot)) return 409; // isinya tidak bisa diperiksa, jadi menunggu katanya selesai
    if (!this.chat.some((x) => x.id === id)) await this.ctx.storage.put('vn:' + id, { type, data });
    await this.addChat({ id, by: slot, sec: int(sec, 1, 60) });
    return 200;
  }
  async voice(id) { return (await this.ctx.storage.get('vn:' + id)) ?? null; }

  /** Goresan live. Mengembalikan true kalau pesannya sudah ditangani. */
  drawMessage(m, slot, other) {
    const list = this.drawings[slot];
    const relay = (msg) => this.send(other, this.hidden() ? { t: 'busy' } : { ...msg, slot });
    const commit = (op) => {
      if (list.length >= 3000) return;
      list.push(op);
      this.saveDrawing(slot);
    };
    switch (m.t) {
      case 's': { // potongan goresan
        const op = cleanOp({ ...m, k: 's' });
        if (!op) return true;
        const cur = this.live[slot];
        if (cur?.i === op.i) { if (cur.p.length < 8000) cur.p.push(...op.p); } else this.live[slot] = op;
        relay({ t: 's', ...op });
        return true;
      }
      case 'e': { // goresan selesai; n dipakai untuk memastikan tidak ada titik yang hilang
        const cur = this.live[slot];
        this.live[slot] = null;
        if (!cur || cur.i !== m.i || cur.p.length !== m.n) { this.send(slot, { t: 'need' }); return true; }
        commit(cur);
        relay({ t: 'e', i: cur.i });
        return true;
      }
      case 'op': {
        const op = cleanOp(m.op);
        if (op && op.k !== 's' && !(op.k === 'c' && this.g.game === 'lanjut')) { commit(op); relay({ t: 'op', op }); }
        return true;
      }
      case 'undo':
        if (!list.length) return true;
        list.pop();
        this.saveDrawing(slot);
        relay({ t: 'undo' });
        return true;
      case 'mine': // gambar lengkap, dikirim setelah tersambung ulang
        if (m.round !== this.g.round || m.gid !== this.g.gid || !Array.isArray(m.ops)) return true;
        this.live[slot] = null;
        this.drawings[slot] = m.ops.slice(0, 3000).map(cleanOp).filter(Boolean);
        this.saveDrawing(slot);
        if (!this.hidden()) this.sendDrawing(other, slot);
        return true;
    }
    return false;
  }

  async join(ws, m) {
    const g = this.g, pid = text(m.pid, 40), name = text(m.name, 14) || 'Tanpa Nama';
    if (!pid) return;
    let slot = g.players.findIndex((p) => p?.pid === pid);
    if (slot < 0) slot = g.players.findIndex((p) => !p);
    // Ganti HP atau hapus data browser: boleh menempati kursi yang sedang kosong.
    if (slot < 0) slot = [0, 1].findIndex((s) => !this.online(s));
    if (slot < 0) { ws.send('{"t":"full"}'); ws.close(4003, 'penuh'); return; }
    const old = this.socketOf(slot);
    if (old && old !== ws) { old.serializeAttachment(null); old.send('{"t":"replaced"}'); old.close(4001, 'dibuka di tempat lain'); }
    ws.serializeAttachment({ slot });
    if (g.players[slot]?.pid !== pid) { await this.ctx.storage.delete('face:' + slot); g.at[slot] = null; }
    g.players[slot] = { pid, name };
    this.live[slot] = null;
    this.tryEnter();
    await this.save();
    this.broadcast();
    this.send(slot, { t: 'chats', list: this.chat });
    const faces = await this.faces();
    for (const s of [0, 1]) this.send(s, { t: 'faces', faces, fresh: s === slot });
    if (g.phase === 'final') {
      await this.sendAll(slot);
    } else if (g.round && this.solo) {
      // Lanjut Gambar: kertasnya adalah gabungan semua giliran sebelumnya.
      if (g.game === 'lanjut') for (let r = 1; r < g.round; r++) for (const s of this.drawersOf(r)) this.sendDrawing(slot, s, r, await this.stored(r, s), true);
      this.sendDrawing(slot, this.artist);
    } else if (g.round && !this.quiz) {
      this.sendDrawing(slot, slot);
      if (!this.hidden()) this.sendDrawing(slot, 1 - slot);
    }
    if (g.phase === 'lobby' || g.phase === 'setup') await this.ctx.storage.setAlarm(Date.now() + IDLE);
  }

  async webSocketClose(ws) {
    const had = ws.deserializeAttachment();
    ws.serializeAttachment(null);
    if (!this.g || !had) return;
    this.live[had.slot] = null;
    // Yang tersisa tidak perlu menunggu orang yang sudah pergi.
    if (this.g.phase === 'reveal' && this.online(1 - had.slot) && this.g.ready[1 - had.slot]) return this.next();
    if (this.g.phase === 'draw' && this.quiz && this.online(1 - had.slot) && this.g.done[1 - had.slot]) return this.endRound();
    this.broadcast();
  }
  webSocketError(ws) { return this.webSocketClose(ws); }

  // ---------- jalannya permainan ----------
  /** Mengambil yang belum pernah keluar di room ini. */
  fresh(pool) {
    const g = this.g;
    let left = pool.filter((p) => !g.used.includes(p));
    if (!left.length) { g.used = g.used.filter((u) => !pool.includes(u)); left = pool; }
    const p = shuffle(left)[0];
    g.used.push(p);
    return p;
  }
  word() {
    const cat = this.g.settings.tebak.cat;
    const [text, ...alt] = this.fresh(cat === 'campur' ? Object.values(KATA).flat() : KATA[cat]).split('|');
    return { text, alt };
  }
  riddle() { return urai(this.fresh(SOAL)); }
  /** Huruf yang terbuka sejak awal cocok untuk jebakan maupun jawaban benar. Minimal setengah kata tetap tertutup. */
  firstLetters() {
    if (!this.quiz) return [];
    const p = this.g.prompts[this.g.round - 1];
    return shuffle(kembar(p)).slice(0, p.text.length - Math.max(2, Math.floor(p.text.length / 2)));
  }
  /** Prompt Gambar Bareng: titipan pemain dulu, sisanya dari daftar. */
  sharedPrompts() {
    const g = this.g;
    const mine = shuffle([0, 1]).flatMap((s) => shuffle(g.secrets[s]).map((t, n) => ({ t, s, n }))).sort((a, b) => a.n - b.n);
    const custom = mine.slice(0, ROUNDS);
    for (const c of custom) g.secrets[c.s].splice(g.secrets[c.s].indexOf(c.t), 1);
    const picks = custom.map((c) => ({ text: c.t, by: g.players[c.s].name }));
    for (let i = picks.length; i < ROUNDS; i++) {
      const cat = g.settings.gambar.cat;
      picks.push({ text: this.fresh(cat === 'konyol' || (cat === 'campur' && i % 2 === 0) ? KONYOL : DIA) });
    }
    return shuffle(picks);
  }

  async start() {
    const g = this.g, set = g.settings[g.game];
    this.reset('setup');
    g.gid++; // ikut menentukan siapa yang menggambar duluan, jadi bergantian setiap main
    g.total = { gambar: ROUNDS, tebak: set.words, lanjut: set.rounds * 2, ngeles: set.words }[g.game];
    g.prompts = g.game === 'gambar' ? this.sharedPrompts() : g.game === 'tebak' ? Array.from({ length: g.total }, () => this.word()) : this.quiz ? Array.from({ length: g.total }, () => this.riddle()) : [];
    return this.next();
  }

  async next() {
    const g = this.g;
    if (g.round >= g.total) {
      g.phase = 'final';
      await this.save();
      await this.ctx.storage.setAlarm(Date.now() + IDLE);
      this.broadcast();
      for (const to of [0, 1]) await this.sendAll(to);
      return;
    }
    g.round++;
    Object.assign(g, { phase: 'countdown', done: [false, false], ready: [false, false], guesses: [], trapped: [false, false], open: this.firstLetters(), swapped: false, endsAt: Date.now() + (g.game === 'lanjut' && g.round > 1 ? HANDOFF : COUNTDOWN) });
    g.given = g.open.length; // huruf bantuan dihitung setelah ini
    this.drawings = [[], []];
    this.live = [null, null];
    for (const s of [0, 1]) this.saveDrawing(s);
    await this.save();
    await this.ctx.storage.setAlarm(g.endsAt);
    this.broadcast();
  }

  async endRound() {
    const g = this.g;
    for (const s of [0, 1]) if (this.live[s]?.p.length) { this.drawings[s].push(this.live[s]); this.live[s] = null; this.saveDrawing(s); }
    if (g.game === 'lanjut') { // langsung ke giliran berikutnya
      for (const to of [0, 1]) this.sendDrawing(to, this.artist, g.round, this.drawings[this.artist], true);
      return this.next();
    }
    if (this.quiz) { g.results[g.round] ||= { by: null, points: [0, 0] }; g.results[g.round].trapped = g.trapped; }
    g.phase = 'reveal';
    g.endsAt = 0;
    await this.save();
    await this.ctx.storage.setAlarm(Date.now() + IDLE);
    this.broadcast();
    for (const to of [0, 1]) for (const of of this.drawers) this.sendDrawing(to, of);
  }

  /** Tebak Gambar dan Pintu Ngeles: huruf bantuan dibuka saat waktunya tinggal setengah, lalu seperempat. */
  hintTimes() {
    const g = this.g, dur = g.settings[g.game].dur * 1000, letters = [...g.prompts[g.round - 1].text].filter(isLetter).length;
    return [0.5, 0.25].slice(0, letters < 3 ? 0 : letters < 6 ? 1 : 2).map((k) => g.endsAt - k * dur);
  }
  nextDrawAlarm() {
    const g = this.g, hint = g.game === 'tebak' || this.quiz ? this.hintTimes()[g.open.length - (g.given ?? 0)] : null;
    return this.ctx.storage.setAlarm(hint ?? g.endsAt + GRACE);
  }
  openHints(now) {
    const g = this.g, word = g.prompts[g.round - 1].text;
    for (const t of this.hintTimes().slice(g.open.length - (g.given ?? 0))) {
      if (now < t - 50) break;
      const closed = [...word].map((c, i) => i).filter((i) => isLetter(word[i]) && !g.open.includes(i));
      g.open.push(g.open.length ? shuffle(closed)[0] : closed[0]);
    }
  }

  async alarm() {
    const g = this.g, now = Date.now();
    if (!g) return;
    if (g.phase === 'countdown') {
      if (now < g.endsAt - 50) return this.ctx.storage.setAlarm(g.endsAt);
      g.phase = 'draw';
      g.endsAt = now + g.settings[g.game].dur * 1000;
      await this.save();
      await this.nextDrawAlarm();
      return this.broadcast();
    }
    if (g.phase === 'draw') {
      if (now < g.endsAt) {
        if (g.game === 'tebak' || this.quiz) { this.openHints(now); await this.save(); this.broadcast(); }
        return this.nextDrawAlarm();
      }
      return this.endRound();
    }
    if (this.ctx.getWebSockets().length) return this.ctx.storage.setAlarm(now + IDLE);
    await this.ctx.storage.deleteAll();
    this.g = null;
    this.chat = [];
  }
}
