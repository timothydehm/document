// Pieces too small to read on the sheet: they keep their real size, and only patches of them are drawn to hint at the rest
const READS = { cobble: 0.04, flag: 0.045, boards: 0.03 }, // the smallest a piece can be on paper and still be drawn everywhere, in inches
  MANY = 14000, // more pieces than this in one shape are hinted at too
  PIECE_MAX = 160000;
/* where the pattern shows, for pieces of this size, p inches wide on paper. null: everywhere.
   Patches gather along the edges and drift into the middle, and there are fewer of them the smaller the pieces are */
function patchesOf(R, A, size_, least = 0.03) {
  const p = Math.min(...size_) / A,
    b = bbox(R.flat()),
    w = b[2] - b[0],
    h = b[3] - b[1],
    // boards are few and long, however big the deck is
    count = size_[1] ? (w * h) / size_[0] / size_[1] : 0;
  if (p >= least && count <= MANY) return null;
  const share = Math.min(0.12 + 0.43 * Math.min(1, p / least), count ? MANY / count : 1),
    size = 0.2 * A,
    band = 0.16 * A,
    score = q =>
      NAT_.drift(q, size, 61) * 0.55 +
      NAT_.drift(q, size * 3, 64) * 0.2 +
      NAT_.drift(q, size * 0.4, 62) * 0.25 +
      0.12 * (1 - Math.min(1, NAT_.dE(q, R, band) / band)),
    // how high to set the bar so that this share of the shape shows
    n = Math.max(1, Math.sqrt((w * h) / 1600)),
    l = [];
  for (let y = b[1] + n / 2; y < b[3]; y += n)
    for (let x = b[0] + n / 2; x < b[2]; x += n) if (inR([x, y], R)) l.push(score([x, y]));
  if (!l.length) return null;
  l.sort((x, y) => y - x);
  const bar_ = l[Math.min(l.length - 1, Math.floor(l.length * share))],
    // a patch comes apart piece by piece at its edge. The smallest pieces are spaced out inside it too, or they would run together into gray
    loose = 0.16,
    inside_ = Math.min(1, p / 0.017) ** 1.5;
  return (q, k = 0) => {
    const x = Math.round(q[0] * 2),
      y = Math.round(q[1] * 2);
    return NAT_.chance(x, y, 65 + k) < inside_ && score(q) + (NAT_.chance(x, y, 63 + k) - 0.5) * loose > bar_;
  };
}
// the pieces of a laid pattern near a box, each a rectangle: fn(x0, y0, x1, y1)
function eachPiece(laid, a, b, bb, fn) {
  const [x0, y0, x1, y1] = bb,
    w = Math.min(a, b),
    n = Math.max(2, Math.round(Math.max(a, b) / w)),
    m = (v, k) => ((v % k) + k) % k;
  if (((x1 - x0) * (y1 - y0)) / a / b > PIECE_MAX) return false;
  if (laid === 'herring' || laid === 'basket') {
    for (let j = Math.floor(y0 / w) - n; j * w < y1; j++)
      for (let i = Math.floor(x0 / w) - n; i * w < x1; i++) {
        const flat_ =
            laid === 'herring' ? m(i - j, 2 * n) === 0 : m(i, n) === 0 && m(i / n + Math.floor(j / n), 2) === 0,
          up =
            laid === 'herring'
              ? m(i - j, 2 * n) === 2 * n - 1
              : m(j, n) === 0 && m(Math.floor(i / n) + j / n, 2) === 1;
        if (flat_) fn(i * w, j * w, (i + n) * w, (j + 1) * w);
        if (up) fn(i * w, j * w, (i + 1) * w, (j + n) * w);
      }
    return true;
  }
  for (let k = Math.floor(y0 / a); k * a < y1; k++)
    for (let x = Math.floor(x0 / b) * b - (laid === 'pavers' && k & 1 ? b / 2 : 0); x < x1; x += b)
      fn(x, k * a, x + b, k * a + a);
  return true;
}
// lines broken off where the pattern does not show, no two at the same place
function breakUp(S, on, A) {
  const step = 0.03 * A,
    out = [];
  S.forEach((l, k) => {
    let run = null;
    for (let i = 0; i + 1 < l.length; i++) {
      const n = Math.max(1, Math.ceil(dist(l[i], l[i + 1]) / step)),
        d = V.sub(l[i + 1], l[i]);
      for (let j = 0; j < n; j++) {
        const p = V.add(l[i], d, j / n),
          q = V.add(l[i], d, (j + 1) / n);
        if (!on(V.add(l[i], d, (j + 0.5) / n), k % 7)) run = null;
        else if (run && j) run[run.length - 1] = q;
        else if (run) run.push(q);
        else out.push((run = [p, q]));
      }
    }
  });
  return out.filter(l => dist(l[0], l[l.length - 1]) > step * 1.5);
}
