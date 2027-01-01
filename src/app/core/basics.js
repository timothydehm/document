// Small helpers: the page, numbers, lengths typed the way people type them, and paper sizes
const $ = s => document.querySelector(s),
  cv = $('#cv'),
  F = 12,
  clone = x => JSON.parse(JSON.stringify(x));
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const SCALES = [
  ['1/4" = 1\'', 48],
  ['1/8" = 1\'', 96],
  ['1" = 10\'', 120],
  ['1/16" = 1\'', 192],
  ['1" = 20\'', 240],
  ['1" = 30\'', 360],
  ['1" = 40\'', 480],
  ['1" = 50\'', 600]
];
const scaleName = v => (SCALES.find(s => s[1] === v) || ['custom'])[0];
const PAPER = {
  '8.5x11': [8.5, 11],
  '11x8.5': [11, 8.5],
  '11x17': [11, 17],
  '17x11': [17, 11],
  '24x36': [24, 36],
  '36x24': [36, 24]
};
const PEN = { fine: [0.004, 0.5], light: [0.007, 0.95], medium: [0.012, 1.6], heavy: [0.02, 2.7], cut: [0.031, 4.2] };
const TXT = { Note: 3 / 32, Label: 1 / 8, Title: 1 / 4 };
function num(s) {
  return s
    .trim()
    .split(/[\s-]+/)
    .filter(Boolean)
    .reduce((t, p) => {
      const f = p.split('/');
      return t + (f.length > 1 ? f[0] / f[1] : +p);
    }, 0);
}
function parseLen(s) {
  s = String(s).trim().replace(/[’′]/g, "'").replace(/[”″]/g, '"');
  if (!s) return NaN;
  const neg = s[0] === '-';
  if (neg) s = s.slice(1);
  let v;
  if (s.includes("'")) {
    const [a, b = ''] = s.split("'");
    v = num(a) * 12 + num(b.replace('"', ''));
  } else v = s.endsWith('"') ? num(s.slice(0, -1)) : num(s) * 12;
  return neg ? -v : v;
}
// a plain number here means inches
const inches = v => parseLen(/['"’”]/.test(v) ? v : v + '"');
function fmt(v) {
  const t = Math.round(Math.abs(v) * 2) / 2,
    f = Math.floor(t / 12),
    i = t - f * 12;
  return (v < 0 ? '-' : '') + f + "'-" + (i % 1 ? Math.floor(i) + ' 1/2' : i) + '"';
}
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
function inside(q, p) {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const a = p[i],
      b = p[j];
    if (a[1] > q[1] !== b[1] > q[1] && q[0] < ((b[0] - a[0]) * (q[1] - a[1])) / (b[1] - a[1]) + a[0]) c = !c;
  }
  return c;
}
const bbox = p => {
  let b = [1 / 0, 1 / 0, -1 / 0, -1 / 0];
  p.forEach(a => (b = [Math.min(b[0], a[0]), Math.min(b[1], a[1]), Math.max(b[2], a[0]), Math.max(b[3], a[1])]));
  return b;
};
const inBox = (p, b, t = 0) => p[0] >= b[0] - t && p[0] <= b[2] + t && p[1] >= b[1] - t && p[1] <= b[3] + t;
const corners = b => [
  [b[0], b[1]],
  [b[2], b[1]],
  [b[2], b[3]],
  [b[0], b[3]]
];
const csv = rows =>
  rows.map(r => r.map(c => (/[",\n]/.test(c) ? '"' + String(c).replace(/"/g, '""') + '"' : c)).join(',')).join('\n') +
  '\n';
function uncsv(t) {
  const R = [];
  let r = [],
    c = '',
    q = false;
  t = t.replace(/^\ufeff/, '').replace(/\r\n?/g, '\n');
  for (let i = 0; i < t.length; i++) {
    const x = t[i];
    if (q) {
      if (x === '"') {
        if (t[i + 1] === '"') {
          c += '"';
          i++;
        } else q = false;
      } else c += x;
    } else if (x === '"') q = true;
    else if (x === ',') {
      r.push(c);
      c = '';
    } else if (x === '\n') {
      r.push(c);
      R.push(r);
      r = [];
      c = '';
    } else c += x;
  }
  if (c || r.length) {
    r.push(c);
    R.push(r);
  }
  const h = (R.shift() || []).map(x => x.trim().toLowerCase());
  return R.filter(r => r.some(Boolean)).map(r => Object.fromEntries(h.map((k, i) => [k, (r[i] || '').trim()])));
}
const slug = s =>
  s
    .trim()
    .replace(/[^\p{L}\p{N}._-]+/gu, '-')
    .replace(/^-+|-+$/g, '') || 'untitled';
const script = u =>
  new Promise((ok, no) => {
    const s = document.createElement('script');
    s.src = u;
    s.onload = ok;
    s.onerror = () => no(Error('Library did not load'));
    document.head.append(s);
  });
// small choices kept in this browser, such as which drawers are open. It may refuse, and then they last until the page closes
const recall = k => {
    try {
      return localStorage.getItem(k) || '';
    } catch (e) {
      return '';
    }
  },
  recallAll = k => {
    try {
      return JSON.parse(recall(k) || 'null');
    } catch (e) {
      return null;
    }
  },
  remember = (k, v) => {
    try {
      v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v);
    } catch (e) {}
  };
