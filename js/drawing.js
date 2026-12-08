// Stroke-based canvas: undo/redo just replay strokes, so memory stays tiny.
const SIZE = 800;
export class DrawingCanvas {
  constructor(canvas) {
    this.c = canvas; canvas.width = canvas.height = SIZE;
    this.x = canvas.getContext('2d'); this.x.lineCap = this.x.lineJoin = 'round';
    this.tool = 'brush'; this.size = 10; this.color = '#c8302f';
    this.strokes = []; this.redoStack = []; this.cur = null; this.onChange = () => {};
    canvas.addEventListener('pointerdown', (e) => this.down(e));
    canvas.addEventListener('pointermove', (e) => this.move(e));
    ['pointerup', 'pointercancel'].forEach((t) => canvas.addEventListener(t, () => this.up()));
  }
  pt(e) { const r = this.c.getBoundingClientRect(); return [(e.clientX - r.left) * SIZE / r.width, (e.clientY - r.top) * SIZE / r.height]; }
  stroke(s, from = 0) {
    const x = this.x, p = s.pts; x.save();
    x.globalCompositeOperation = s.tool === 'eraser' ? 'destination-out' : 'source-over';
    x.strokeStyle = x.fillStyle = s.color; x.lineWidth = s.size; x.beginPath();
    if (p.length === 1) { x.arc(p[0][0], p[0][1], s.size / 2, 0, 6.283); x.fill(); }
    else { x.moveTo(...p[Math.max(0, from - 1)]); for (let i = Math.max(1, from); i < p.length; i++) x.lineTo(...p[i]); x.stroke(); }
    x.restore();
  }
  down(e) {
    if (e.button > 0) return; e.preventDefault(); this.c.setPointerCapture(e.pointerId);
    this.cur = { tool: this.tool, size: this.size, color: this.color, pts: [this.pt(e)] }; this.stroke(this.cur);
  }
  move(e) {
    if (!this.cur) return; const n = this.cur.pts.length;
    for (const ev of (e.getCoalescedEvents?.() || [e])) this.cur.pts.push(this.pt(ev));
    this.stroke(this.cur, n);
  }
  up() { if (!this.cur) return; this.strokes.push(this.cur); this.cur = null; this.redoStack = []; this.onChange(); }
  render() {
    this.x.clearRect(0, 0, SIZE, SIZE);
    for (const s of this.strokes) s.clear ? this.x.clearRect(0, 0, SIZE, SIZE) : this.stroke(s);
    this.onChange();
  }
  undo() { if (this.strokes.length) { this.redoStack.push(this.strokes.pop()); this.render(); } }
  redo() { if (this.redoStack.length) { this.strokes.push(this.redoStack.pop()); this.render(); } }
  clear() { if (this.strokes.length) { this.strokes.push({ clear: true }); this.redoStack = []; this.render(); } }
  reset() { this.strokes = []; this.redoStack = []; this.render(); }
  isBlank() {
    const t = document.createElement('canvas'); t.width = t.height = 64;
    const g = t.getContext('2d'); g.drawImage(this.c, 0, 0, 64, 64);
    return !g.getImageData(0, 0, 64, 64).data.some((v, i) => i % 4 === 3 && v > 8);
  }
  toBlob({ size = 512, bg = null } = {}) {
    const t = document.createElement('canvas'); t.width = t.height = size; const g = t.getContext('2d');
    if (bg) { g.fillStyle = bg; g.fillRect(0, 0, size, size); }
    g.drawImage(this.c, 0, 0, size, size);
    return new Promise((r) => t.toBlob(r, 'image/png'));
  }
}
