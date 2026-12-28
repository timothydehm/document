// The foot of the table: everything it knows that is not in this drawing yet
/* what is not in the drawing yet, at the foot of the table: one line that opens to all of it, faint, each with its texture. Click one to draw it */
let SPO = false,
  SPF = 1;
const SPIC = new Map(),
  // a wide piece of it, at a scale where its texture reads
  sample_ = t => {
    if (t.kind === 'point' || (t.kind === 'line' && !t.width_ft)) return swatch(t);
    const [w, h] = t.kind === 'line' ? [38, 9] : [38, 18],
      y = t.kind === 'line' ? 5.5 : 1,
      q = [
        [1, y],
        [1 + w, y],
        [1 + w, y + h],
        [1, y + h]
      ],
      out = [{ k: 'poly', R: [q], fill: '#ffffff' }];
    paint(out, [q], t, t.fill === 'tufts' ? 48 : 100, q, { mini: 1 });
    out.push(path(q, 'light', 65, { closed: true }));
    const e = E('span', { className: 'chip' });
    e.innerHTML = `<svg viewBox="0 0 40 20">${svg(out, p => p, 1)}</svg>`;
    return e;
  },
  // skip: what the table already lists as not drawn
  spareBox = (plants, cols, skip = new Set()) => {
    const G = spareOf(plants)
        .map(([h, l]) => [h, l.filter(q => !skip.has(q.t.id))])
        .filter(([, l]) => l.length),
      n = G.reduce((a, [, l]) => a + l.length, 0),
      b = E('button', {
        type: 'button',
        className: 'sph',
        textContent: 'Not in this drawing (' + n + ') ' + (SPO ? '\u2039' : '\u203a'),
        title: SPO ? 'Fold this away' : 'See everything else you can draw',
        ariaExpanded: SPO,
        onclick: () => {
          SPO = !SPO;
          b.blur();
          if (!tabE.hidden) return drawTable();
          // all of it at once, even where there is little room beside the page
          SPO ? SPF < 3 && toDesk() : offPage() && jump(ap);
          over();
        }
      });
    if (!n) return '';
    const one_ = q => {
      const k = JSON.stringify([
        q.t.name,
        q.t.kind,
        q.t.look,
        q.t.fill,
        q.t.tone,
        q.t.width_ft,
        q.t.made,
        q.t.layers
      ]);
      if (!SPIC.has(k)) SPIC.set(k, sample_(q.t));
      return E(
        'button',
        {
          type: 'button',
          className: 'spi',
          title: 'Draw ' + lowF(q.name),
          onclick: () => {
            SPO = false;
            hideTable();
            q.have ? drawT(q.t) : newThing(q.name);
          }
        },
        SPIC.get(k).cloneNode(true),
        E('span', { textContent: q.name })
      );
    };
    const g = E(
      'div',
      { className: 'spg' },
      ...G.map(([h, l]) => E('div', {}, E('b', { textContent: h }), ...l.map(one_)))
    );
    if (cols) g.style.columnCount = cols;
    return E('div', { className: 'sp' }, b, ...(SPO ? [g] : []));
  };
