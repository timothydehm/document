// Dragging a box to select. To the right it takes what is fully inside, to the left everything it touches
const boxLeft = ([a, b]) => b[0] < a[0];
// the lines of a thing as it is drawn, turned the way the sheet is
function boxLines(o) {
  const R = l => l.map(AS.R);
  if (o.pts) {
    const p = R(flat(o.pts, closed(o)));
    return [closed(o) ? [...p, p[0]] : p];
  }
  if (o.k === 'dim' && !o.rad) {
    const g = dimGeo(o);
    return [R([g.a, g.p, g.q, g.b])];
  }
  if (o.k === 'point' && !artOf(o) && !['person', 'seated', 'treeside'].includes(ty(o.type).look)) {
    const r = wide(o) * 6;
    return [R(Array.from({ length: 25 }, (_, i) => V.add([o.x, o.y], V.rot([r, 0], (i * Math.PI) / 12))))];
  }
  const p = R(corners(bounds(o)));
  return [[...p, p[0]]];
}
function boxHits(box) {
  const q = bbox(box.map(s => AS.R(M(s)))),
    left = boxLeft(box);
  return here().filter(o => {
    if (o.k === 'site' || unseen(o) || locked(o) || !(ds || lensed(() => onPage(o)))) return false;
    const l = boxLines(o);
    return left
      ? l.some(p => p.some((a, i) => inBox(a, q) || (i && cutsBox(p[i - 1], a, q))))
      : l.every(p => p.every(a => inBox(a, q)));
  });
}
// the box, and what letting go would select
function boxSvg(box) {
  const [a, b] = box,
    l = boxHits(box);
  return (
    (l.length < 300 ? l.map(litUp).join('') : '') +
    `<rect x="${Math.min(a[0], b[0])}" y="${Math.min(a[1], b[1])}" width="${Math.abs(a[0] - b[0])}" height="${Math.abs(a[1] - b[1])}" fill="${RED}" fill-opacity="${boxLeft(box) ? 0.1 : 0.04}" stroke="${RED}" ${boxLeft(box) ? 'stroke-dasharray="5 4"' : 'stroke-width="1.5"'}/>`
  );
}
