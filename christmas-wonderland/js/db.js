import { SUPABASE_URL, SUPABASE_ANON_KEY, BUCKET } from './config.js';
export const demo = !SUPABASE_URL || !SUPABASE_ANON_KEY;
const COLS = 'id,artist_name,artwork_title,christmas_message,image_url,created_at';
const LS = 'wl-demo';
let sb;
async function client() {
  if (!sb) {
    const { createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm');
    sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  }
  return sb;
}

// ---- demo mode data ----
const svg = (b) => 'data:image/svg+xml;utf8,' + encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="7">${b}</svg>`);
const SAMPLES = [
  ['Mai', 'Little Tree', 'Wishing everyone warm hugs and good food!', svg('<path d="M100 22 60 90h26L48 148h104L114 90h26z" fill="#4c9a69" stroke="#1f5a37"/><path d="M92 148v28h16v-28" stroke="#7a4a2b"/><circle cx="100" cy="22" r="8" fill="#f4b942" stroke="#c98a10"/>')],
  ['Dara', 'Shining Star', 'May all your wishes come true.', svg('<path d="m100 24 22 48 52 6-39 36 11 52-46-27-46 27 11-52-39-36 52-6z" fill="#f4b942" stroke="#c98a10"/>')],
  ['Sophea', 'Snowy Friend', 'Stay warm and stay cheerful!', svg('<circle cx="100" cy="140" r="40" fill="#fff" stroke="#6b8aa8"/><circle cx="100" cy="82" r="28" fill="#fff" stroke="#6b8aa8"/><path d="m98 82 26 6-26 4z" fill="#ef8a3c" stroke="#c4601a" stroke-width="3"/><circle cx="90" cy="74" r="3" fill="#3a2a22"/><circle cx="108" cy="74" r="3" fill="#3a2a22"/>')],
  ['Vireak', 'Surprise Box', 'Happy holidays, LC family!', svg('<rect x="40" y="80" width="120" height="90" rx="10" fill="#c8302f" stroke="#7d1717"/><path d="M100 80v90M40 120h120" stroke="#f4b942"/><path d="M100 80c-30-40-60-10-30 0M100 80c30-40 60-10 30 0" stroke="#f4b942"/>')],
  ['Chenda', 'Candy Cane', 'Sweet wishes for a sweet season!', svg('<path d="M80 176V70a30 30 0 1 1 60 0" stroke="#c8302f" stroke-width="18"/><path d="M80 176V70a30 30 0 1 1 60 0" stroke="#fff" stroke-width="18" stroke-dasharray="14 18"/>')],
];
const demoSaved = () => { try { return JSON.parse(localStorage.getItem(LS) || '[]'); } catch { return []; } };
const newest = (a, b) => new Date(b.created_at) - new Date(a.created_at);

export async function fetchArtworks() {
  if (demo) {
    const samples = SAMPLES.map(([artist_name, artwork_title, christmas_message, image_url], i) =>
      ({ id: 'sample' + i, artist_name, artwork_title, christmas_message, image_url, created_at: new Date(Date.now() - (i + 1) * 864e5).toISOString() }));
    return [...demoSaved(), ...samples].sort(newest);
  }
  const c = await client();
  const { data, error } = await c.from('artworks').select(COLS).eq('is_approved', true).order('created_at', { ascending: false }).limit(200);
  if (error) throw error;
  return data;
}

export async function submitArtwork(meta, blob) {
  if (demo) {
    const image_url = await new Promise((r) => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(blob); });
    const list = demoSaved();
    list.unshift({ ...meta, id: 'd' + Date.now(), image_url, created_at: new Date().toISOString() });
    localStorage.setItem(LS, JSON.stringify(list.slice(0, 6)));
    return;
  }
  const c = await client();
  const slug = meta.artist_name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30) || 'artist';
  const path = `${new Date().getFullYear()}/${Date.now()}-${slug}-${crypto.randomUUID().slice(0, 8)}.png`;
  const up = await c.storage.from(BUCKET).upload(path, blob, { contentType: 'image/png', cacheControl: '31536000' });
  if (up.error) throw up.error;
  const { data } = c.storage.from(BUCKET).getPublicUrl(path);
  // No .select() here on purpose: anonymous visitors may insert, but can't read unapproved rows.
  const ins = await c.from('artworks').insert({ ...meta, image_url: data.publicUrl });
  if (ins.error) throw ins.error;
}

// Live updates: fires when a row is inserted/approved, or removed.
export async function subscribe(onShow, onHide) {
  if (demo) return () => {};
  const c = await client();
  const ch = c.channel('artworks-live')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'artworks' }, (p) => {
      if (p.eventType === 'DELETE') return onHide(p.old.id);
      p.new.is_approved ? onShow(p.new) : onHide(p.new.id);
    }).subscribe();
  return () => c.removeChannel(ch);
}
