// A small list or field over the drawing
/* every fact in the title block is changed in the title block */
const atSpot = b => {
    const a = Sw([b[0], b[1]]);
    return { x: a[0], y: a[1], w: (b[2] - b[0]) * Z };
  },
  pop = (b, e) => {
    const q = atSpot(b);
    e.className = 'ed scl';
    e.style.left = q.x + 'px';
    e.style.top = q.y + 'px';
    e.style.width = Math.max(150, q.w) + 'px';
    const f = e.onchange;
    e.onchange = () => {
      f();
      e.remove();
    };
    e.onblur = () => setTimeout(() => e.remove(), 80);
    stE.append(e);
    setTimeout(() => {
      e.focus();
      try {
        e.showPicker();
      } catch (x) {}
    }, 30);
    return true;
  };

const addr = b => {
  editAt(b, D.tb.address, v => commit(() => (D.tb.address = v.trim())), { name: 'Address', say: '' });
  return true;
};
const nameIt = k => {
  printing = false;
  sel.clear();
  over();
  panel();
  const s = page(),
    S_ = tbSpots(s),
    n = S_.find(x => x[0] === 'name') || S_.find(x => x[0] === 'title') || S_[0];
  if (!n) return;
  const b = n[1],
    half = S_.some(x => x[0] === 'name') ? b : [b[0], (b[1] + b[3]) / 2 - 0.02 * D.scale, b[2], b[3]];
  if (k === 'address') return addr([b[0], b[1] + (b[3] - b[1]) * 0.68, b[2], b[3]]);
  editAt(half, D.name, v => commit(() => (D.name = v.trim() || 'Project')), {
    name: 'Project name',
    next: () => nameIt('address'),
    say: ''
  });
};
