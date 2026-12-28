// Showing one sheet lightly under another
// A page shows some of the record. A lens lends it more for a moment, in gray, so a tool never has to take you somewhere else.
let LENS = new Set(),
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
function setLens(l) {
  LENS = new Set(l);
  if (l.length) LENS0 = D.next;
}
// The eye beside a sheet in the list: that sheet shows through the one you are on, in gray. It is only to look at, and it never prints
const SEEN = new Set();
const SEEC = '#a4a4a4',
  through = (s, A) =>
    plans()
      .filter(p => p !== s && SEEN.has(p.id))
      .flatMap(p => plan(A, { ...p, set: p.id, fills: false }))
      .filter(p => p.k === 'path' || p.k === 'circ')
      .map(p => ({ ...p, col: SEEC, white: 0 }));
// what you just drew stays in hand, and its layer with it. Let go, and the layer slips away.
const lent = () => D.items.filter(o => o.id >= LENS0 && !o.only && o.type !== undefined && LENS.has(ty(o.type).plan)),
  holding = () => picked().some(o => o.type !== undefined && LENS.has(ty(o.type).plan));
function endLens() {
  if (!LENS.size || T.k !== 'select' || drag || holding()) return;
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
