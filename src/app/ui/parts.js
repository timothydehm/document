// Buttons, pick lists, switches and swatches
const E = (t, p = {}, ...k) => {
    const e = Object.assign(document.createElement(t), p);
    e.append(...k);
    return e;
  },
  B = (l, f, on, title = '') =>
    E('button', {
      textContent: l,
      onclick: f,
      className: 'btn' + (on ? ' on' : '') + (/^(Delete|Remove photo)/.test(l) ? ' red' : ''),
      title,
      type: 'button'
    });
// l: [value, words], or [heading, [value, words]...] for a part of a longer list
const pickList = (l, v, f, label) => {
    const s = E('select');
    if (label) s.ariaLabel = label;
    l.forEach(([k, n, ...more]) =>
      Array.isArray(n)
        ? s.append(E('optgroup', { label: k }, ...[n, ...more].map(([k, n]) => new Option(n, k))))
        : s.add(new Option(n, k))
    );
    s.value = v;
    s.onchange = () => f(s.value);
    return s;
  },
  scaleList = () => SCALES.map(([l, v]) => [v, l]);
const kindName = t =>
  t.plan === 'detail'
    ? 'For details'
    : t.plan === 'base'
      ? 'Lines and symbols'
      : t.group === 'Reference'
        ? 'Lines and symbols'
        : t.plan === 'grade'
          ? 'Grading'
          : t.plan === 'plant'
            ? 'Plants'
            : madeOf(t) || OTHER;
function typePick(v, f, ok = () => true, first) {
  const s = E('select', { ariaLabel: 'Material' });
  if (first) s.add(new Option(first, ''));
  const G = {},
    P_ = 'In this drawing';
  D.types
    .filter(ok)
    .sort((a, b) => inProj(b) - inProj(a))
    .forEach(t => {
      if (!inProj(t) && !plainT(t) && t.plan !== 'grade' && t.plan !== 'detail') return;
      const g = inProj(t) ? P_ : t.plan === 'detail' || t.plan === 'grade' ? kindName(t) : 'Plain';
      (G[g] = G[g] || []).push(t);
    });
  Object.entries(G).forEach(([g, l]) => {
    const o = E('optgroup', { label: g });
    l.forEach(t => o.append(new Option(t.name, t.id)));
    s.append(o);
  });
  s.value = v;
  s.onchange = () => f(s.value);
  return s;
}
const segc = (l, v, f, label) =>
  E(
    'div',
    { className: 'seg', role: 'group', ariaLabel: label || '' },
    ...l.map(([k, n]) =>
      Object.assign(
        B(n, () => f(k), k === v),
        { ariaPressed: k === v }
      )
    )
  );
// a picture of a material, drawn by the same code as the plans
function swatch(t) {
  const q = [
      [2, 2],
      [26, 2],
      [26, 26],
      [2, 26]
    ],
    A = t.fill === 'tufts' ? 52 : 95,
    out = [];
  if (t.look === 'grade' && t.kind === 'area')
    [
      [12, 9],
      [8, 5.5],
      [4, 2.5]
    ].forEach(([a, b]) =>
      out.push(
        path(
          smoothPath(
            Array.from({ length: 8 }, (_, i) => [
              14 + a * Math.cos((i * Math.PI) / 4),
              14 + b * Math.sin((i * Math.PI) / 4)
            ]),
            true
          ),
          'light',
          A,
          { closed: true }
        )
      )
    );
  else if (t.kind === 'area') {
    paint(out, [q], t, A, q, { mini: 1 });
    out.push(path(q, 'light', A, { closed: true }));
  } else if (t.kind === 'line') {
    if (t.width_ft) {
      const b = [
        [1, 10],
        [27, 10],
        [27, 18],
        [1, 18]
      ];
      paint(out, [b], t, A, b, { mini: 1 });
      out.push(path(b, 'light', A, { closed: true }));
    } else {
      const L = LOOK[t.look] || {};
      out.push(
        path(
          [
            [1, 14],
            [27, 14]
          ],
          t.plan === 'detail' ? t.weight : t.plan === 'base' ? 'light' : 'medium',
          A,
          { dash: L.dash && L.dash.map(d => d * A * 0.45) }
        )
      );
      if (t.look === 'fence')
        [3, 14, 25].forEach(x =>
          out.push({
            k: 'poly',
            R: [
              [
                [x - 1.8, 12.2],
                [x + 1.8, 12.2],
                [x + 1.8, 15.8],
                [x - 1.8, 15.8]
              ]
            ],
            fill: INK
          })
        );
    }
  } else if (t.look === 'person' || t.look === 'treeside' || t.look === 'seated')
    symbol(
      out,
      [t.look === 'seated' ? 17 : 14, 27],
      t,
      t.look === 'person' ? 0.75 : t.look === 'seated' ? 1.25 : 1.35,
      A,
      INK
    );
  else if ((D.blocks || {})[t.id]) {
    const b = D.blocks[t.id],
      o = { k: 'point', type: t.id, x: 0, y: 0, only: b.top ? undefined : 1 },
      q = blockBox(o);
    if (q) {
      const k = 24 / Math.max(q[2] - q[0], q[3] - q[1], 1);
      const l = [];
      blockPrims(l, { ...o, x: 14 - (q[0] + q[2]) / 2, y: 14 - (q[1] + q[3]) / 2 }, A / k, INK);
      const e = E('span', { className: 'sg' });
      e.innerHTML =
        '<svg width="28" height="28" viewBox="0 0 28 28">' +
        svg(l, p => [14 + (p[0] - 14) * k, 14 + (p[1] - 14) * k], k) +
        '</svg>';
      return e;
    }
  } else symbol(out, [14, 14], t, t.look === 'bench' ? 2 : 1.9, A, INK);
  const e = E('span', { className: 'sg' });
  e.innerHTML = '<svg width="28" height="28" viewBox="0 0 28 28">' + svg(out, p => p, 1) + '</svg>';
  return e;
}
let nCk = 0;

const nameOf = o =>
  !o
    ? ''
    : o.k === 'site'
      ? o.name || 'Site'
      : isIns(o)
        ? 'Inset'
        : o.t
          ? {
              pic: 'Picture',
              words: 'Text',
              view: 'Enlargement',
              section: 'Section',
              draw: 'Detail',
              sheet: 'Sheet'
            }[o.t]
          : o.type !== undefined
            ? ty(o.type).name
            : o.k === 'dim'
              ? 'Dimension'
              : 'Note';
const COARSE = matchMedia('(pointer: coarse)').matches;
async function copyT(t) {
  try {
    await navigator.clipboard.writeText(t);
    say('Copied.');
    return true;
  } catch (e) {
    say('Copy blocked by browser.');
    return false;
  }
}
// the rows of a drawer: a box to tick, a name with its field, a heading
const lineB = (t, on, f) =>
    E(
      'div',
      { className: 'ln_' },
      boxE(on, t, f),
      Object.assign(E('button', { type: 'button', textContent: t }), { onclick: () => f(!on) })
    ),
  lineS = (l, e) => {
    e.ariaLabel = l;
    return E('label', { className: 'ln_' }, E('span', { textContent: l }), e);
  },
  headL = (t, on, f) =>
    Object.assign(
      E('button', { type: 'button', className: 'hd_', textContent: t }),
      f ? { onclick: f, ariaExpanded: !!on } : {}
    );
