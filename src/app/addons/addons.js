// The add-ons there are, which are on, and the materials and commands they bring
let ADDS_ = [], // { key, src, from: 'tool' | 'mine' | 'folder', on, def, err }
  ADDSAVE = { mine: [], on: {} };
const word_ = (v, n) =>
    String(v ?? '')
      .replace(/[\u0000-\u001f<>]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, n),
  // a size an add-on gives, in feet
  feet_ = v => {
    const n = typeof v === 'string' ? parseLen(v) / 12 : +v;
    return isFinite(n) ? n : NaN;
  },
  pair_ = p => {
    if (!Array.isArray(p) || p.length < 2) throw Error('A point has to be [x, y].');
    const q = [p[0], p[1]];
    if (!q.every(n => typeof n === 'number' && isFinite(n) && Math.abs(n) < 1e5))
      throw Error('A point has a number that can’t be drawn.');
    return q;
  },
  round_ = (c, r) =>
    Array.from({ length: 48 }, (_, i) => [
      c[0] + r * Math.cos((i * Math.PI) / 24),
      c[1] + r * Math.sin((i * Math.PI) / 24)
    ]),
  // a line, a rectangle or a circle, as points
  shapeLines = (s, k = 'points') => {
    if (s.rect) {
      const [x, y, w, h] = s.rect.map(Number);
      return { pts: [[x, y], [x + w, y], [x + w, y + h], [x, y + h]].map(pair_), closed: true }; // prettier-ignore
    }
    if (s.circle) {
      const [x, y, r] = s.circle.map(Number);
      if (!(r > 0)) throw Error('A circle needs a radius.');
      return { pts: round_(pair_([x, y]), r).map(pair_), closed: true, round: r };
    }
    if (!Array.isArray(s[k]) || s[k].length < 2) throw Error('A shape has no points.');
    return { pts: s[k].slice(0, 2000).map(pair_), closed: !!s.closed };
  };
// what an add-on says about itself, with only what the tool understands left in
function readDef(d) {
  if (!d || typeof d !== 'object') throw Error('The file never calls addon({ ... }).');
  const name = word_(d.name, 40);
  if (!name) throw Error('It has no name.');
  const materials = (d.materials || []).slice(0, 200).map(m => {
      const n = word_(m.name, 60),
        is = { surface: 'area', line: 'line', object: 'point', plant: 'tree' }[m.is],
        f = m.hatch && Object.keys(FILLS).find(k => k === m.hatch || sameF(FILLS[k], String(m.hatch)));
      if (!n) throw Error('A material has no name.');
      if (!is) throw Error(n + ': "is" has to be surface, line, object or plant.');
      if (m.hatch && !f) throw Error(n + ': there is no hatch called ' + word_(m.hatch, 40) + '.');
      const q = { name: n, is, fill: f || '', made: word_(m.made_of, 80), note: word_(m.note, 200) };
      [
        ['width', 'width_ft'],
        ['height', 'height_ft'],
        ['price', 'unit_cost']
      ].forEach(([k, to]) => {
        if (m[k] === undefined) return;
        const v = k === 'price' ? +m[k] : feet_(m[k]);
        if (!(v >= 0 && v < 1e6)) throw Error(n + ': its ' + k + ' is not a number.');
        q[to] = v;
      });
      if (is === 'point') {
        if (!(m.drawing || []).length) throw Error(n + ': an object needs a drawing.');
        q.art = m.drawing.slice(0, 200).map(s => shapeLines(s, 'line'));
      }
      return q;
    }),
    commands = (d.commands || []).slice(0, 50).map((c, i) => {
      const n = word_(c.name, 40);
      if (!n) throw Error('A command has no name.');
      if (CM.some(x => !x.add && sameF(x.n, n))) throw Error('The tool already has a command called ' + n + '.');
      return { name: n, hint: word_(c.hint, 60), uses: c.uses === 'selected' ? 'selected' : '', i };
    });
  if (!materials.length && !commands.length) throw Error('It adds nothing.');
  return { name, by: word_(d.by, 60), about: word_(d.about, 200), materials, commands };
}
const addsM = l => ADDS_.some(a => a.on && a.def && a.def.materials.some(m => m.name.toLowerCase().startsWith(l)));
// a material an add-on brings, ready to draw with
const addedM = n => {
    for (const a of ADDS_) if (a.on && a.def) for (const m of a.def.materials) if (sameF(m.name, n)) return m;
    return null;
  },
  addedT = m => {
    const { is, art, name, note, ...x } = m;
    let t;
    if (is === 'point') {
      const b = bbox(art.flatMap(s => s.pts));
      t = {
        ...clone(defOf('bench')),
        ...PLAIN_,
        id: tidFor(name),
        name,
        look: 'block',
        kind: 'point',
        weight: 'light',
        mulch_ring_ft: 0,
        clear_in: 0,
        layers: '',
        finish: '',
        tag: '',
        project: 'yes',
        regular: 'yes',
        width_ft: r2(b[2] - b[0]),
        spacing_ft: r2(b[2] - b[0])
      };
      delete x.width_ft;
    } else t = makeT(name, is, true);
    if (x.made && is !== 'tree') builtOf(t, x.made);
    delete x.made;
    if (!x.fill) delete x.fill;
    return Object.assign(t, x, note ? { notes: note } : {});
  },
  // an object is drawn from its own small picture
  addedArt = (t, n) => {
    const m = addedM(n);
    if (!m || !m.art) return;
    D.blocks = D.blocks || {};
    D.blocks[t.id] = {
      top: m.art.map(s => ({
        k: 'line',
        type: 'sketch',
        pts: s.pts.map(p => p.map(v => r2(v * 12))),
        ...(s.closed ? { closed: true } : {})
      }))
    };
  };
// the lists the rest of the tool reads: what can be drawn, and what can be typed
function wireAddons() {
  for (const L of [STOCK, CM]) for (let i = L.length - 1; i >= 0; i--) if (L[i].add) L.splice(i, 1);
  ADDS_.forEach(a => {
    if (!a.on || !a.def) return;
    a.def.materials.forEach(m => {
      if (!STOCK.some(s => s.n && sameF(s.n, m.name))) STOCK.push({ n: m.name, add: a.key });
    });
    a.def.commands.forEach(c => {
      if (!CM.some(x => sameF(x.n, c.name)))
        CM.push({ n: c.name, a: '', h: c.hint, add: a.key, run: s => runAddon(a, c, s) });
    });
  });
  SPARE.clear();
  TSIG = '';
  if (!tabE.hidden) drawTable();
}
async function openAddon(a) {
  a.err = '';
  a.def = null;
  try {
    await startAddon(a.key, a.src);
    a.def = readDef(await askAddon(a.key, 'what'));
  } catch (e) {
    a.err = e.message;
    endAddon(a.key).catch(() => {});
  }
}
const saveAddons = () => {
    ADDSAVE.mine = ADDS_.filter(a => a.from === 'mine').map(a => a.src);
    ADDSAVE.on = Object.fromEntries(ADDS_.map(a => [a.key, a.on]));
    return db_('addons', ADDSAVE).catch(() => say('This browser couldn’t keep the add-on.'));
  },
  // its name in the file is what it is known by, so a new version takes the place of the old one
  keyOf = src =>
    slug((/\bname\s*:\s*(['"`])(.{1,60}?)\1/.exec(src) || ['', '', 'add-on'])[2]).toLowerCase() || 'add-on',
  bareCode = s => {
    const m = /```[a-z]*\s*\n([\s\S]*?)```/i.exec(s);
    return (m ? m[1] : s).trim();
  };
// one in the folder wins over one kept in the browser, and that one over one that comes with the tool
let gathering = Promise.resolve();
const gatherAddons = () => (gathering = gathering.then(gatherNow, gatherNow));
// says whether anything is different
async function gatherNow() {
  const L = new Map();
  Object.values(ADDON_FILES.with).forEach(src => L.set(keyOf(src), { src, from: 'tool' }));
  ADDSAVE.mine.forEach(src => L.set(keyOf(src), { src, from: 'mine' }));
  (await folderAddons()).forEach(src => L.set(keyOf(src), { src, from: 'folder' }));
  const next = [];
  for (const [key, x] of L) {
    const was = ADDS_.find(a => a.key === key && a.src === x.src && a.from === x.from),
      // whatever turns up in the folder waits to be turned on
      a = was || { key, ...x, on: Object.hasOwn(ADDSAVE.on, key) ? !!ADDSAVE.on[key] : x.from !== 'folder' };
    if (!was && a.on) await openAddon(a);
    next.push(a);
  }
  ADDS_.filter(a => !next.some(n => n.key === a.key)).forEach(a => endAddon(a.key).catch(() => {}));
  const same = next.length === ADDS_.length && next.every((a, i) => a === ADDS_[i]);
  ADDS_ = next;
  if (!same) wireAddons();
  return !same;
}
async function folderAddons() {
  if (!ROOT) return [];
  const out = [];
  try {
    const d = await ROOT.getDirectoryHandle('add-ons');
    for await (const [n, h] of d.entries())
      if (h.kind === 'file' && /\.js$/i.test(n) && out.length < 100) out.push(await (await h.getFile()).text());
  } catch (e) {}
  return out;
}
async function addAddon(text) {
  const src = bareCode(text);
  if (!src || src.length > 4e5) return say('That is not an add-on.');
  const a = { key: keyOf(src), src, from: 'mine', on: true };
  await openAddon(a);
  if (!a.def) return a;
  ADDS_ = [...ADDS_.filter(x => x.key !== a.key), a];
  wireAddons();
  await saveAddons();
  return a;
}
async function turnAddon(a, on) {
  a.on = on;
  if (on) await openAddon(a);
  else await endAddon(a.key);
  wireAddons();
  await saveAddons();
}
async function dropAddon(a) {
  ADDS_ = ADDS_.filter(x => x !== a);
  delete ADDSAVE.on[a.key];
  await endAddon(a.key).catch(() => {});
  await saveAddons();
  // the one it had taken the place of comes back
  await gatherAddons();
}
async function startAddons() {
  try {
    ADDSAVE = { ...ADDSAVE, ...((await db_('addons')) || {}) };
  } catch (e) {}
  await gatherAddons();
}
// a file changed in the folder is read again when you come back to the window
addEventListener('focus', () => {
  if (ROOT)
    gatherAddons()
      .then(now => now && $('#adds') && addonCard())
      .catch(() => {});
});
