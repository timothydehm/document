// A parcel outline from a map file
const mPer = lat => {
  const r = (lat * Math.PI) / 180;
  return [
    111412.84 * Math.cos(r) - 93.5 * Math.cos(3 * r) + 0.118 * Math.cos(5 * r),
    111132.92 - 559.82 * Math.cos(2 * r) + 1.175 * Math.cos(4 * r)
  ];
};
function rings(txt) {
  const out = [],
    put_ = (r, n) => r && r.length > 3 && out.push([r, n]);
  if (/^\s*\{/.test(txt)) {
    const J = JSON.parse(txt);
    (J.features || [J.type === 'Feature' ? J : { geometry: J }]).forEach(f => {
      const g = f.geometry,
        q = f.properties || {},
        n = q.name || q.Name || q.address || q.parcelnumb || q.PPN || '';
      if (!g) return;
      if (g.type === 'Polygon') put_(g.coordinates[0], n);
      if (g.type === 'MultiPolygon') g.coordinates.forEach(c => put_(c[0], n));
    });
  } else {
    const x = new DOMParser().parseFromString(txt, 'text/xml');
    [...x.getElementsByTagName('Polygon')].forEach(p => {
      const o = p.getElementsByTagName('outerBoundaryIs')[0] || p,
        c = o.getElementsByTagName('coordinates')[0];
      let m = p.parentNode;
      while (m && m.nodeName !== 'Placemark') m = m.parentNode;
      const n = m && [...m.children].find(e => e.nodeName === 'name');
      if (c)
        put_(
          c.textContent
            .trim()
            .split(/\s+/)
            .map(s => s.split(',').map(Number)),
          n ? n.textContent.trim() : ''
        );
    });
  }
  if (!out.length) throw Error('No outline in that file');
  return out.slice(0, 60);
}
function addParcels(txt) {
  const R = rings(txt),
    all = R.flatMap(r => r[0]),
    fresh = !D.items.length && !D.loc.ref,
    I_ = 39.3700787,
    mean_ = i => all.reduce((s, p) => s + p[i], 0) / all.length;
  commit(() => {
    let q = D.loc.ref;
    const pos = (p, q) => {
      const [mx, my] = mPer(q.lat);
      return [(p[0] - q.lon) * mx * I_ + q.x, -(p[1] - q.lat) * my * I_ + q.y];
    };
    if (!q) {
      q = { lat: mean_(1), lon: mean_(0), x: 0, y: 0 };
      const b = bbox(all.map(p => pos(p, q)));
      if (fresh) {
        q.x = -b[0];
        q.y = -b[1];
      } else {
        const s = siteB();
        q.x = s[2] + 30 * F - b[0];
        q.y = s[1] - b[1];
      }
      D.loc = { ...D.loc, lat: q.lat.toFixed(6), lon: q.lon.toFixed(6), north: 0, ref: q };
    }
    if (fresh) D.sites = [];
    R.forEach(([r, n], i) => {
      const p = r.map(c => pos(c, q));
      if (dist(p[0], p[p.length - 1]) < 1) p.pop();
      D.sites.push({
        id: D.sites.length ? D.next++ : 0,
        k: 'site',
        name: String(n || 'Site ' + (D.sites.length + 1)),
        pts: p
      });
    });
  });
  if (onDetail()) goPage(pg(cs));
  jump('site');
  return R.length + ' site' + (R.length > 1 ? 's' : '') + ' added.';
}
