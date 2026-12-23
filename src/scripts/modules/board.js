// Board view: shows a table as cards grouped by a select column. Every change is written straight to the table.
let A, table, col;

const save = (fn) => { A.manual(() => { fn(); A.setCols(table, A.colsOf(table)) }); A.schedule(); A.refresh(); draw() };

const move = (row, opt) => save(() => A.setCell(row.cells[col], opt));

const add = async (opt) => {
  const name = await A.ask({ title: 'New card', input: true, placeholder: 'Name', ok: 'Add' });
  if (!name?.trim() || !table.isConnected) return;
  save(() => {
    const tr = document.createElement('tr'), n = table.rows[0].cells.length, at = col === 0 ? 1 : 0;
    for (let i = 0; i < n; i++) { const td = document.createElement('td'); A.setCell(td, i === col ? opt : i === at ? name.trim() : ''); tr.append(td) }
    (table.tBodies[0] || table.createTBody()).append(tr);
  });
};

const draw = () => {
  const { esc, cellText } = A, heads = [...table.rows[0].cells].map(cellText), rows = A.bodyRows(table);
  const opts = A.optsOf(table, col), none = rows.some((r) => !cellText(r.cells[col])), cols = none ? ['', ...opts] : opts;
  A.$('bdT').textContent = heads[col] || 'Board';
  A.$('bdB').innerHTML = cols.map((o, k) => {
    const mine = rows.map((r, i) => [r, i]).filter(([r]) => cellText(r.cells[col]) === o);
    return `<div class="bc" data-k="${k}"${o ? ` data-c="${opts.indexOf(o) % 6}"` : ''}><b>${esc(o || 'No status')} <small>${mine.length}</small></b>${mine.map(([r, i]) => {
      const cells = [...r.cells].map((c, j) => [heads[j], cellText(c), j]).filter((c) => c[2] !== col && c[1]);
      const [title, ...rest] = cells;
      return `<div class="bk" draggable="true" data-r="${i}"><b>${esc(title?.[1] || 'Untitled')}</b>${rest.map((c) => `<small>${esc(c[0] ? c[0] + ': ' : '')}${esc(c[1])}</small>`).join('')}<div><button data-d="-1" aria-label="Move left"${k ? '' : ' disabled'}>←</button><button data-d="1" aria-label="Move right"${k < cols.length - 1 ? '' : ' disabled'}>→</button><button data-go>Open</button></div></div>`;
    }).join('')}<button data-add>+ Add</button></div>`;
  }).join('');
  A.$('bdB').cols = cols;
};

export const init = (api) => {
  A = api;
  const box = A.$('bdB'), dlg = A.$('board'), rowOf = (el) => A.bodyRows(table)[+el.closest('.bk').dataset.r];
  let drag = null;
  box.onclick = (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const k = +b.closest('.bc').dataset.k;
    if ('add' in b.dataset) add(box.cols[k]);
    else if ('go' in b.dataset) { const c = rowOf(b).cells[col === 0 ? 1 : 0] || rowOf(b).cells[0]; dlg.close(); A.ed.focus(); A.caretTo(c); c.scrollIntoView({ block: 'center' }) }
    else move(rowOf(b), box.cols[k + +b.dataset.d]);
  };
  box.ondragstart = (e) => { drag = e.target.closest('.bk') && rowOf(e.target); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', '') };
  box.ondragover = (e) => { const c = e.target.closest('.bc'); if (!drag || !c) return; e.preventDefault(); box.querySelectorAll('.over').forEach((x) => x !== c && x.classList.remove('over')); c.classList.add('over') };
  box.ondragend = () => { drag = null; box.querySelectorAll('.over').forEach((x) => x.classList.remove('over')) };
  box.ondrop = (e) => { const c = e.target.closest('.bc'); if (drag && c) { e.preventDefault(); const r = drag; drag = null; move(r, box.cols[+c.dataset.k]) } };
  A.$('bdX').onclick = () => dlg.close();
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close() });
};

export const open = (t) => {
  table = t;
  const cols = A.colsOf(t);
  col = cols.findIndex((c) => c.t === 'select');
  if (col < 0) {
    // No select column yet: add a Status column so there is something to group by.
    col = cols.length;
    A.manual(() => {
      [...t.rows].forEach((r, i) => { const c = document.createElement(r.parentNode.tagName === 'THEAD' ? 'th' : 'td'); A.setCell(c, i ? 'To do' : 'Status'); r.append(c) });
      A.setCols(t, [...cols, { t: 'select', o: ['To do', 'Doing', 'Done'] }]);
    });
    A.schedule(); A.refresh();
  }
  draw();
  A.$('board').showModal();
};
