// What older projects carry, brought up to date when they open
function tidyD() {
  const A = D.types.filter(t => t.aside);
  if (A.length) {
    if (!D.types.some(t => t.notes)) {
      A.forEach(t => {
        t.notes = t.aside;
        delete t.aside;
      });
      D.prt = { ...D.prt, note: 0 };
    } else {
      D.cols = D.cols || [];
      if (!D.cols.includes('office note')) D.cols.push('office note');
      A.forEach(t => {
        t['office note'] = t.aside;
        delete t.aside;
      });
      D.prt = { ...D.prt, 'c:office note': 0 };
    }
  }
  if (!(D.nat > 2)) {
    const own = [...defTypes(), ...BASIC()].map(t => t.id);
    D.types
      .filter(t => isPL(t) && !isET({ type: t.id }))
      .forEach(t => {
        // a tag that somebody chose, or that went out on a sheet, stays
        const id = t.id.replace(/\d+$/, '');
        if (
          !t.tag &&
          (t.ownkey || D.issues?.length || ![...own, ...codesOf(t.botanical), ...codesOf(t.name)].includes(id))
        )
          t.tag = t.id.toUpperCase();
        t.ownkey = '';
        // any tree by name used to start out as big as a red maple
        if (t.width_ft === 40 && t.height_ft === 50 && t.spacing_ft === 30) Object.assign(t, sizeFor(t.name));
      });
    // shadows were turned on one thing at a time. A deck or a bed that had one keeps the height it cast it from
    D.items.forEach(o => {
      if (!o.shade) return;
      if (!o.only) D.shade = 1;
      if (o.k === 'area' && !tall(o)) o.h = shadeH(o);
      delete o.shade;
    });
    D.frames.forEach(f => delete f.shade);
  }
  D.types.forEach(t => {
    // granite in blocks used to be drawn as gravel
    const words = t.name + ' ' + t.made + ' ' + t.layers;
    if (t.fill === 'stipple' && /granite/i.test(words) && !/gravel|crushed|decomposed|dust/i.test(words))
      t.fill = 'none';
    if (!D.nat && t.fill === 'diagonal' && t.look === 'mulch') t.fill = 'mulch';
    // solid stone could only be given a loose one to look like. Now it has its own
    if (!(D.nat > 1) && ['gravel', 'fines', 'pea', 'river'].includes(t.fill)) {
      const top = (layersOf(t.layers)[0] || {}).name || '';
      t.fill = solidOf([t.name, t.made, top].join(' ')) || t.fill;
    }
    ownTone(t);
  });
  // the Labels box on an enlargement did nothing. Now that it does, one made before stays as it was
  if (!(D.nat > 3))
    D.frames.forEach(f => {
      if (f.t === 'view' && f.labels === undefined && !D.items.some(o => o.only === f.id)) f.labels = false;
    });
  D.nat = 4;
  // what comes out had two kinds of row. Notes kept on one move to the other
  Object.keys(D.kn || {})
    .filter(k => k.startsWith('x:'))
    .forEach(k => {
      const n = 'rm:' + k.slice(2);
      D.kn[n] = [D.kn[n], D.kn[k]].filter(Boolean).join('\n');
      delete D.kn[k];
    });
  byHand();
}
