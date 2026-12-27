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
  byHand();
}
