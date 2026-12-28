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
  // any plan can show through any other
  if (s.kind === 'plan' && page().kind === 'plan' && s.id !== ap && !REFV)
    row.append(
      seeBtn(SEEN.has(s.id), s.title, v => {
        v ? SEEN.add(s.id) : SEEN.delete(s.id);
        render();
        strip();
      })
    );
  return row;
}
// the eye at the end of a row. The same one as beside the table
function seeBtn(on, name, f) {
  const b = E('button', {
    type: 'button',
    className: 'see' + (on ? ' on' : ''),
    ariaPressed: on,
    ariaLabel: 'Show ' + name + ' under the sheet',
    title: on ? 'Showing under the sheet. It never prints this way' : 'Show under the sheet'
  });
  b.innerHTML = `<svg viewBox="0 0 16 16"><path d="${EYE_[on ? 'eye' : 'eyeOff']}"/></svg>`;
  b.onclick = () => f(!on);
  return b;
}
const addPageRow = () =>
  E(
    'label',
    { className: 'addp' },
    pickList(
      [
        ['', 'Add a sheet'],
        ...['Cover Sheet', ...PRESET.map(p => p[0]), 'Sections', 'Details'].map(n => [n, n]),
        ['+', 'Enlarged Plan']
      ],
      '',
      v => (v === '+' ? enlargeNew() : v && newPage(v)),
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
