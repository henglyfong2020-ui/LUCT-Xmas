export const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
let paused = reduce;
export const setPaused = (v) => { paused = v; };

export function buildLights(el) { // string of orange and white bulbs under the header
  if (!el) return;
  const n = Math.round(innerWidth / 38);
  for (let i = 0; i < n; i++) {
    const b = document.createElement('i');
    b.style.cssText = `--c:${i % 2 ? '#fff' : '#ff7a1a'};--d:${(i % 6) * 0.4}s;margin-top:${i % 2 ? 6 : 1}px`;
    el.append(b);
  }
}

export function buildStars(el, n = 38) {
  for (let i = 0; i < n; i++) {
    const s = document.createElement('i');
    s.style.cssText = `--s:${(2 + Math.random() * 3).toFixed(1)}px;--d:${(Math.random() * 4).toFixed(2)}s;left:${Math.random() * 100}%;top:${Math.random() * 100}%`;
    el.append(s);
  }
}

export function startSnow(canvas) {
  const g = canvas.getContext('2d'); let w, h, flakes = [], last = performance.now();
  const flake = (any) => ({ x: Math.random() * w, y: any ? Math.random() * h : -10, r: 1.5 + Math.random() * 3, v: 0.35 + Math.random() * 0.9, ph: Math.random() * 6.28, dr: 0.2 + Math.random() * 0.6, o: Math.random() < 0.22 });
  const draw = () => { // white flakes (outlined so they show on white) with a few orange ones
    g.clearRect(0, 0, w, h); g.lineWidth = 1;
    for (const f of flakes) {
      g.fillStyle = f.o ? '#ff7a1a' : '#fff'; g.strokeStyle = f.o ? '#ff7a1a' : 'rgba(0,0,0,.28)';
      g.beginPath(); g.arc(f.x, f.y, f.r, 0, 6.283); g.fill(); g.stroke();
    }
  };
  const resize = (regen) => { // phone address bars change height while scrolling: keep the same flakes
    const dpr = Math.min(devicePixelRatio || 1, 2); w = innerWidth; h = innerHeight;
    canvas.width = w * dpr; canvas.height = h * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (regen) flakes = Array.from({ length: w < 600 ? 40 : 90 }, () => flake(true));
    draw();
  };
  let lw = innerWidth;
  addEventListener('resize', () => { resize(innerWidth !== lw); lw = innerWidth; }); resize(true);
  (function tick(now) {
    const dt = Math.min(3, (now - last) / 16.67); last = now;
    if (!paused) {
      for (const f of flakes) {
        f.y += f.v * dt; f.ph += 0.015 * dt; f.x += Math.sin(f.ph) * f.dr * dt;
        if (f.y > h + 10) Object.assign(f, flake(false));
        if (f.x > w + 10) f.x = -10; else if (f.x < -10) f.x = w + 10;
      }
      draw();
    }
    requestAnimationFrame(tick);
  })(last);
}
