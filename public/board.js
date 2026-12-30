// Mesin kanvas. Setiap gambar adalah daftar langkah (op) pada bidang 1000x1000,
// jadi hasilnya sama di HP dan laptop, dan undo cukup membuang langkah terakhir.
export const SIZE = 1000;
export const COLORS = ['#141021', '#ffffff', '#8b8794', '#e8432e', '#ff8a2a', '#ffc93c', '#5cb338', '#1e7f86', '#4aa8ff', '#5a3fb5', '#ff8fbd', '#8a4b2a'];
export const COLOR_NAMES = ['hitam', 'putih', 'abu-abu', 'merah', 'oranye', 'kuning', 'hijau', 'hijau laut', 'biru', 'ungu', 'merah muda', 'cokelat'];
export const WIDTHS = [6, 16, 36, 80];
const PAPER = '#ffffff';
const STEP = 8, KEEP = 3;

function blank() {
  const c = document.createElement('canvas');
  c.width = c.height = SIZE;
  return c;
}

export class Board {
  constructor(canvas) {
    canvas.width = canvas.height = SIZE;
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { willReadFrequently: true });
    this.reset();
  }
  /** `base` adalah jumlah langkah awal yang tidak boleh di-undo (giliran sebelumnya di Lanjut Gambar). */
  reset(ops = [], base = 0) { this.ops = ops; this.base = base; this.live = null; this.marks = []; this.redraw(); }
  /** Seperti reset, tetapi tidak menggambar ulang kalau isinya sudah sama. */
  sync(ops, base = 0) {
    if (this.live) this.end();
    if (ops.length !== this.ops.length || ops.some((o, i) => o.i !== this.ops[i].i || o.p?.length !== this.ops[i].p?.length)) return this.reset([...ops], base);
    this.base = base;
  }
  get own() { return this.ops.slice(this.base); }
  wipe() { this.ctx.fillStyle = PAPER; this.ctx.fillRect(0, 0, SIZE, SIZE); }

  redraw() {
    this.marks = this.marks.filter((m) => m.n <= this.ops.length);
    const from = this.marks.at(-1);
    if (from) this.ctx.drawImage(from.c, 0, 0); else this.wipe();
    for (let i = from ? from.n : 0; i < this.ops.length; i++) { this.paint(this.ops[i]); this.mark(i + 1); }
  }
  mark(n) {
    if (n % STEP) return;
    const c = this.marks.length >= KEEP ? this.marks.shift().c : blank();
    c.getContext('2d').drawImage(this.canvas, 0, 0);
    this.marks.push({ n, c });
  }

  add(op) { this.paint(op); this.ops.push(op); this.mark(this.ops.length); }
  undo() { if (this.ops.length <= this.base) return; this.ops.pop(); this.redraw(); }

  begin(op) { this.live = { ...op, k: 's', p: [] }; }
  extend(p) { const from = this.live.p.length; this.live.p.push(...p); this.stroke(this.live, from); }
  end() { const op = this.live; this.live = null; if (op?.p.length) { this.ops.push(op); this.mark(this.ops.length); } return op; }

  paint(op) {
    if (op.k === 's') this.stroke(op, 0);
    else if (op.k === 'f') this.fill(op);
    else this.wipe();
  }

  /** Menggambar goresan mulai titik ke-`from`, dihaluskan lewat titik tengah. */
  stroke(op, from) {
    const { ctx } = this, p = op.p;
    ctx.strokeStyle = ctx.fillStyle = op.c < 0 ? PAPER : COLORS[op.c];
    ctx.lineWidth = WIDTHS[op.w];
    ctx.lineCap = ctx.lineJoin = 'round';
    for (let i = from; i < p.length; i += 2) {
      if (i === 0) { ctx.beginPath(); ctx.arc(p[0], p[1], WIDTHS[op.w] / 2, 0, 7); ctx.fill(); continue; }
      const x = p[i - 2], y = p[i - 1], mx = (x + p[i]) / 2, my = (y + p[i + 1]) / 2;
      ctx.beginPath();
      if (i === 2) ctx.moveTo(x, y); else ctx.moveTo((p[i - 4] + x) / 2, (p[i - 3] + y) / 2);
      ctx.quadraticCurveTo(x, y, mx, my);
      ctx.stroke();
    }
  }

  fill({ x, y, c }) {
    const img = this.ctx.getImageData(0, 0, SIZE, SIZE), d = img.data, N = SIZE * SIZE;
    const s = (y * SIZE + x) * 4, r = d[s], g = d[s + 1], b = d[s + 2];
    const hex = parseInt(COLORS[c].slice(1), 16), R = hex >> 16, G = (hex >> 8) & 255, B = hex & 255;
    if (Math.abs(R - r) + Math.abs(G - g) + Math.abs(B - b) < 6) return;
    const seen = new Uint8Array(N), stack = [y * SIZE + x];
    const same = (i) => { const j = i * 4; return Math.abs(d[j] - r) + Math.abs(d[j + 1] - g) + Math.abs(d[j + 2] - b) < 110; };
    while (stack.length) {
      let i = stack.pop();
      if (seen[i]) continue;
      const row = Math.floor(i / SIZE) * SIZE;
      while (i > row && !seen[i - 1] && same(i - 1)) i--;
      let up = false, down = false;
      for (; i < row + SIZE && !seen[i] && same(i); i++) {
        seen[i] = 1;
        const u = i - SIZE, v = i + SIZE;
        if (u >= 0 && !seen[u] && same(u)) { if (!up) stack.push(u); up = true; } else up = false;
        if (v < N && !seen[v] && same(v)) { if (!down) stack.push(v); down = true; } else down = false;
      }
    }
    // Lebarkan 1 piksel supaya tidak ada pinggiran putih di sebelah garis.
    for (let i = 0; i < N; i++) {
      const cx = i % SIZE;
      if (seen[i] || (cx && seen[i - 1]) || (cx < SIZE - 1 && seen[i + 1]) || (i >= SIZE && seen[i - SIZE]) || (i + SIZE < N && seen[i + SIZE])) {
        const j = i * 4; d[j] = R; d[j + 1] = G; d[j + 2] = B;
      }
    }
    this.ctx.putImageData(img, 0, 0);
  }
}

/** Gambar jadi (tanpa interaksi) dari daftar langkah. */
export function render(ops) {
  const b = new Board(blank());
  b.reset(ops);
  return b.canvas;
}
