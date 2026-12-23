// Images: kept in IndexedDB because localStorage is too small. A note stores only <img data-img="id.ext">.
const MAX_SIDE = 1600, KEEP_BYTES = 600e3, EXT = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/gif': 'gif' };
const TYPE = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif' };
let A, dbp;

const db = () => dbp ??= new Promise((res, rej) => {
  const r = indexedDB.open('dfn-images', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('img', { keyPath: 'id' });
  r.onsuccess = () => res(r.result);
  r.onerror = () => { dbp = null; rej(r.error) };
});
const tx = async (mode, fn) => {
  const t = (await db()).transaction('img', mode), r = fn(t.objectStore('img'));
  return new Promise((res, rej) => { t.oncomplete = () => res(r?.result); t.onerror = t.onabort = () => rej(t.error) });
};
export const getImage = (id) => tx('readonly', (s) => s.get(id)).then((x) => x || null, () => null);

// The same loader for new and restored images, so a backup never rejects a picture the editor accepted.
const loadImg = (blob) => new Promise((res, rej) => {
  const i = new Image(), u = URL.createObjectURL(blob);
  i.onload = () => { res(i); setTimeout(() => URL.revokeObjectURL(u), 1000) };
  i.onerror = () => { URL.revokeObjectURL(u); rej(new Error('not an image')) };
  i.src = u;
});
const store = async (id, blob) => {
  await tx('readwrite', (s) => s.put({ id, blob, ...(size.get(blob) || {}), t: Date.now() }));
  A.set('wb-has-images', '1');
  navigator.storage?.persist?.().catch(() => {});
};
const size = new WeakMap();

// Large photos are scaled down; anything Word can't open (WebP, SVG…) becomes PNG or JPEG.
const shrink = async (file) => {
  const img = await loadImg(file);
  const w0 = img.naturalWidth || 800, h0 = img.naturalHeight || 600, k = Math.min(1, MAX_SIDE / Math.max(w0, h0));
  if (EXT[file.type] && (file.type === 'image/gif' || (k === 1 && file.size <= KEEP_BYTES))) { size.set(file, { w: w0, h: h0 }); return file }
  const c = document.createElement('canvas'), g = c.getContext('2d');
  c.width = Math.max(1, Math.round(w0 * k)); c.height = Math.max(1, Math.round(h0 * k)); g.drawImage(img, 0, 0, c.width, c.height);
  let clear = false;
  if (file.type !== 'image/jpeg') { const d = g.getImageData(0, 0, c.width, c.height).data; for (let i = 3; i < d.length; i += 4) if (d[i] < 250) { clear = true; break } }
  const out = await new Promise((res) => c.toBlob(res, clear ? 'image/png' : 'image/jpeg', .85));
  size.set(out, { w: c.width, h: c.height });
  return out;
};

const urls = new Map();
const urlOf = (id) => { if (!urls.has(id)) urls.set(id, getImage(id).then((x) => { if (x) return URL.createObjectURL(x.blob); urls.delete(id); return null })); return urls.get(id) };
export const hydrate = (root) => root.querySelectorAll('img[data-img]:not([src])').forEach(async (i) => { const u = await urlOf(i.dataset.img); if (u) i.src = u });

export const insertFiles = async (files) => {
  const range = A.keepSel(), els = [];
  for (const f of files) {
    try {
      const blob = await shrink(f), id = `${A.nid()}.${EXT[blob.type]}`;
      await store(id, blob);
      const p = document.createElement('p'), i = document.createElement('img');
      i.dataset.img = id; i.alt = (f.name || '').replace(/\.[^.]+$/, '').replace(/[[\]|]/g, ' ').trim(); if (/^image$/i.test(i.alt)) i.alt = '';
      i.src = await urlOf(id); p.append(i); els.push(p);
    } catch (e) { A.toast(e?.name === 'QuotaExceededError' ? 'No space left for images in this browser' : 'Could not add that image') }
  }
  if (!els.length) return;
  A.restoreSel(range);
  A.manual(() => { els.forEach((p) => { A.insBlock(p); A.caretTo(p) }); const n = els.at(-1).nextElementSibling; if (n) A.caretTo(n, false) });
  A.schedule(); A.refreshSoon();
};

export const add = async (blob, w, h) => { const id = `${A.nid()}.${EXT[blob.type]}`; size.set(blob, { w, h }); await store(id, blob); return id };
export const importFile = async (file) => { const blob = await shrink(file), id = `${A.nid()}.${EXT[blob.type]}`; await store(id, blob); return id };
export const place = async (id, alt) => {
  const p = document.createElement('p'), i = document.createElement('img'); i.dataset.img = id; i.alt = alt; i.src = await urlOf(id); p.append(i);
  A.manual(() => { A.insBlock(p); const n = p.nextElementSibling; if (n) A.caretTo(n, false) });
};
export const dataUrl = async (id) => { const x = await getImage(id); return x && new Promise((res) => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(x.blob) }) };
export const zipFiles = async (ids) => { const out = []; for (const id of ids) { const x = await getImage(id); if (x) out.push({ name: 'images/' + id, data: new Uint8Array(await x.blob.arrayBuffer()) }) } return out };

// Restores an image from a backup and returns the id to use for it.
export const restore = async (name, data) => {
  const ext = name.split('.').pop().toLowerCase(), had = await getImage(name);
  if (had && had.blob.size === data.length) return name;
  const blob = new Blob([data], { type: TYPE[ext] }), id = had || !/^[\w-]+\.(png|jpg|gif)$/.test(name) ? `${A.nid()}.${ext === 'jpeg' ? 'jpg' : ext}` : name;
  const img = await loadImg(blob);
  size.set(blob, { w: img.naturalWidth, h: img.naturalHeight });
  await store(id, blob);
  return id;
};

// Deletes images no note, version or deleted note uses. The one-day wait protects undo and other open tabs.
export const clean = async (used) => {
  const all = await tx('readonly', (s) => s.getAll());
  const old = all.filter((x) => !used.has(x.id) && Date.now() - x.t > 864e5);
  if (old.length) await tx('readwrite', (s) => { old.forEach((x) => s.delete(x.id)) });
};
export const init = (api) => { A = api };
