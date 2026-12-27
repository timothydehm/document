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
  D.types
    .filter(t => isPL(t) && t.botanical && !t.ownkey && D.items.some(o => o.type === t.id))
    .forEach(t => reCode(t, t.name));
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
  D.nat = 2;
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
