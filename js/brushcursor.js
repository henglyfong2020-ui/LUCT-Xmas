// A circle that shows the real brush / eraser size on the canvas:
// follows the mouse, follows a finger while drawing, and flashes in the middle while the slider moves.
export class BrushCursor {
  constructor(pad, wrap) {
    this.pad = pad; this.wrap = wrap; this.t = 0;
    this.el = document.createElement('div'); this.el.className = 'brush-ring'; this.el.hidden = true;
    wrap.append(this.el);
    const c = pad.c, move = (e) => this.at(e.clientX, e.clientY);
    ['pointerenter', 'pointerdown', 'pointermove'].forEach((t) => c.addEventListener(t, move));
    ['pointerleave', 'pointercancel'].forEach((t) => c.addEventListener(t, () => this.hide()));
    c.addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') this.hide(); });
  }
  diameter() { // size on screen = stroke size scaled by how big the canvas is displayed
    return Math.max(10, this.pad.size * this.pad.c.getBoundingClientRect().width / this.pad.c.width);
  }
  at(x, y) {
    clearTimeout(this.t);
    const w = this.wrap.getBoundingClientRect(), d = this.diameter(), s = this.el.style, p = this.pad;
    s.width = s.height = d + 'px';
    s.transform = `translate(${x - w.left - d / 2}px,${y - w.top - d / 2}px)`;
    s.background = p.tool === 'eraser' ? 'rgba(255,255,255,.35)' : p.color + '40';
    this.el.classList.toggle('eraser', p.tool === 'eraser');
    this.el.hidden = false;
  }
  preview() { // show the size in the middle of the canvas for a moment
    const r = this.pad.c.getBoundingClientRect();
    this.at(r.left + r.width / 2, r.top + r.height / 2);
    this.t = setTimeout(() => this.hide(), 1000);
  }
  hide() { this.el.hidden = true; }
}
