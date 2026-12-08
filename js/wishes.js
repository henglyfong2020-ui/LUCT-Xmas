export function renderWishes(list, el) {
  if (!list.length) { const p = document.createElement('p'); p.className = 'empty'; p.textContent = 'Wishes will appear here once the first drawing is shared.'; return el.replaceChildren(p); }
  el.replaceChildren(...list.slice(0, 12).map((a, i) => {
    const n = document.createElement('div'); n.className = 'note';
    const p = document.createElement('p'); p.textContent = a.christmas_message;
    const s = document.createElement('small'); s.textContent = '— ' + a.artist_name;
    n.append(p, s); return n;
  }));
}
