// Trim overlaps: draw roughly, then see where shapes lie on each other and click what stays there
const above = (a, b) => rank(a) > rank(b) || (rank(a) === rank(b) && D.items.indexOf(a) > D.items.indexOf(b));
// what is left of o without r, biggest piece first. Nothing when it would be a ring around r, or hardly anything
function without(o, r) {
  const q = shapeOp('take', o.pts, r);
  if (q.some(x => x.hole)) return null;
  const l = q
    .map(x => x.pts)
    .filter(p => Math.abs(areaR(p)) > 72)
    .sort((a, b) => Math.abs(areaR(b)) - Math.abs(areaR(a)));
  return l.length ? l : null;
}
/* where two shapes lie on each other, one entry for each piece: the shapes, the one on top first, and which of them could stay.
   A shape in the middle of another is no overlap: it stands on it. Buildings, and what is locked or was there before, are never cut */
function overlapsOf() {
  const l = groundOn().filter(o => !isFoot(o)),
    out = [];
  l.forEach((a, i) =>
    l.slice(i + 1).forEach(b => {
      if (apart(a.pts, b.pts)) return;
      const f = firmIn(a) === 3 ? a : firmIn(b) === 3 ? b : null;
      if (firmIn(a) === 3 && firmIn(b) === 3) return;
      const top = f || (above(a, b) ? a : b),
        low = top === a ? b : a;
      // new work over what was there before is demolition, not an overlap
      if (f && firm(f) !== 3 && !above(f, low)) return;
      shapeOp('common', a.pts, b.pts)
        .filter(x => !x.hole && Math.abs(areaR(x.pts)) > 12)
        .forEach(({ pts }) => {
          if (!without(low, pts)) return;
          out.push({ pts, top: top.id, low: low.id, can: !f && without(top, pts) ? [top.id, low.id] : [top.id] });
        });
    })
  );
  return out;
}
let OVL = { k: '', l: [] }; // the overlaps of the drawing as it stands
const overlapsNow = () => {
  const k = [edits, ap, D.items.length].join();
  if (OVL.k !== k) OVL = { k, l: overlapsOf() };
  return OVL.l;
};
/* what was decided is kept while the tool is on, as {p, stays} for one spot or {stays, whole} for a whole shape, and worked out again
   from the drawing as it was when the tool started. So a second click on a spot can give it to the other shape */
const freshCuts = () => ({ base: clone(D.items), said: [], now: JSON.stringify(D.items) });
const cutsNow = () => {
  // something else changed the drawing, or an undo did
  if (!T.cuts || (!T.cuts.busy && T.cuts.now !== JSON.stringify(D.items))) T.cuts = freshCuts();
  return T.cuts;
};
function cutOff(id, r) {
  const o = byId(id),
    q = o && without(o, r);
  if (!q) return;
  o.pts = q[0];
  q.slice(1).forEach(pts => D.items.splice(D.items.indexOf(o) + 1, 0, { ...clone(o), id: D.next++, pts }));
}
function recut(C) {
  D.items = clone(C.base);
  C.said.forEach(d => {
    d.r = [];
    // a shape kept whole is still cut at a building, and that can bring out more to cut
    for (let i = 0; i < (d.whole ? 3 : 1); i++) {
      memo = new Map();
      const l = overlapsOf().filter(
        x =>
          [x.top, x.low].includes(d.stays) && (d.whole || (x.can.includes(d.stays) && inside(d.p, flat(x.pts, true))))
      );
      l.forEach(x => {
        d.r.push(x);
        const w = x.can.includes(d.stays) ? d.stays : x.top;
        cutOff(w === x.top ? x.low : x.top, x.pts);
      });
      if (!l.length) break;
    }
  });
  memo = new Map();
  const W = new Map(C.base.map(o => [o.id, o]));
  retie(
    C.base,
    D.items.filter(o => o.k === 'area' && o.pts && W.has(o.id)),
    W
  );
}
// what a click at p would do: who stays, and the pieces the others lose
function cutAim(p) {
  const l = overlapsNow(),
    hit = l.filter(x => inside(p, flat(x.pts, true)));
  if (hit.length) {
    // the one on top of everything here
    const w = hit.map(x => x.top).find(id => !hit.some(x => x.low === id)) ?? hit[0].top;
    return { stays: w, p, r: hit.filter(x => x.top === w || (x.low === w && x.can.includes(w))) };
  }
  for (const d of cutsNow().said) {
    const x = d.r.find(x => inside(p, flat(x.pts, true)));
    if (!x) continue;
    if (x.can.length < 2) return { fixed: x.top, r: [x] };
    return { stays: x.can.find(id => id !== d.stays), p, r: [x], again: d };
  }
  const o = groundOn()
    .filter(o => inside(p, flat(o.pts, true)))
    .sort((a, b) => (above(a, b) ? -1 : 1))[0];
  if (!o) return null;
  return { stays: o.id, whole: true, r: l.filter(x => [x.top, x.low].includes(o.id)) };
}
const nameOf_ = id => (byId(id) ? ty(byId(id).type).name : '');
function cutClick(p) {
  const C = cutsNow(),
    a = cutAim(p);
  if (!a || (!a.r.length && !a.fixed))
    return say(overlapsNow().length ? 'Nothing overlaps there.' : 'Nothing overlaps.');
  if (a.fixed) return say(nameOf_(a.fixed) + ' always stays.');
  if (a.again && !a.again.whole) C.said = C.said.filter(d => d !== a.again);
  const d = { stays: a.stays, whole: !!a.whole, p: a.p, r: [] };
  // a spot that is decided again comes first, before what decided it the last time
  if (a.again) C.said.unshift(d);
  else C.said.push(d);
  commitCuts(C);
  const n = overlapsNow().length;
  say(nameOf_(a.stays) + ' stays. ' + (n ? n + ' left.' : 'No overlaps left. Enter to finish.'));
}
function commitCuts(C) {
  T.cuts = C;
  C.busy = true;
  try {
    commit(() => recut(C));
  } finally {
    C.busy = false;
    C.now = JSON.stringify(D.items);
  }
  opts();
  over();
}
// the rest as they look: what is on top stays
function cutRest() {
  const C = cutsNow(),
    n = overlapsNow().length;
  if (!n) return;
  // cutting one can bring out another
  for (let i = 0, was = ''; i < 5 && overlapsNow().length && was !== C.now; i++) {
    was = C.now;
    overlapsNow().forEach(x => {
      const p = middleOf(x.pts);
      if (p) C.said.push({ stays: x.top, p, r: [] });
    });
    commitCuts(C);
  }
  say('Trimmed to what is on top.');
}
// a spot well inside a ring
function middleOf(r) {
  const f = flat(r, true),
    b = bbox(f);
  let best = null;
  for (let i = 1; i < 12; i++)
    for (let j = 1; j < 12; j++) {
      const p = [b[0] + ((b[2] - b[0]) * i) / 12, b[1] + ((b[3] - b[1]) * j) / 12],
        d = inside(p, f) ? near(r, p, true).d : 0;
      if (d > (best ? best.d : 0)) best = { p, d };
    }
  return best && best.p;
}
function startCuts() {
  if (onDetail()) return say('Overlaps are trimmed on a plan.');
  setTool('overlaps');
  const n = overlapsNow().length;
  say(n ? 'Click what stays. Click again to switch.' : 'Nothing overlaps.');
}
function ghostCuts() {
  const d = r => dOf(r, true, S, Z, r1),
    a = inWin(S(cur)) && cutAim(RAW),
    on = a ? a.r : [];
  let h = `<defs><pattern id="cutH" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V7" stroke="${RED}" stroke-width="1.4"/></pattern></defs>`;
  cutsNow().said.forEach(x =>
    x.r.forEach(
      q =>
        (h += `<path d="${d(q.pts)}" fill="none" stroke="${RED}" stroke-width="1" stroke-dasharray="3 3" opacity=".6"/>`)
    )
  );
  overlapsNow().forEach(
    x =>
      (h += `<path d="${d(x.pts)}" fill="url(#cutH)" stroke="${RED}" stroke-width="1.5" ${on.includes(x) ? '' : 'opacity=".55"'}/>`)
  );
  const o = a && on.length && byId(a.stays ?? a.fixed);
  if (o) {
    if (a.again) h += `<path d="${d(on[0].pts)}" fill="${RED}" fill-opacity=".12"/>`;
    h += line_(o.pts, true, 3) + tag_(S(RAW), nameOf_(o.id) + ' stays');
  }
  return h;
}
