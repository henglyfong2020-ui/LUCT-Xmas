const d = document.getElementById('popup'), $ = (id) => document.getElementById(id);
let opener;
d.addEventListener('click', (e) => { if (e.target === d) d.close(); }); // click on backdrop
d.addEventListener('close', () => opener?.focus());
export function openArtwork(a, from) {
  opener = from;
  $('pop-img').src = a.image_url; $('pop-img').alt = a.artwork_title;
  $('pop-title').textContent = a.artwork_title;
  $('pop-artist').textContent = a.artist_name;
  const t = $('pop-date');
  t.textContent = new Date(a.created_at).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });
  t.dateTime = a.created_at;
  $('pop-msg').textContent = a.christmas_message;
  d.showModal();
}
