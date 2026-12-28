// The aerial or survey under the drawing
function photoOf() {
  const f = D.field;
  if (!f) return null;
  return f.adj && !seeOrig ? f.adj : f;
}
function aerial(op) {
  const f = D.field;
  if (!f || !f.on) return [];
  const a = photoOf();
  return [{ k: 'img', name: a.img, x: a.x, y: a.y, w: a.w, h: a.h, op: inSite() ? op : 0.55, gray: !inSite() }];
}
const pageAir = s => {
  const lit = SCRN && refLit && refLit(s),
    l = unders()
      .slice()
      .reverse()
      .filter(f => (lit && LTH(f)) || airOf(s, f));
  if (!l.length) return [];
  const w = !lit && l.some(f => airOf(s, f) === 'around');
  return [
    ...l.map(f => {
      const a = f.adj || f;
      return {
        k: 'img',
        name: a.img,
        x: a.x,
        y: a.y,
        w: a.w,
        h: a.h,
        op: lit && LTH(f) ? 0.38 : 0.32,
        gray: lit && LTH(f) ? 0 : 1
      };
    }),
    ...(w ? inPar(scope(s), sites).map(x => ({ k: 'poly', R: [flat(x.pts, true)], fill: '#ffffff' })) : [])
  ];
};
// moves, sizes and turns the photo so two of its points land on two others
async function turnPhoto(a, b, set = {}, north = null) {
  const f = D.field,
    o = photoOf(),
    k = dist(b[0], b[1]) / dist(a[0], a[1]),
    t = ang(V.sub(a[1], a[0]), V.sub(b[1], b[0])),
    W = p => V.add(b[0], V.rot(V.sub(p, a[0]), t), k),
    // what it knows about itself: feet to a printed inch, and how far it has been turned
    note_ = () => {
      Object.assign(f, set);
      if (f.per) f.per *= k;
      if (t) f.t = r2((((+f.t || 0) + (t * 180) / Math.PI + 540) % 360) - 180);
      if (north !== null) D.loc.north = r1(north);
    };
  if (!isFinite(k) || k <= 0) throw Error('The two points are too close.');
  if (Math.abs(t) < 0.0009) {
    commit(() => {
      const q = W([o.x, o.y]);
      Object.assign(o, { x: q[0], y: q[1], w: o.w * k, h: o.h * k });
      f.pts = f.pts.map(p => ({ id: p.id, ...W([p[0], p[1]]) }));
      note_();
    });
  } else {
    const im = await pic(o.img),
      c0 = corners([o.x, o.y, o.x + o.w, o.y + o.h]).map(W),
      bb = bbox(c0),
      q = Math.min(3000 / Math.max(bb[2] - bb[0], bb[3] - bb[1]), im.width / (o.w * k)),
      c = document.createElement('canvas');
    c.width = (bb[2] - bb[0]) * q;
    c.height = (bb[3] - bb[1]) * q;
    const x = c.getContext('2d');
    x.fillStyle = '#fff';
    x.fillRect(0, 0, c.width, c.height);
    x.translate((c0[0][0] - bb[0]) * q, (c0[0][1] - bb[1]) * q);
    x.rotate(t);
    x.drawImage(im, 0, 0, o.w * k * q, o.h * k * q);
    const n = o.img.replace(/\.jpg$/, '') + '-aligned.jpg';
    IMG[n] = c.toDataURL('image/jpeg', 0.88);
    commit(() => {
      Object.assign(f, {
        img: n,
        x: bb[0],
        y: bb[1],
        w: bb[2] - bb[0],
        h: bb[3] - bb[1],
        adj: null,
        pts: f.pts.map(p => ({ id: p.id, ...W([p[0], p[1]]) }))
      });
      note_();
    });
  }
  under_();
}
