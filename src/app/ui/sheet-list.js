// Left: the list of sheets
// the small picture on the Projects page: the first plan of the finished work
let COVER = '';
const coverOf = () => plans().find(p => p.when === 'after') || sheets()[0];
let coverTimer = 0,
  dragP = 0;
function strip() {
  const l = sheets(),
    list = $('#pages');
  NW = Math.min(250, Math.max(178, ...l.map(s => s.title.length * 7 + 74)));
  document.title = D.name + ' · Document';
  list.replaceChildren(...l.map(pageRow), addPageRow());
  if (!tabE.hidden && !dragging_) drawTable();
  deskBar();
  under();
  stripRefs();
  later();
}
function pageRow(s) {
  const name = E('button', {
      className: 'pgb' + (s.id === ap ? ' on' : ''),
      type: 'button',
      ariaLabel: s.title,
      draggable: !phone(),
      onclick: () => goPage(s)
    }),
    beside = addsBest(s) && !REFV ? adds(s) : [],
    row = E('div', { className: 'pw' }, name);
  name.append(
    E(
      'span',
      { className: 'nm' },
      E('small', { textContent: sheetNo(s) }),
      E('span', { textContent: phone() ? chip(s) : s.title })
    )
  );
  // drag a sheet to move it in the order
  name.ondragstart = e => {
    dragP = s.id;
    e.dataTransfer.effectAllowed = 'move';
  };
  name.ondragover = e => {
    if (!dragP) return;
    e.preventDefault();
    name.classList.add('over');
  };
  name.ondragleave = () => name.classList.remove('over');
  name.ondrop = e => {
    e.preventDefault();
    const d = dragP;
    dragP = 0;
    pageTo(d, s.id);
  };
  if (beside.length)
    row.append(
      boxE(LENS_K && beside.every(x => LENS.has(x)), 'Show ' + s.title + ' under this sheet', v => {
        const L = new Set(LENS_K ? LENS : []);
        beside.forEach(x => (v ? L.add(x) : L.delete(x)));
        setLens([...L], L.size > 0);
        redo_();
      })
    );
  return row;
}
const addPageRow = () =>
  E(
    'label',
    { className: 'addp' },
    pickList(
      [['', 'Add a sheet'], ...['Cover Sheet', ...PRESET.map(p => p[0]), 'Sections', 'Details'].map(n => [n, n])],
      '',
      v => v && newPage(v),
      'Add a sheet'
    )
  );
// what can wait until the work pauses
function later() {
  clearTimeout(coverTimer);
  coverTimer = setTimeout(
    () => {
      if (drag) return later();
      nCk = checks().length;
      deskBar();
      if (phone()) return;
      LW = 0.42;
      try {
        const s = coverOf(),
          [W, H] = paperOf(s),
          k = 150 / (W * D.scale);
        let h = '';
        onSheet(s, (kd, l, Tf, z, box) => {
          const T_ = p => {
              const q = Tf(p);
              return [(q[0] - s.x) * k, (q[1] - s.y) * k];
            },
            c = svg(l, T_, z * k);
          if (box) {
            const a = [(box[0] - s.x) * k, (box[1] - s.y) * k],
              w = (box[2] - box[0]) * k,
              g = (box[3] - box[1]) * k;
            h += `<svg x="${a[0]}" y="${a[1]}" width="${w}" height="${g}" viewBox="${a[0]} ${a[1]} ${w} ${g}">${c}</svg>`;
          } else h += c;
        });
        COVER = `<svg viewBox="0 0 150 ${r1((150 * H) / W)}">${h}</svg>`;
      } finally {
        LW = 1;
      }
    },
    rT > 120 ? 900 : 350
  );
}
