// Showing one sheet lightly under another
// A page shows some of the record. A lens lends it more for a moment, in gray, so a tool never has to take you somewhere else.
let LENS = new Set(),
  LENS_K = false,
  LNS = 0,
  LENS0 = 0,
  LV = null,
  LH = null,
  BACK = 0,
  CUT = 0;
const cap_ = s => s[0].toUpperCase() + s.slice(1),
  lensHas = (p, k) => LNS > 0 && !!p && p.id === ap && LENS.has(k),
  lensed = fn => {
    LNS++;
    try {
      return fn();
    } finally {
      LNS--;
    }
  },
  lensN = () =>
    [...LENS]
      .map(k => PLANS[k])
      .join(' and ')
      .toLowerCase();
function setLens(l, keep) {
  LENS = new Set(l);
  LENS_K = !!keep;
  if (l.length && !keep) LENS0 = D.next;
}
// what a page would add if it were laid over this one
const adds = s =>
  s.kind === 'plan' && s.when === 'after' && !onDetail() && pg(cs).when === 'after' && s.id !== ap
    ? s.focus.filter(k => !pg(cs).focus.includes(k))
    : [];
// one button for each kind of thing, on the page that is most about it
const addsBest = s => {
  const l = adds(s);
  return (
    l.length > 0 &&
    !plans().some(
      p =>
        p !== s &&
        adds(p).join() === l.join() &&
        (p.focus.length < s.focus.length ||
          (p.focus.length === s.focus.length && plans().indexOf(p) < plans().indexOf(s)))
    )
  );
};

const redo_ = () => {
  opts();
  strip();
  render();
  panel();
};
// what you just drew stays in hand, and its layer with it. Let go, and the layer slips away.
const lent = () => D.items.filter(o => o.id >= LENS0 && !o.only && o.type !== undefined && LENS.has(ty(o.type).plan)),
  holding = () => picked().some(o => o.type !== undefined && LENS.has(ty(o.type).plan));
function endLens() {
  if (!LENS.size || LENS_K || T.k !== 'select' || drag || holding()) return;
  const n = lent(),
    k = [...LENS][0],
    q = plans()
      .filter(p => p.when === 'after' && p.focus.includes(k))
      .sort((a, b) => a.focus.length - b.focus.length)[0];
  setLens([]);
  opts();
  render();
  if (n.length && q) say((n.length === 1 ? ty(n[0].type).name : n.length + ' things') + ' added to ' + q.title + '.');
}
