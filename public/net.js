// Sambungan ke room, dengan sambung ulang otomatis.
export class Net {
  constructor(code, hello, on) { Object.assign(this, { code, hello, on, tries: 0, open: false, dead: false }); this.connect(); 
    this.wake = () => { if (document.visibilityState === 'visible') this.check(); };
    document.addEventListener('visibilitychange', this.wake);
    addEventListener('online', this.wake);
    this.beat = setInterval(() => this.check(), 15000);
  }
  connect() {
    clearTimeout(this.timer);
    const ws = (this.ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws/${this.code}`));
    ws.onopen = () => { ws.send(JSON.stringify({ t: 'hello', ...this.hello })); };
    ws.onmessage = (e) => {
      if (ws !== this.ws) return;
      clearTimeout(this.wait);
      if (e.data === 'pong') return;
      if (!this.open) { this.open = true; this.tries = 0; this.on({ t: 'online' }); }
      this.on(JSON.parse(e.data));
    };
    ws.onclose = () => { if (ws === this.ws) this.lost(); };
  }
  lost() {
    if (this.dead) return;
    this.ws = null;
    clearTimeout(this.wait);
    this.open = false;
    this.on({ t: 'offline', tries: this.tries });
    this.timer = setTimeout(() => this.connect(), Math.min(8000, 400 * 2 ** this.tries++));
  }
  /** HP sering memutus sambungan diam-diam saat layar mati, jadi kita tanya dulu. */
  check() {
    if (this.dead) return;
    if (!this.ws) return this.connect();
    if (this.ws.readyState !== 1) return;
    clearTimeout(this.wait);
    this.ws.send('ping');
    this.wait = setTimeout(() => { const w = this.ws; this.lost(); w?.close(); }, 5000);
  }
  send(m) { if (this.open && this.ws?.readyState === 1) { this.ws.send(JSON.stringify(m)); return true; } return false; }
  close() { this.dead = true; clearInterval(this.beat); clearTimeout(this.timer); clearTimeout(this.wait); document.removeEventListener('visibilitychange', this.wake); removeEventListener('online', this.wake); this.ws?.close(); }
}
