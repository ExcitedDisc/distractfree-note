// Links and tags: [[note links]], backlinks in the outline panel, and #tags in the sidebar.
let A;
const HL = !!(window.CSS && CSS.highlights && window.Highlight);
const TAG = /(^|[\s(])#(\p{L}[\p{L}\p{N}_/-]{0,30})/gu;
const cache = new Map();

// What each note links to and is tagged with, re-read only when the note changes.
const meta = (d) => {
  const c = cache.get(d.id); if (c?.u === d.updated && !A.store.isEnc(d.id)) return c;
  const t = document.createElement('template'); t.innerHTML = A.get('wb-d-' + d.id, '');
  const ids = new Set(), titles = new Set(), tags = new Set();
  t.content.querySelectorAll('a.nl').forEach((a) => { if (a.dataset.note) ids.add(a.dataset.note); else titles.add(A.linkKey(a.textContent)); a.remove() });
  t.content.querySelectorAll('pre,code,.math').forEach((n) => n.remove());
  for (const m of A.plainBlocks(t.innerHTML).matchAll(TAG)) tags.add(m[2].toLowerCase());
  const o = { u: d.updated, ids, titles, tags, text: A.plainBlocks(t.innerHTML) }; cache.set(d.id, o); return o;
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
  const row = (x) => `<button data-n="${A.esc(x.id)}"><span>${A.esc(A.titleOf(x))}</span></button>`;
  const said = mentions(d, new Set(from));
  return (from.length ? '<b class="bl">Linked from</b>' + from.map(row).join('') : '') + (said.length ? '<b class="bl">Mentioned in</b>' + said.map((x) => `<div class="mn">${row(x)}<button class="pill" data-lk="${A.esc(x.id)}" title="Turn the mention into a link">Link</button></div>`).join('') : '');
};

// Notes that use this note's title in plain text without linking to it.
const wordRe = (t) => new RegExp('(^|[^\\p{L}\\p{N}])(' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')(?![\\p{L}\\p{N}])', 'iu');
const mentions = (d, skip) => {
  const t = A.titleOf(d).trim(); if (!d.name || t.length < 4) return [];
  const re = wordRe(t);
  return A.docs().filter((x) => x.id !== d.id && !skip.has(x) && re.test(meta(x).text)).slice(0, 20);
};
export const linkMention = (id) => {
  const d = A.doc(), k = 'wb-d-' + id, t = document.createElement('template'); t.innerHTML = A.get(k, '');
  const w = document.createTreeWalker(t.content, NodeFilter.SHOW_TEXT), re = wordRe(A.titleOf(d).trim()); let n;
  while ((n = w.nextNode())) {
    const m = !n.parentElement?.closest('a,pre,code,.math') && n.data.match(re); if (!m) continue;
    const at = n.splitText(m.index + m[1].length); at.splitText(m[2].length);
    const a = document.createElement('a'); a.className = 'nl'; a.contentEditable = 'false'; a.dataset.note = d.id; a.textContent = A.titleOf(d); at.replaceWith(a);
    const x = A.docs().find((y) => y.id === id); if (A.set(k, t.innerHTML)) { x.updated = Date.now(); A.saveIndex(); A.toast('Linked') } return;
  }
};
// Ids of the notes a note links to.
export const targets = (d) => { const m = meta(d), out = new Set([...m.ids].filter((i) => i !== d.id && A.docs().some((x) => x.id === i))); m.titles.forEach((t) => { const x = A.findNote(t); if (x && x.id !== d.id) out.add(x.id) }); return out };

// Embedded notes are drawn in a shadow root, so they never become part of this note's text.
const CSSX = ':host{display:block}article{font:inherit}h1,h2,h3{font-size:1.1em;margin:.4em 0}p{margin:.4em 0}pre{white-space:pre-wrap;font-family:ui-monospace,monospace;font-size:.85em}img{max-width:100%}table{border-collapse:collapse}td,th{border:1px solid var(--sep);padding:4px 8px}small{color:var(--muted)}a{color:var(--acc)}';
const section = (html, head) => {
  const t = document.createElement('template'); t.innerHTML = html; if (!head) return t.content;
  const f = document.createDocumentFragment(), k = A.linkKey(head), kids = [...t.content.children], i = kids.findIndex((e) => /^H[1-3]$/.test(e.tagName) && A.linkKey(e.textContent) === k); if (i < 0) return null;
  f.append(kids[i]); for (let j = i + 1; j < kids.length && !(/^H[1-3]$/.test(kids[j].tagName) && kids[j].tagName <= kids[i].tagName); j++) f.append(kids[j]); return f;
};
const embeds = () => A.ed.querySelectorAll('.emb').forEach((e) => {
  const [name, head] = e.dataset.embed.split('#'), d = A.findNote(name), key = d ? d.id + d.updated + head + A.store.isLocked(d.id) : 'none'; if (e._k === key) return; e._k = key;
  const s = e.shadowRoot || e.attachShadow({ mode: 'open' }), b = document.createElement('article'), c = d && !A.store.isLocked(d.id) && section(A.get('wb-d-' + d.id, ''), head);
  if (c) { b.append(c); b.querySelectorAll('.emb').forEach((x) => x.replaceWith('[' + x.dataset.embed + ']')); b.querySelectorAll('.math').forEach((m) => { m.textContent = '$' + m.dataset.tex + '$' }) }
  s.innerHTML = `<style>${CSSX}</style><small>${A.esc(d ? A.titleOf(d) + (head ? ' › ' + head : '') : name)}</small>`; s.append(c ? b : d ? (A.store.isLocked(d.id) ? 'This note is encrypted.' : 'That heading isn’t in the note.') : 'No note with that name.');
  if (c && b.querySelector('img[data-img]')) A.renderImages(b);
});
export const embed = () => {
  const r = A.keepSel(), c = A.doc().id;
  A.view('Show part of another note here', (el) => {
    el.innerHTML = '<div class="acts"><input type="search" placeholder="Find a note" aria-label="Find a note"></div><div class="pick"></div>';
    const draw = () => { const q = el.querySelector('input').value.toLowerCase(); el.querySelector('.pick').innerHTML = A.docs().filter((d) => d.id !== c && A.titleOf(d).toLowerCase().includes(q)).slice(0, 40).map((d) => { const t = document.createElement('template'); t.innerHTML = A.get('wb-d-' + d.id, ''); const n = A.titleOf(d).replace(/[#[\]|]/g, ''); return `<button data-e="${A.esc(n)}"><b>${A.esc(n)}</b></button>` + [...t.content.children].filter((h) => /^H[1-3]$/.test(h.tagName)).map((h) => `<button data-e="${A.esc(n + '#' + h.textContent.trim().replace(/[#[\]|]/g, ''))}">› ${A.esc(h.textContent)}</button>`).join('') }).join('') || '<p>No notes found.</p>' };
    draw(); el.oninput = draw;
    el.onclick = (e) => { const v = e.target.closest('[data-e]')?.dataset.e; if (!v) return; A.$('mp').close(); A.restoreSel(r); A.manual(() => { const x = document.createElement('div'); x.className = 'emb'; x.contentEditable = 'false'; x.dataset.embed = v; const y = A.insBlock(x); if (y?.nextElementSibling) A.caretTo(y.nextElementSibling, false) }); A.schedule(); A.refreshSoon() };
  });
};

// Gives imported links their note, and shows each note's current title.
export const sync = () => {
  embeds();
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

export const suggestTags = () => import('./tags.js').then((m) => m.open(A, meta));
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
