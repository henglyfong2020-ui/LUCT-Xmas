import { DrawingCanvas } from './drawing.js';
import { BrushCursor } from './brushcursor.js';
import { submitArtwork, demo } from './db.js';
import { buildLights, startSnow } from './effects.js';

const $ = (s) => document.querySelector(s), $$ = (s) => document.querySelectorAll(s);
buildLights($('#lights')); startSnow($('#snow'));
const pad = new DrawingCanvas($('#pad'));
pad.onChange = () => { $('#undo').disabled = !pad.strokes.length; $('#redo').disabled = !pad.redoStack.length; };

const mark = (sel, btn) => $$(sel).forEach((b) => b.setAttribute('aria-pressed', b === btn));
$$('[data-tool]').forEach((b) => b.onclick = () => { pad.tool = b.dataset.tool; pad.size = sizes[pad.tool]; mark('[data-tool]', b); paintSize(); });
// Brush and eraser each remember their own size. Slider, mouse wheel and a live preview circle.
const sizes = { brush: 10, eraser: 28 };
const slider = $('#size'), out = $('#sizeOut'), dot = $('#sizeDot'), prev = $('.size-preview');
const ring = new BrushCursor(pad, $('.canvas-wrap'));
function paintSize() {
  const v = pad.size, scale = pad.c.getBoundingClientRect().width / pad.c.width;
  slider.value = v; out.textContent = v;
  dot.style.width = dot.style.height = Math.max(2, Math.min(50, v * scale)) + 'px';
  dot.style.setProperty('--dot', pad.color); prev.classList.toggle('eraser', pad.tool === 'eraser');
}
function setSize(v) { sizes[pad.tool] = pad.size = Math.max(1, Math.min(80, Math.round(v))); paintSize(); ring.preview(); }
slider.addEventListener('input', () => setSize(+slider.value));
$('.sizebar').addEventListener('wheel', (e) => { e.preventDefault(); setSize(pad.size + (e.deltaY < 0 ? 2 : -2)); }, { passive: false }); // scroll up = bigger
addEventListener('resize', paintSize);

const COLORS = ['#c8302f', '#ff7a1a', '#f4b942', '#4c9a69', '#1f5a37', '#3b82c4', '#ff8fb1', '#7a4a2b', '#3a2a22', '#ffffff'];
COLORS.forEach((c, i) => {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'sw'; b.dataset.color = c; b.style.setProperty('--c', c);
  b.setAttribute('aria-label', 'Color ' + c); b.setAttribute('aria-pressed', i === 0);
  b.onclick = () => { pad.color = c; $('#custom').value = c; mark('.sw', b); useBrush(); };
  $('#swatches').append(b);
});
$('#custom').oninput = (e) => { pad.color = e.target.value; mark('.sw', null); useBrush(); };
function useBrush() { if (pad.tool === 'eraser') { pad.tool = 'brush'; pad.size = sizes.brush; mark('[data-tool]', $('[data-tool=brush]')); } paintSize(); }
paintSize();

$('#undo').onclick = () => pad.undo(); $('#redo').onclick = () => pad.redo();
$('#clear').onclick = () => pad.clear();
$('#download').onclick = async () => {
  const a = document.createElement('a'); a.download = 'christmas-drawing.png';
  a.href = URL.createObjectURL(await pad.toBlob({ size: SIZE_DL, bg: '#ffffff' })); a.click(); URL.revokeObjectURL(a.href);
};
const SIZE_DL = 800;

$('#form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = new FormData(e.target), msg = $('#msg'), btn = $('#submit');
  const say = (t, type) => { msg.textContent = t; msg.dataset.type = type; };
  if (f.get('website')) return; // honeypot: bots fill this hidden field
  if (pad.isBlank()) return say('Draw something first, even a tiny star counts.', 'error');
  if (Date.now() - (+localStorage.getItem('wl-last') || 0) < 30000) return say('Easy, Santa! Please wait a few seconds before sending another.', 'error');
  btn.disabled = true; $('#see').hidden = true; say('Hanging your artwork on the tree…', 'info');
  try {
    const meta = { artist_name: f.get('artist_name').trim(), artwork_title: f.get('artwork_title').trim(), christmas_message: f.get('christmas_message').trim() };
    await submitArtwork(meta, await pad.toBlob({ size: 512 })); // transparent 512px PNG
    localStorage.setItem('wl-last', Date.now());
    say(demo ? 'Saved to the demo gallery on this device.' : 'Thank you! Your artwork is floating into the gallery now.', 'ok');
    $('#see').hidden = false; pad.reset(); e.target.reset();
  } catch (err) { console.error(err); say("Your artwork didn't send. Check your connection and press Submit again.", 'error'); }
  finally { btn.disabled = false; }
});
