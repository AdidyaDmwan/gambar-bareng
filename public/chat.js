// Obrolan dalam room: chat teks dan voice note.
const $ = (s) => document.querySelector(s);
const MAX_SEC = 60;
const PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3 21 12 6 21Z"/></svg>', PAUSE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h5v16H5ZM14 4h5v16h-5Z"/></svg>';
const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const el = (tag, className, textContent = '') => Object.assign(document.createElement(tag), { className, textContent });

export class Chat {
  constructor(app) {
    Object.assign(this, { app, list: [], waiting: [], clips: new Map(), rec: null, code: null });
    this.audio = new Audio();
    this.audio.ontimeupdate = () => this.paintPlayer();
    this.audio.onplay = this.audio.onpause = () => this.paintPlayer();
    this.audio.onended = () => { this.playing = null; this.paintPlayer(); };
    for (const b of document.querySelectorAll('[data-chat]')) b.onclick = () => this.toggle(!this.open, b);
    $('#chatToast').onclick = () => this.toggle(true);
    $('#chatClose').onclick = () => this.toggle(false);
    $('#chat').onkeydown = (e) => { if (e.key === 'Escape') this.toggle(false); };
    $('#chatForm').onsubmit = (e) => { e.preventDefault(); this.write(); };
    $('#recStart').onclick = () => this.record();
    $('#recCancel').onclick = () => this.stopRecording(false);
    $('#recSend').onclick = () => this.stopRecording(true);
    // Keyboard HP mengecilkan panel: pesan terakhir tetap terlihat.
    const log = $('#chatLog');
    let end = true;
    log.onscroll = () => { if (log.clientHeight === +log.dataset.h) end = log.scrollHeight - log.scrollTop - log.clientHeight < 60; };
    new ResizeObserver(() => { log.dataset.h = log.clientHeight; if (end) log.scrollTop = log.scrollHeight; }).observe(log);
    document.addEventListener('visibilitychange', () => this.seen());
  }
  get open() { return !$('#chat').hidden; }
  /** Sedang mengetik atau merekam, jadi fokusnya jangan direbut. */
  busy() { return !!this.rec || $('#chat').contains(document.activeElement); }

  toggle(open, opener) {
    if (open && !this.app.state()) return;
    if (!open && this.rec) this.stopRecording(false);
    $('#chat').hidden = !open;
    document.body.classList.toggle('chatting', open);
    if (open) {
      this.opener = opener;
      this.render();
      this.seen();
      (matchMedia('(pointer: fine)').matches ? $('#chatText') : $('#chatClose')).focus();
    } else if (this.opener?.checkVisibility()) this.opener.focus();
    else document.activeElement?.blur();
  }
  /** Dipanggil setiap keadaan room berubah. */
  update() {
    document.body.classList.add('inroom');
    this.flushVoices();
    if (this.open) this.renderNames();
  }
  reset() {
    this.toggle(false);
    this.audio.pause();
    for (const u of this.clips.values()) if (typeof u === 'string') URL.revokeObjectURL(u);
    Object.assign(this, { list: [], waiting: [], clips: new Map(), playing: null, code: null });
    $('#chatText').value = '';
    this.note('');
    document.body.classList.remove('inroom');
    this.badge();
    $('#chatToast').hidden = true;
  }
  note(msg) { clearTimeout(this.noteT); $('#chatNote').textContent = msg; if (msg) this.noteT = setTimeout(() => this.note(''), 6000); }

  // ---------- pesan masuk ----------
  load(list) {
    const { code } = this.app.state();
    if (this.code && this.code !== code) this.waiting = []; // pindah rumah
    this.code = code;
    this.list = list;
    this.waiting = this.waiting.filter((w) => !list.some((m) => m.id === w.id));
    for (const w of this.waiting) w.sent = false;
    for (const w of this.waiting) if (w.text) this.app.send({ t: 'chat', id: w.id, text: w.text });
    this.flushVoices();
    this.render();
    this.seen();
  }
  add(m) {
    this.waiting = this.waiting.filter((w) => w.id !== m.id);
    if (this.list.some((x) => x.id === m.id)) return this.render();
    this.list = [...this.list, m].slice(-100);
    this.render();
    this.seen();
    if (!this.open && m.by !== this.app.state().you) this.toast(m);
  }
  refused(id) {
    const w = this.waiting.find((x) => x.id === id);
    this.waiting = this.waiting.filter((x) => x.id !== id);
    if (w && !$('#chatText').value) $('#chatText').value = w.text;
    this.note(this.app.state()?.game === 'ngeles' ? 'Itu jawabannya! Tulis di kolom tebakan, bukan di sini.' : 'Itu kata rahasianya! Pesanmu tidak dikirim.');
    this.render();
  }
  toast(m) {
    const t = $('#chatToast');
    t.replaceChildren(el('b', '', this.app.who(m.by) + ': '), m.sec ? `voice note ${clock(m.sec)}` : m.text);
    t.hidden = false;
    clearTimeout(this.toastT);
    this.toastT = setTimeout(() => (t.hidden = true), 4500);
  }
  seen() {
    const last = this.list.at(-1);
    if (this.open && last && document.visibilityState === 'visible') { this.app.store.set('baca', `${this.code} ${last.at}`); $('#chatToast').hidden = true; }
    this.badge();
  }
  badge() {
    const [code, at] = (this.app.store.get('baca') || '').split(' '), from = code === this.code ? +at : 0, you = this.app.state()?.you;
    const n = this.list.filter((m) => m.by !== you && m.at > from).length;
    for (const b of document.querySelectorAll('[data-chat]')) {
      b.lastElementChild.hidden = !n; b.lastElementChild.textContent = n > 9 ? '9+' : n;
      b.setAttribute('aria-label', n ? `Buka obrolan, ${n} pesan baru` : 'Buka obrolan');
    }
    document.title = n ? `(${n}) Gambreng` : 'Gambreng';
  }

  // ---------- tampilan ----------
  render() {
    if (!this.open) return;
    const log = $('#chatLog'), { you } = this.app.state(), atEnd = log.scrollHeight - log.scrollTop - log.clientHeight < 60, last = this.waiting.at(-1)?.id ?? this.list.at(-1)?.id;
    const focus = log.contains(document.activeElement) ? document.activeElement.closest('[data-id]')?.dataset.id : null;
    const jump = atEnd || !log.children.length || (last !== this.shown && (this.waiting.at(-1) ?? this.list.at(-1))?.by !== 1 - you);
    log.replaceChildren(...[...this.list, ...this.waiting].map((m) => this.bubble(m, you)));
    if (!log.children.length) log.append(el('p', 'none', 'Belum ada pesan. Sapa duluan, atau kirim voice note.'));
    this.shown = last;
    this.renderNames();
    this.paintPlayer();
    if (jump) log.scrollTop = log.scrollHeight;
    if (focus) log.querySelector(`[data-id="${focus}"] button`)?.focus({ preventScroll: true });
  }
  bubble(m, you) {
    const mine = m.at === undefined || m.by === you, b = el('div', `msg${mine ? ' me' : ''}${m.at === undefined ? ' wait' : ''}`);
    b.dataset.id = m.id;
    if (m.sec) {
      const v = el('div', 'vn'), play = el('button', ''), bar = el('span', '');
      play.type = 'button';
      play.onclick = () => this.play(m);
      bar.append(el('i', ''));
      v.append(play, bar, el('b', '', clock(m.sec)));
      b.append(v);
    } else b.append(el('div', '', m.text));
    const small = el('small', '');
    if (!mine) small.dataset.by = m.by;
    small.dataset.when = m.at ? new Date(m.at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : '';
    b.append(small);
    return b;
  }
  renderNames() {
    for (const s of document.querySelectorAll('#chatLog small')) {
      const w = this.waiting.find((x) => x.id === s.parentNode.dataset.id);
      s.textContent = w ? (w.failed ? 'Gagal dikirim' : w.sec && this.app.guarding() ? 'Terkirim setelah kata ini selesai' : 'Mengirim…') : (s.dataset.by ? this.app.who(+s.dataset.by) + ', ' : '') + s.dataset.when;
    }
  }

  // ---------- mengirim ----------
  write() {
    const text = $('#chatText').value.trim();
    if (!text) return;
    const m = { id: crypto.randomUUID(), text };
    this.waiting.push(m);
    this.app.send({ t: 'chat', ...m }); // kalau sedang putus, dikirim ulang oleh load()
    $('#chatText').value = '';
    $('#chatText').focus();
    this.note('');
    this.render();
  }
  async flushVoices() {
    if (this.sending || this.app.guarding()) return;
    const w = this.waiting.find((x) => x.sec && !x.failed && !x.sent), { code } = this;
    if (!w || !code) return;
    this.sending = true;
    let status = 0;
    try {
      const res = await fetch(`/api/suara/${code}/${w.id}`, { method: 'POST', body: w.blob, headers: { 'Content-Type': w.blob.type, 'X-Pemain': this.app.pid, 'X-Detik': w.sec }, signal: AbortSignal.timeout(60000) });
      status = res.status;
    } catch { /* internet putus, dicoba lagi */ }
    this.sending = false;
    if (code !== this.code) return this.flushVoices();
    if (status === 200) w.sent = true; // dihapus dari antrean oleh add() saat pesannya muncul
    else if (status >= 400 && status < 500 && status !== 409) w.failed = true;
    this.render();
    clearTimeout(this.retryT);
    this.retryT = setTimeout(() => this.flushVoices(), status === 200 || w.failed ? 0 : 4000);
  }

  // ---------- merekam ----------
  async record() {
    if (this.rec) return;
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) return this.note('Browser ini tidak bisa merekam suara.');
    const rec = (this.rec = { chunks: [], ms: 0 });
    this.audio.pause();
    this.note('');
    let stream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); }
    catch (e) {
      if (this.rec === rec) { this.rec = null; this.note(e.name === 'NotAllowedError' ? 'Mikrofon belum diizinkan. Buka izin situs di browser, lalu izinkan mikrofon.' : 'Mikrofonnya tidak bisa dipakai. Cek apakah sedang dipakai aplikasi lain.'); }
      return;
    }
    if (this.rec !== rec) return stream.getTracks().forEach((t) => t.stop()); // panel sudah ditutup
    try {
      const mimeType = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus'].find((t) => MediaRecorder.isTypeSupported(t));
      rec.media = new MediaRecorder(stream, { mimeType, audioBitsPerSecond: 32000 });
      rec.media.ondataavailable = (e) => e.data.size && rec.chunks.push(e.data);
      rec.ended = new Promise((ok) => (rec.media.onstop = () => { rec.ms = performance.now() - rec.from; stream.getTracks().forEach((t) => t.stop()); ok(); }));
      rec.media.start();
    } catch { stream.getTracks().forEach((t) => t.stop()); this.rec = null; return this.note('Rekamannya gagal dimulai. Coba lagi.'); }
    rec.from = performance.now();
    $('#chatForm').hidden = true; $('#recBar').hidden = false; $('#recBar').classList.remove('full');
    $('#recTime').textContent = '0:00';
    $('#recSend').focus();
    rec.tick = setInterval(() => {
      const s = (performance.now() - rec.from) / 1000;
      if (rec.media.state === 'inactive' || s >= MAX_SEC) { clearInterval(rec.tick); if (rec.media.state !== 'inactive') rec.media.stop(); $('#recBar').classList.add('full'); this.note(s >= MAX_SEC ? 'Sudah 1 menit. Kirim, atau batalkan.' : 'Rekaman terhenti. Kirim, atau batalkan.'); }
      $('#recTime').textContent = clock(Math.min(s, MAX_SEC));
    }, 200);
  }
  async stopRecording(send) {
    const rec = this.rec;
    if (!rec) return;
    this.rec = null;
    clearInterval(rec.tick);
    $('#recBar').hidden = true; $('#chatForm').hidden = false;
    this.note('');
    if (!rec.media) return;
    if (rec.media.state !== 'inactive') rec.media.stop();
    await rec.ended;
    if (!send || !this.app.state()) return;
    const blob = new Blob(rec.chunks, { type: rec.media.mimeType.split(';')[0] });
    if (rec.ms < 500 || !blob.size) return this.note('Rekamannya terlalu pendek.');
    const w = { id: crypto.randomUUID(), sec: Math.min(MAX_SEC, Math.max(1, Math.round(rec.ms / 1000))), blob };
    this.clips.set(w.id, URL.createObjectURL(blob));
    this.waiting.push(w);
    this.render();
    this.flushVoices();
  }

  // ---------- memutar ----------
  async play(m) {
    if (this.rec) return;
    if (this.playing === m.id) return this.audio.paused ? this.audio.play().catch(() => {}) : this.audio.pause();
    this.audio.pause();
    this.playing = m.id;
    this.paintPlayer();
    try {
      if (!this.clips.has(m.id)) {
        const res = await fetch(`/api/suara/${this.code}/${m.id}`);
        if (!res.ok) throw new Error(res.status);
        this.clips.set(m.id, URL.createObjectURL(await res.blob()));
      }
      if (this.playing !== m.id) return;
      this.audio.src = this.clips.get(m.id);
      await this.audio.play();
    } catch (e) {
      if (this.playing !== m.id || e.name === 'AbortError') return;
      this.playing = null;
      this.paintPlayer();
      this.note(e.message === '404' ? 'Voice note itu sudah terhapus.' : 'Voice note gagal diputar. Coba lagi.');
    }
  }
  paintPlayer() {
    for (const v of document.querySelectorAll('#chatLog .vn')) {
      const id = v.parentNode.dataset.id, m = this.list.find((x) => x.id === id) ?? this.waiting.find((x) => x.id === id), on = this.playing === id, run = on && !this.audio.paused;
      const at = on && this.audio.src === this.clips.get(id) ? this.audio.currentTime : 0, [btn, bar, time] = v.children;
      if (btn.dataset.run !== String(run)) { btn.dataset.run = run; btn.innerHTML = run ? PAUSE : PLAY; btn.setAttribute('aria-label', run ? 'Jeda voice note' : `Putar voice note, ${m.sec} detik`); }
      bar.firstChild.style.transform = `scaleX(${Math.min(1, at / m.sec)})`;
      time.textContent = clock(on && at ? at : m.sec);
    }
  }
}
