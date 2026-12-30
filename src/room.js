import { DurableObject } from 'cloudflare:workers';
import { DIA, KONYOL } from './prompts.js';
import { PINTU } from '../public/pintu.js';

const ROUNDS = 3;
const COUNTDOWN = 5000;
const GRACE = 800; // waktu tambahan supaya goresan terakhir sempat sampai
const IDLE = 24 * 3600e3;
const MAX_DRAWING = 1_400_000;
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

/** Satu room untuk dua pemain. Server memegang fase, waktu, dan gambar. */
export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.live = [null, null];
    this.drawings = [[], []];
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
    ctx.blockConcurrencyWhile(async () => {
      this.g = (await ctx.storage.get('g')) || null;
      if (this.g) this.g.at ||= [null, null];
      if (this.g?.round) for (const s of [0, 1]) this.drawings[s] = await this.stored(this.g.round, s);
    });
  }

  /** Dipanggil saat membuat room baru. Mengembalikan false kalau kodenya masih dipakai. */
  async claim(code) {
    if (this.g) return false;
    this.g = {
      code, phase: 'lobby', at: [null, null], players: [null, null], settings: { dur: 120, surprise: false, cat: 'campur' },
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

  view(slot) {
    const g = this.g;
    return {
      t: 'state', now: Date.now(), you: slot, code: g.code, phase: g.phase, at: g.at, settings: g.settings, rounds: ROUNDS, gid: g.gid, round: g.round,
      prompt: g.round ? g.prompts[g.round - 1] : null, prompts: g.phase === 'final' ? g.prompts : null,
      endsAt: g.endsAt, done: g.done, ready: g.ready, stickers: g.stickers,
      players: g.players.map((p, s) => p && { name: p.name, online: this.online(s), secrets: g.secrets[s].length }),
      mySecrets: g.secrets[slot],
    };
  }
  broadcast() { for (const s of [0, 1]) this.send(s, this.view(s)); }
  hidden() { return this.g.settings.surprise && (this.g.phase === 'draw' || this.g.phase === 'countdown'); }
  sendDrawing(to, of, round = this.g.round, ops = this.drawings[of]) { this.send(to, { t: 'draw', gid: this.g.gid, round, slot: of, ops }); }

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

    if (m.t === 'face') return this.setFace(slot, m.img);
    if (g.phase === 'draw' && this.drawMessage(m, slot, other)) return;

    if (g.phase === 'lobby') {
      if (m.t !== 'pick') return;
      g.at[slot] = PINTU.some((p) => p.id === m.id) ? m.id : null;
      this.tryEnter();
    } else if (m.t === 'lobby' && (g.phase === 'setup' || g.phase === 'final')) {
      this.reset('lobby');
      g.at = [null, null];
    } else if (g.phase === 'setup') {
      if (m.t === 'settings') {
        if ([60, 120, 180].includes(m.dur)) g.settings.dur = m.dur;
        if (typeof m.surprise === 'boolean') g.settings.surprise = m.surprise;
        if (['campur', 'konyol', 'dia'].includes(m.cat)) g.settings.cat = m.cat;
      } else if (m.t === 'secret' && Array.isArray(m.list)) {
        g.secrets[slot] = m.list.map((s) => text(s, 80)).filter(Boolean).slice(0, 3);
      } else if (m.t === 'start' && this.online(0) && this.online(1)) return this.start();
      else return;
    } else if (g.phase === 'draw' && m.t === 'done') {
      g.done[slot] = !!m.v;
      if (g.done[0] && g.done[1]) return this.endRound();
    } else if (g.phase === 'reveal' && m.t === 'stick') {
      const list = (g.stickers[g.round] ||= []);
      if (list.filter((s) => s.by === slot).length >= 10) return;
      list.push({ by: slot, on: other, k: int(m.k, 0, STICKERS - 1), x: int(m.x, 80, 920), y: int(m.y, 80, 920), r: int(m.r, -30, 30) });
    } else if (g.phase === 'reveal' && m.t === 'next') {
      g.ready[slot] = true;
      if ([0, 1].every((s) => g.ready[s] || !this.online(s))) return this.next();
    } else if (g.phase === 'final' && m.t === 'again') {
      this.reset('setup');
    } else return;
    await this.save();
    this.broadcast();
  }

  reset(phase) { Object.assign(this.g, { phase, round: 0, stickers: {}, ready: [false, false], done: [false, false] }); }

  /** Pintu terbuka kalau keduanya hadir dan berdiri di pintu yang sama. */
  tryEnter() {
    const g = this.g, id = g.at[0];
    if (g.phase !== 'lobby' || id !== g.at[1] || !this.online(0) || !this.online(1)) return;
    if (PINTU.find((p) => p.id === id)?.open) this.reset('setup');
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
        if (op && op.k !== 's') { commit(op); relay({ t: 'op', op }); }
        return true;
      }
      case 'undo':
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
    const faces = await this.faces();
    for (const s of [0, 1]) this.send(s, { t: 'faces', faces, fresh: s === slot });
    if (g.phase === 'final') {
      for (let r = 1; r <= ROUNDS; r++) for (const s of [0, 1]) this.sendDrawing(slot, s, r, await this.stored(r, s));
    } else if (g.round) {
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
    this.broadcast();
  }
  webSocketError(ws) { return this.webSocketClose(ws); }

  // ---------- jalannya permainan ----------
  async start() {
    const g = this.g;
    const mine = shuffle([0, 1]).flatMap((s) => shuffle(g.secrets[s]).map((t, n) => ({ t, s, n }))).sort((a, b) => a.n - b.n);
    const custom = mine.slice(0, ROUNDS);
    for (const c of custom) g.secrets[c.s].splice(g.secrets[c.s].indexOf(c.t), 1);
    const picks = custom.map((c) => ({ text: c.t, by: g.players[c.s].name }));
    const fresh = (pool) => {
      let left = pool.filter((p) => !g.used.includes(p));
      if (!left.length) { g.used = g.used.filter((u) => !pool.includes(u)); left = pool; }
      const p = shuffle(left)[0];
      g.used.push(p);
      return { text: p };
    };
    for (let i = picks.length; i < ROUNDS; i++) {
      const cat = g.settings.cat;
      picks.push(fresh(cat === 'konyol' || (cat === 'campur' && i % 2 === 0) ? KONYOL : DIA));
    }
    g.prompts = shuffle(picks);
    g.gid++;
    g.round = 0;
    g.stickers = {};
    return this.next();
  }

  async next() {
    const g = this.g;
    if (g.round >= ROUNDS) {
      g.phase = 'final';
      await this.save();
      await this.ctx.storage.setAlarm(Date.now() + IDLE);
      this.broadcast();
      for (let r = 1; r <= ROUNDS; r++) for (const s of [0, 1]) { const ops = await this.stored(r, s); for (const to of [0, 1]) this.sendDrawing(to, s, r, ops); }
      return;
    }
    g.round++;
    Object.assign(g, { phase: 'countdown', done: [false, false], ready: [false, false], endsAt: Date.now() + COUNTDOWN });
    this.drawings = [[], []];
    this.live = [null, null];
    for (const s of [0, 1]) this.saveDrawing(s);
    await this.save();
    await this.ctx.storage.setAlarm(g.endsAt);
    this.broadcast();
  }

  async endRound() {
    const g = this.g;
    g.phase = 'reveal';
    g.endsAt = 0;
    for (const s of [0, 1]) if (this.live[s]?.p.length) { this.drawings[s].push(this.live[s]); this.live[s] = null; this.saveDrawing(s); }
    await this.save();
    await this.ctx.storage.setAlarm(Date.now() + IDLE);
    this.broadcast();
    for (const to of [0, 1]) for (const of of [0, 1]) this.sendDrawing(to, of);
  }

  async alarm() {
    const g = this.g, now = Date.now();
    if (!g) return;
    if (g.phase === 'countdown') {
      if (now < g.endsAt - 50) return this.ctx.storage.setAlarm(g.endsAt);
      g.phase = 'draw';
      g.endsAt = now + g.settings.dur * 1000;
      await this.save();
      await this.ctx.storage.setAlarm(g.endsAt + GRACE);
      return this.broadcast();
    }
    if (g.phase === 'draw') {
      if (now < g.endsAt) return this.ctx.storage.setAlarm(g.endsAt + GRACE);
      return this.endRound();
    }
    if (this.ctx.getWebSockets().length) return this.ctx.storage.setAlarm(now + IDLE);
    await this.ctx.storage.deleteAll();
    this.g = null;
  }
}
