// From the project to the screen: coordinates, and shapes to SVG
const Sw = p => [p[0] * Z + off[0], p[1] * Z + off[1]],
  Mw = s => [(s[0] - off[0]) / Z, (s[1] - off[1]) / Z],
  S = p => Sw(AS.out(p)),
  M = s => AS.into(Mw(s)),
  r1 = n => +n.toFixed(1),
  r2 = n => +n.toFixed(3);
function dOf(p, c, Tf, z, f) {
  let h = 'M' + Tf(xy(p[0])).map(f).join(' ');
  segs(p, c).forEach((s, i, l) => {
    const e = Tf(s.b).map(f).join(' ');
    if (s.k) {
      const q = arc(s),
        r = f(q.r * z);
      h += `A${r} ${r} 0 ${Math.abs(q.th) > Math.PI ? 1 : 0} ${s.k > 0 ? 1 : 0} ${e}`;
    } else if (!(c && i === l.length - 1)) h += 'L' + e;
  });
  return h + (c ? 'Z' : '');
}
// where text sits: its point, then a nudge that stays square to the page, or runs along a line
function place_(p, Tf, z) {
  const q = Tf(p.p),
    d = p.d || [0, 0];
  if (!p.along) return [q[0] + d[0] * z, q[1] + d[1] * z, 0];
  const e = Tf(V.add(p.p, p.along));
  let a = Math.atan2(e[1] - q[1], e[0] - q[0]);
  if (a > Math.PI / 2 - 0.01) a -= Math.PI;
  if (a < -Math.PI / 2 - 0.01) a += Math.PI;
  const n = V.rot([d[0] * z, d[1] * z], a);
  return [q[0] + n[0], q[1] + n[1], a];
}
let LW = 1;
function svg(l, Tf, z, raw, force, bump = 0) {
  const f = raw ? r2 : r1;
  let h = '',
    dim = false;
  for (const p of l) {
    if (!!p.faint !== dim) h += (dim = !dim) ? '<g opacity=".3">' : '</g>';
    const col = force || p.col || INK;
    if (p.k === 'hatch') {
      // the same marks at every zoom, only bigger. Too thin for the screen, a line pales instead of thickening. Up close it stays as thin as any other line
      const near = Math.min(158, p.A * z),
        w0 = (p.w || PEN.fine[0]) * (raw ? p.A : p.dot ? near * Math.sqrt((p.A * z) / near) : near),
        w = raw ? w0 : Math.max(0.45, w0);
      if (!raw && p.g * z < 1) continue;
      h += `<path d="${p.S.map(l => 'M' + l.map(q => Tf(q).map(f).join(' ')).join('L')).join('')}" fill="none" stroke="${p.col}" stroke-width="${r2(w)}"${p.w && !p.cut ? ' stroke-linecap="round" stroke-linejoin="round"' : ''}${w0 < w ? ` stroke-opacity="${r2(w0 / w)}"` : ''}/>`;
      continue;
    }
    if (p.k === 'poly') {
      h += `<path d="${p.R.map(q => dOf(q, true, Tf, z, f)).join('')}" fill="${p.fill}" fill-rule="evenodd"${p.op ? ` fill-opacity="${p.op}"` : ''}/>`;
      continue;
    }
    if (p.k === 'img') {
      const a = Tf([p.x, p.y]),
        b_ = Tf([p.x + p.w, p.y]),
        c_ = Tf([p.x, p.y + p.h]);
      h += `<image href="${esc(srcOf(p))}" width="1000" height="1000" transform="matrix(${[(b_[0] - a[0]) / 1e3, (b_[1] - a[1]) / 1e3, (c_[0] - a[0]) / 1e3, (c_[1] - a[1]) / 1e3, a[0], a[1]].map(n => +n.toFixed(6)).join(' ')})" preserveAspectRatio="none"${p.op ? ` opacity="${p.op}"` : ''}/>`;
      continue;
    }
    if (p.k === 'text') {
      const q = place_(p, Tf, z),
        s = p.size * z * 1.35;
      if (p.gap && (raw || s > 2.6)) {
        const w = p.str.length * s * 0.3 + s * 0.25,
          c = Math.cos(q[2]),
          n = Math.sin(q[2]),
          m = [q[0] + n * s * 0.33, q[1] - c * s * 0.33];
        h += `<path d="M${f(m[0] - c * w)} ${f(m[1] - n * w)}L${f(m[0] + c * w)} ${f(m[1] + n * w)}" stroke="#fff" stroke-width="${f(s * 0.9)}"/>`;
      }
      if (raw || s > 2.6)
        h += `<text x="${f(q[0])}" y="${f(q[1])}"${q[2] ? ` transform="rotate(${r2((q[2] * 180) / Math.PI)} ${f(q[0])} ${f(q[1])})"` : ''} font-size="${f(s)}" text-anchor="${p.anchor}" fill="${col}"${p.halo ? ` stroke="#fff" stroke-width="${f(s * 0.3)}" paint-order="stroke"` : ''}>${esc(p.str)}</text>`;
      continue;
    }
    const w =
        HAIR && !raw
          ? 1 + bump
          : raw
            ? PN(p.pen)[0] * p.A
            : Math.max(
                PN(p.pen)[1] * LW,
                PN(p.pen)[0] * (typeof p.pen === 'number' && p.pen > PMIN * 1.02 ? p.A * z : Math.min(158, p.A * z))
              ) + bump,
      st = `fill="${p.dot ? col : p.white ? '#fff' : 'none'}" stroke="${col}" stroke-width="${r2(w)}"${p.dash ? ` stroke-dasharray="${p.dash.map(d => f(d * z)).join(' ')}"` : ''}`;
    if (p.k === 'circ') {
      const c = Tf(p.c);
      h += `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(p.r * z)}" ${st}/>`;
    } else h += `<path d="${dOf(p.pts, p.closed, Tf, z, f)}" ${st}/>`;
  }
  return dim ? h + '</g>' : h;
}
const rect = (b, x) => {
  const a = Sw(b);
  return `<rect x="${r1(a[0])}" y="${r1(a[1])}" width="${r1(Math.max(0, (b[2] - b[0]) * Z))}" height="${r1(Math.max(0, (b[3] - b[1]) * Z))}" ${x}/>`;
};
const mid = () => {
    const b = siteB();
    return [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2];
  },
  siteA = () => D.scale;
// gray copies of pictures, and loaded ones for the PDF
const IME = new Map(),
  grayN = n => 'gray:' + n;
async function pic(n) {
  if (IME.has(n)) return IME.get(n);
  const g = n.startsWith('gray:'),
    src = IMG[g ? n.slice(5) : n];
  if (!src) return null;
  const im = await loadImg(src);
  if (!g) {
    IME.set(n, im);
    return im;
  }
  const c = document.createElement('canvas');
  c.width = im.width;
  c.height = im.height;
  const x = c.getContext('2d');
  x.drawImage(im, 0, 0);
  const d = x.getImageData(0, 0, c.width, c.height),
    a = d.data;
  for (let i = 0; i < a.length; i += 4) a[i] = a[i + 1] = a[i + 2] = a[i] * 0.3 + a[i + 1] * 0.59 + a[i + 2] * 0.11;
  x.putImageData(d, 0, 0);
  const u = c.toDataURL('image/jpeg', 0.82);
  IMG_G.set(n, u);
  const m = await loadImg(u);
  IME.set(n, m);
  return m;
}
const IMG_G = new Map(),
  srcOf = p => {
    if (!p.gray) return IMG[p.name] || '';
    const k = grayN(p.name);
    if (!IMG_G.has(k)) {
      IMG_G.set(k, '');
      pic(k)
        .then(() => {
          render();
          later();
        })
        .catch(() => {});
    }
    return IMG_G.get(k);
  };
