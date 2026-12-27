// Pictures and blocks of text on a sheet
const tw_ = (t, em) => t.length * 0.6 * em,
  WZ = { Small: S2 * 1.35, Body: S3 * 1.35, Heading: S4 * 1.35, Title: 0.72 },
  isP = f => f.t === 'pic' || f.t === 'words';
const wordsL = f =>
  cached('wl' + f.id, () => {
    const em = WZ[f.size] || 0.15,
      out = [];
    String(f.str)
      .split('\n')
      .forEach(l => {
        const m = /^\s*[-•]\s+/.exec(l),
          ind = m ? em * 1.4 : 0;
        if (m) l = l.slice(m[0].length);
        let c = '',
          first = true;
        const push = () => {
          out.push({ s: c, x: ind, b: m && first });
          first = false;
          c = '';
        };
        l.split(' ').forEach(w => {
          const n = c ? c + ' ' + w : w;
          if (c && tw_(n, em) > f.w - ind) push();
          c = c ? c + ' ' + w : w;
        });
        push();
      });
    return { em, l: out, h: out.length * em * 1.38 };
  });
const pBox = f => {
  const A = D.scale,
    h = f.t === 'pic' ? f.h + (f.cap ? 0.2 : 0) : wordsL(f).h;
  return [f.x, f.y, f.x + f.w * A, f.y + h * A];
};
function pagePrims(f) {
  const A = D.scale,
    out = [];
  if (f.t === 'pic') {
    out.push({ k: 'img', name: f.name, x: f.x, y: f.y, w: f.w * A, h: f.h * A });
    if (f.cap) out.push(text([f.x, f.y + (f.h + 0.15) * A], f.cap.toUpperCase(), S2 * A, 'start'));
    return out;
  }
  const L = wordsL(f);
  L.l.forEach((l, i) => {
    const y = f.y + (i * 1.38 + 1) * L.em * A;
    if (l.b) out.push(circ([f.x + L.em * 0.7 * A, y - L.em * 0.32 * A], L.em * 0.13 * A, 'fine', A, { dot: 1 }));
    if (l.s) out.push(text([f.x + l.x * A, y], l.s, (L.em / 1.35) * A, 'start'));
  });
  return out;
}
async function addPicture(file) {
  say('Reading ' + file.name + '…');
  const im = await createImageBitmap(file),
    k = Math.min(1, 2000 / Math.max(im.width, im.height)),
    c = document.createElement('canvas');
  c.width = Math.round(im.width * k);
  c.height = Math.round(im.height * k);
  const x = c.getContext('2d');
  x.fillStyle = '#fff';
  x.fillRect(0, 0, c.width, c.height);
  x.drawImage(im, 0, 0, c.width, c.height);
  let n = slug(file.name.replace(/\.[^.]+$/, '')) + '.jpg',
    i = 2;
  while (IMG[n]) n = slug(file.name.replace(/\.[^.]+$/, '')) + '-' + i++ + '.jpg';
  IMG[n] = c.toDataURL('image/jpeg', 0.88);
  const w = win(page()),
    W = nearW(Math.min(4, ((w[3] - w[1] - 0.6) * c.width) / c.height));
  let f;
  commit(
    () =>
      (f = putF({
        t: 'pic',
        on: ap,
        name: n,
        ...pXY(W, (W * c.height) / c.width),
        w: r2(W),
        h: r2((W * c.height) / c.width),
        cap: ''
      }))
  );
  T = { k: 'select' };
  sel = new Set([f.id]);
  opts();
  over();
  panel();
  say('Picture added.');
}
const pXY = (w, h) => {
  const g = GR(),
    p = openSpot(w, h, page()) || [g.x0, g.y0];
  return { px: r2(p[0]), py: r2(p[1]) };
};
function addWords() {
  let f;
  commit(() => {
    const W = nearW(4);
    f = putF({ t: 'words', on: ap, str: 'Text', size: 'Body', ...pXY(W, 0.5), w: r2(W) });
  });
  sel = new Set([f.id]);
  over();
  panel();
  editWords(f);
}
