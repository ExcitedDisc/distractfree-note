// Links and tags: [[note links]], backlinks in the outline panel, and #tags in the sidebar.
let A;
const HL = !!(window.CSS && CSS.highlights && window.Highlight);
const TAG = /(^|[\s(])#(\p{L}[\p{L}\p{N}_/-]{0,30})/gu;
const cache = new Map();

// What each note links to and is tagged with, re-read only when the note changes.
const meta = (d) => {
  const c = cache.get(d.id); if (c?.u === d.updated) return c;
  const t = document.createElement('template'); t.innerHTML = A.get('wb-d-' + d.id, '');
  const ids = new Set(), titles = new Set(), tags = new Set();
  t.content.querySelectorAll('a.nl').forEach((a) => { if (a.dataset.note) ids.add(a.dataset.note); else titles.add(A.linkKey(a.textContent)); a.remove() });
  t.content.querySelectorAll('pre,code,.math').forEach((n) => n.remove());
  for (const m of A.plainBlocks(t.innerHTML).matchAll(TAG)) tags.add(m[2].toLowerCase());
  const o = { u: d.updated, ids, titles, tags }; cache.set(d.id, o); return o;
};
export const hasTag = (d, q) => [...meta(d).tags].some((t) => t === q || t.startsWith(q + '/'));
export const anyTag = (d, q) => [...meta(d).tags].some((t) => t.startsWith(q));

export const tagBar = () => {
  const n = new Map(), q = A.$('q').value.trim().toLowerCase();
  A.docs().forEach((d) => meta(d).tags.forEach((t) => n.set(t, (n.get(t) || 0) + 1)));
  A.$('tags').innerHTML = [...n].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 30).map(([t, k]) => `<button data-tag="${A.esc(t)}"${q === '#' + t ? ' class="on"' : ''}>#${A.esc(t)} <small>${k}</small></button>`).join('');
};
export const clear = () => { A.$('tags').innerHTML = ''; if (HL) CSS.highlights.delete('tag') };

export const backlinks = () => {
  const d = A.doc(); if (!d) return '';
  const k = A.linkKey(A.titleOf(d)), from = A.docs().filter((x) => x.id !== d.id && (meta(x).ids.has(d.id) || meta(x).titles.has(k)));
  return from.length ? '<b class="bl">Linked from</b>' + from.map((x) => `<button data-n="${A.esc(x.id)}"><span>${A.esc(A.titleOf(x))}</span></button>`).join('') : '';
};

// Gives imported links their note, and shows each note's current title.
export const sync = () => {
  const ls = A.ed.querySelectorAll('a.nl'); let found = false;
  ls.forEach((a) => {
    let d = a.dataset.note && A.doc(a.dataset.note);
    if (!d && !(a.dataset.note && A.inTrash(a.dataset.note))) { d = A.findNote(a.textContent); if (d) { a.dataset.note = d.id; found = true } }
    if (d && a.textContent !== A.titleOf(d)) a.textContent = A.titleOf(d);
    a.classList.toggle('gone', !d);
  });
  // Save the match, so the link still works after the other note is renamed.
  if (found) { cache.delete(A.doc().id); A.keep() }
  if (!HL) return;
  const w = document.createTreeWalker(A.ed, NodeFilter.SHOW_TEXT), rs = []; let n;
  while ((n = w.nextNode())) {
    if (!n.data.includes('#') || n.parentElement.closest('pre,code,.math,a')) continue;
    for (const m of n.data.matchAll(TAG)) { const r = document.createRange(), s = m.index + m[1].length; r.setStart(n, s); r.setEnd(n, m.index + m[0].length); rs.push(r) }
  }
  CSS.highlights.set('tag', new Highlight(...rs));
};

export const suggest = (q) => {
  const k = q.toLowerCase(), all = A.docs().filter((d) => d.id !== A.doc().id && (A.titleOf(d) + ' ' + (d.folder || '')).toLowerCase().includes(k)).sort((a, b) => b.updated - a.updated).slice(0, 12);
  const items = all.map((d) => [A.titleOf(d), d.folder || '', () => d.id]);
  if (q.trim() && !all.some((d) => A.titleOf(d).toLowerCase() === k.trim())) items.push([`Create “${q.trim()}”`, 'new note', () => A.addDoc('', q.trim(), A.doc().folder)]);
  return items;
};
export const init = (api) => {
  A = api;
  A.$('tags').onclick = (e) => { const t = e.target.closest('button')?.dataset.tag; if (!t) return; const q = A.$('q'); q.value = q.value.trim().toLowerCase() === '#' + t ? '' : '#' + t; A.renderList() };
};
