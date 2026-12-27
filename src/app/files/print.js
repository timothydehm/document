// PDF and DXF
async function pdf(list) {
  if (D.edit) doneEdit();
  if (!window.jspdf) return say('PDF library unavailable.');
  list = [].concat(list);
  for (const s of list) {
    for (const f of D.frames) if (f.on === s.id && f.t === 'pic') await pic(f.name).catch(() => {});
    for (const f of unders()) if (airOf(s, f)) await pic(grayN((f.adj || f).img)).catch(() => {});
  }
  const [W, H] = paperOf(list[0]),
    d = new jspdf.jsPDF({ unit: 'in', format: [W, H], orientation: W > H ? 'l' : 'p' });
  d.addFileToVFS('m.ttf', MONO);
  d.addFont('m.ttf', 'mono', 'normal');
  d.setFont('mono');
  asPaper(() =>
    list.forEach((s, i) => {
      const [W, H] = paperOf(s);
      if (i) d.addPage([W, H], W > H ? 'l' : 'p');
      pageOf(d, s, W, H);
    })
  );
  return d.output('blob');
}
function pageOf(d, s, W, H) {
  const hex = c => {
      c = c.slice(1);
      if (c.length === 3) c = [...c].map(x => x + x).join('');
      return [0, 2, 4].map(i => parseInt(c.substr(i, 2), 16));
    },
    poly = (q, m, c) =>
      d.lines(
        q.slice(1).map((a, i) => [a[0] - q[i][0], a[1] - q[i][1]]),
        q[0][0],
        q[0][1],
        [1, 1],
        m,
        c
      );
  const drawL = (l, Tf, k, bx) => {
    for (const p of l) {
      const col = p.col || INK;
      if (p.k === 'img') {
        const im = IME.get(p.gray ? grayN(p.name) : p.name);
        if (!im) continue;
        const c4 = corners([p.x, p.y, p.x + p.w, p.y + p.h]).map(Tf);
        if (!p.gray && Math.abs(c4[0][1] - c4[1][1]) < 1e-4) {
          d.addImage(
            IMG[p.name],
            'JPEG',
            c4[0][0],
            c4[0][1],
            c4[1][0] - c4[0][0],
            c4[3][1] - c4[0][1],
            p.name,
            'FAST'
          );
          continue;
        }
        const b = bx || [0, 0, W, H],
          q = 150,
          c = document.createElement('canvas');
        c.width = b[2] * q;
        c.height = b[3] * q;
        const x = c.getContext('2d');
        x.fillStyle = '#fff';
        x.fillRect(0, 0, c.width, c.height);
        x.globalAlpha = p.op || 1;
        const [a, e, , g] = c4;
        x.setTransform(
          ((e[0] - a[0]) * q) / im.width,
          ((e[1] - a[1]) * q) / im.width,
          ((g[0] - a[0]) * q) / im.height,
          ((g[1] - a[1]) * q) / im.height,
          (a[0] - b[0]) * q,
          (a[1] - b[1]) * q
        );
        x.drawImage(im, 0, 0);
        d.addImage(c.toDataURL('image/jpeg', 0.8), 'JPEG', b[0], b[1], b[2], b[3], undefined, 'FAST');
        continue;
      }
      if (p.k === 'hatch') {
        if (!p.S.length) continue;
        d.setLineCap(p.w && !p.cut ? 1 : 0);
        d.setLineWidth(p.w || PEN.fine[0]);
        d.setDrawColor(...hex(p.col));
        d.setLineDashPattern([], 0);
        p.S.forEach(l => l.map(Tf).forEach((q, i) => (i ? d.lineTo(q[0], q[1]) : d.moveTo(q[0], q[1]))));
        d.stroke();
        d.setLineCap(0);
        continue;
      }
      if (p.k === 'poly') {
        {
          const a = hex(p.fill),
            o = p.clear ? 1 : p.op || 1;
          if (p.clear) d.setGState(new d.GState({ opacity: p.op }));
          d.setFillColor(...a.map(c => Math.round(255 - (255 - c) * o)));
        }
        p.R.forEach(q => poly(q.map(Tf), null, true));
        d.fillEvenOdd();
        if (p.clear) d.setGState(new d.GState({ opacity: 1 }));
        continue;
      }
      if (p.k === 'text') {
        if (p.ghost) continue;
        const q = place_(p, Tf, k);
        d.setFontSize(p.size * k * 97.2);
        if (p.halo || p.gap) {
          const w = d.getTextWidth(p.str) + 0.05,
            h = p.size * k * 1.3,
            c = Math.cos(q[2]),
            n = Math.sin(q[2]),
            x0 = p.anchor === 'start' ? -0.025 : p.anchor === 'end' ? 0.025 - w : -w / 2;
          poly(
            [
              [x0, -h * 0.85],
              [x0 + w, -h * 0.85],
              [x0 + w, h * 0.15],
              [x0, h * 0.15]
            ].map(([a, b]) => [q[0] + a * c - b * n, q[1] + a * n + b * c]),
            'F',
            true,
            d.setFillColor(255, 255, 255)
          );
        }
        if (q[2]) {
          const w = d.getTextWidth(p.str) / 2;
          d.setTextColor(...hex(col));
          d.text(p.str, q[0] - Math.cos(q[2]) * w, q[1] - Math.sin(q[2]) * w, { angle: (-q[2] * 180) / Math.PI });
          continue;
        }
        d.setTextColor(...hex(col));
        d.text(p.str, q[0], q[1], { align: { start: 'left', middle: 'center', end: 'right' }[p.anchor] });
        continue;
      }
      d.setLineWidth(PN(p.pen)[0]);
      d.setDrawColor(...hex(col));
      d.setFillColor(...hex(p.dot ? col : '#ffffff'));
      d.setLineDashPattern(p.dash ? p.dash.map(x => x * k) : [], 0);
      const m = p.dot || p.white ? 'FD' : 'S';
      if (p.k === 'circ') {
        const c = Tf(p.c);
        d.circle(c[0], c[1], p.r * k, m);
      } else poly(flat(p.pts, p.closed).map(Tf), m, !!p.closed);
    }
    d.setLineDashPattern([], 0);
  };
  const A = D.scale;
  onSheet(s, (kind, l, Tf, z, box) => {
    const T_ = p => {
        const q = Tf(p);
        return [(q[0] - s.x) / A, (q[1] - s.y) / A];
      },
      go = () =>
        drawL(
          l,
          T_,
          z / A,
          box && [(box[0] - s.x) / A, (box[1] - s.y) / A, (box[2] - box[0]) / A, (box[3] - box[1]) / A]
        );
    if (!box) return go();
    const b = [(box[0] - s.x) / A, (box[1] - s.y) / A, (box[2] - box[0]) / A, (box[3] - box[1]) / A];
    d.saveGraphicsState();
    d.rect(...b, null);
    d.clip();
    d.discardPath();
    go();
    d.restoreGraphicsState();
  });
}
function dxf() {
  const o = [
      '0',
      'SECTION',
      '2',
      'HEADER',
      '9',
      '$ACADVER',
      '1',
      'AC1009',
      '0',
      'ENDSEC',
      '0',
      'SECTION',
      '2',
      'ENTITIES'
    ],
    g = (...a) => o.push(...a.map(String));
  [...D.sites, ...real(1).filter(x => !hidden(x))].forEach(x => {
    const L = (x.k === 'site' ? 'SITE' : x.type !== undefined ? ty(x.type).name : groupOf(x))
        .toUpperCase()
        .replace(/\W+/g, '_'),
      pl = (p, c) => {
        g(0, 'POLYLINE', 8, L, 66, 1, 70, c ? 1 : 0);
        p.forEach(q => g(0, 'VERTEX', 8, L, 10, r2(q[0]), 20, r2(-q[1]), 42, +(-(q[2] || 0)).toFixed(6)));
        g(0, 'SEQEND');
      };
    if (x.pts && x.k !== 'fill') return pl(x.pts, closed(x));
    itemPrims(x, 240, INK).forEach(p => {
      if (p.k === 'poly') return;
      if (p.k === 'circ') g(0, 'CIRCLE', 8, L, 10, p.c[0], 20, -p.c[1], 40, p.r);
      else if (p.k === 'text') g(0, 'TEXT', 8, L, 10, p.p[0], 20, -p.p[1], 40, p.size, 1, p.str);
      else if (p.pts) pl(p.pts, p.closed);
    });
  });
  {
    const g_ = ground();
    if (g_.any) {
      const C = inPar(null, () => contours());
      [
        [C.ex, 'CONTOUR_EXISTING'],
        [C.pr, 'CONTOUR_NEW']
      ].forEach(([l, L]) =>
        l.forEach(c =>
          c.paths.forEach(p => {
            const z = r2(c.L * 12);
            g(0, 'POLYLINE', 8, L, 66, 1, 30, z, 70, 0);
            p.forEach(q => g(0, 'VERTEX', 8, L, 10, r2(q[0]), 20, r2(-q[1]), 30, z));
            g(0, 'SEQEND');
          })
        )
      );
    }
  }
  g(0, 'ENDSEC', 0, 'EOF');
  return o.join('\n');
}
