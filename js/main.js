import { fetchArtworks, subscribe, demo } from './db.js';
import { createGallery } from './gallery.js';
import { openArtwork } from './popup.js';
import { renderWishes } from './wishes.js';
import { buildLights, buildStars, startSnow, setPaused, reduce } from './effects.js';
import { MAX_FLOATING, MAX_FLOATING_MOBILE } from './config.js';
const MAX = innerWidth < 600 ? MAX_FLOATING_MOBILE : MAX_FLOATING;

const $ = (id) => document.getElementById(id);
buildLights($('lights')); buildStars($('sky')); startSnow($('snow'));
if (demo) $('demo-tag').textContent = ' (demo mode)';

const all = new Map();
const gallery = createGallery($('stage'), { max: MAX, onOpen: openArtwork, paused: reduce });
const newest = (a, b) => new Date(b.created_at) - new Date(a.created_at);

function status(kind) {
  const box = $('status'); box.replaceChildren(); if (!kind) return;
  const p = document.createElement('p');
  p.textContent = { loading: 'Loading the gallery…', empty: 'No drawings yet. Be the first to hang one up!', error: "The gallery couldn't load. Check your connection and try again." }[kind];
  box.append(p);
  if (kind === 'empty') { const a = document.createElement('a'); a.href = 'studio.html'; a.className = 'btn small'; a.textContent = 'Draw something'; box.append(a); }
  if (kind === 'error') { const b = document.createElement('button'); b.className = 'btn small'; b.textContent = 'Try again'; b.onclick = load; box.append(b); }
}

function update() {
  $('count').textContent = all.size;
  renderWishes([...all.values()].sort(newest), $('notes'));
  status(all.size ? null : 'empty');
}

async function load() {
  status('loading');
  try {
    const list = await fetchArtworks();
    all.clear(); list.forEach((a) => all.set(a.id, a));
    gallery.set(list.slice(0, MAX)); update();
  } catch (e) { console.error(e); status('error'); }
}

$('pause').addEventListener('click', (e) => {
  const p = e.currentTarget.getAttribute('aria-pressed') !== 'true';
  e.currentTarget.setAttribute('aria-pressed', p); e.currentTarget.textContent = p ? 'Resume' : 'Pause';
  gallery.setPaused(p); setPaused(p); document.body.classList.toggle('paused', p);
});
if (reduce) { $('pause').setAttribute('aria-pressed', 'true'); $('pause').textContent = 'Resume'; document.body.classList.add('paused'); }

load();
subscribe(
  (a) => { all.set(a.id, a); gallery.add(a); update(); },
  (id) => { all.delete(id); gallery.remove(id); update(); },
).catch(console.error);
