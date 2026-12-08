// Floating gallery: one requestAnimationFrame loop, transforms only.
const rnd = (a, b) => a + Math.random() * (b - a);
const sign = () => (Math.random() < 0.5 ? -1 : 1);
const MIN_Y = 58; // keeps drawings clear of the count / pause buttons

export function createGallery(stage, { max = 30, onOpen, paused = false } = {}) {
  const items = new Map();
  let isPaused = paused, last = performance.now();
  const baseSize = () => Math.max(78, Math.min(170, stage.clientWidth / (stage.clientWidth < 600 ? 4.2 : 7)));

  function place(a) { // pick the roomiest of a few random spots to limit overlap
    const w = stage.clientWidth, h = stage.clientHeight; let best, bd = -1;
    for (let i = 0; i < 14; i++) {
      const x = rnd(0, Math.max(1, w - a.size)), y = rnd(MIN_Y, Math.max(MIN_Y + 1, h - a.size - 14));
      let d = 1e9; for (const o of items.values()) d = Math.min(d, Math.hypot(x - o.x, y - o.y));
      if (d > bd) { bd = d; best = [x, y]; }
    }
    [a.x, a.y] = best;
  }

  const draw = (a) => {
    a.el.style.transform = `translate3d(${a.x.toFixed(1)}px,${(a.y + Math.sin(a.ph) * 12).toFixed(1)}px,0) rotate(${(a.rot + Math.sin(a.ph * 0.7) * 4).toFixed(1)}deg) scale(${a.scale.toFixed(3)})`;
  };

  function add(art) {
    if (items.has(art.id)) return;
    if (items.size >= max) remove(items.keys().next().value);
    const size = baseSize() * rnd(0.85, 1.15);
    const el = document.createElement('button');
    el.type = 'button'; el.className = 'float-art'; el.style.width = size + 'px';
    el.setAttribute('aria-label', `${art.artwork_title} by ${art.artist_name}`);
    const img = new Image(); img.src = art.image_url; img.alt = ''; img.decoding = 'async'; img.draggable = false;
    el.append(img);
    const a = { art, el, size, x: 0, y: 0, vx: rnd(0.15, 0.45) * sign(), vy: rnd(0.1, 0.35) * sign(),
      rot: rnd(-12, 12), vr: rnd(0.02, 0.08) * sign(), ph: rnd(0, 6.28), sp: rnd(0.6, 1.4),
      speed: isPaused ? 0 : 1, scale: 0, hover: false };
    place(a);
    el.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') a.hover = true; });
    el.addEventListener('pointerleave', () => { a.hover = false; });
    el.addEventListener('focus', () => { if (el.matches(':focus-visible')) a.hover = true; });
    el.addEventListener('blur', () => { a.hover = false; });
    el.addEventListener('click', () => onOpen?.(art, el));
    items.set(art.id, a); stage.append(el); draw(a);
    requestAnimationFrame(() => el.classList.add('in'));
  }

  function remove(id) {
    const a = items.get(id); if (!a) return;
    items.delete(id); a.el.classList.remove('in'); setTimeout(() => a.el.remove(), 1200);
  }

  function tick(now) {
    const dt = Math.min(3, (now - last) / 16.67); last = now;
    const w = stage.clientWidth, h = stage.clientHeight, L = [...items.values()];
    for (const a of L) {
      a.speed += ((isPaused ? 0 : a.hover ? 0.1 : 1) - a.speed) * Math.min(1, 0.08 * dt); // eased slow-down
      a.scale += ((a.hover ? 1.18 : 1) - a.scale) * Math.min(1, 0.1 * dt);
      const k = a.speed * dt;
      a.x += a.vx * k; a.y += a.vy * k; a.rot += a.vr * k; a.ph += 0.015 * a.sp * k;
      if (a.x < 0) { a.x = 0; a.vx = Math.abs(a.vx); } else if (a.x > w - a.size) { a.x = Math.max(0, w - a.size); a.vx = -Math.abs(a.vx); }
      const maxY = h - a.size - 14;
      if (a.y < MIN_Y) { a.y = MIN_Y; a.vy = Math.abs(a.vy); } else if (a.y > maxY) { a.y = Math.max(MIN_Y, maxY); a.vy = -Math.abs(a.vy); }
    }
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { // soft repulsion
      const p = L[i], q = L[j];
      const dx = q.x + q.size / 2 - (p.x + p.size / 2), dy = q.y + q.size / 2 - (p.y + p.size / 2);
      const d = Math.hypot(dx, dy) || 1, min = (p.size + q.size) * 0.45;
      if (d < min) { const f = ((min - d) / min) * 0.02 * dt, nx = dx / d, ny = dy / d; p.vx -= nx * f; p.vy -= ny * f; q.vx += nx * f; q.vy += ny * f; }
    }
    for (const a of L) {
      const s = Math.hypot(a.vx, a.vy) || 0.001, c = s > 0.55 ? 0.55 / s : s < 0.15 ? 0.15 / s : 1;
      a.vx *= c; a.vy *= c; draw(a);
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  return {
    add, remove,
    set(list) { list.forEach((art, i) => setTimeout(() => add(art), i * 180)); }, // gentle staggered entrance
    setPaused(v) { isPaused = v; },
  };
}
