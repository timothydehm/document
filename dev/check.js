// node dev/check.js [other.html] : checks that index.html is what src/ makes, then opens it in a browser
// and tries the things that must not break. With a second file, such as an older index.html, it also
// compares the drawing on every sheet of the sample pixel for pixel:
//   git show main:index.html > /tmp/before.html && node dev/check.js /tmp/before.html
// Needs: playwright with Chromium
const { chromium } = require('playwright'),
  fs = require('fs'),
  http = require('http'),
  path = require('path'),
  { build } = require('./build.js');
const here = path.join(__dirname, '..', 'index.html'),
  other = process.argv[2];
let bad = 0;
const ok = (what, pass, more = '') => {
  if (!pass) bad++;
  console.log((pass ? 'ok    ' : 'FAIL  ') + what + (pass ? '' : '  ' + more));
};
const serve = file =>
  new Promise(done => {
    const s = http.createServer((q, r) => {
      r.setHeader('content-type', 'text/html');
      r.end(fs.readFileSync(file));
    });
    s.listen(0, () => done([s, 'http://localhost:' + s.address().port]));
  });
async function open(ctx, url) {
  const p = await ctx.newPage();
  p.on('pageerror', e => ok('no errors on the page', false, e.message));
  await p.goto(url);
  await p.waitForFunction(() => PID);
  return p;
}
const sampleLot = p =>
  p.evaluate(async () => {
    await openUp(newId(), { ...sample(), tilt: 0, name: 'Lot' }, {}, {});
    $('#home').hidden = true;
    document.querySelectorAll('.ed').forEach(e => e.remove());
    document.activeElement.blur();
  });
const lot = async (browser, url, how) => {
  const p = await open(await browser.newContext(how), url);
  await sampleLot(p);
  return p;
};
const note = (p, type, v) =>
  p.evaluate(([type, v]) => commit(() => (D.items.find(o => o.type === type).note = v)), [type, v]);

async function sheetsOf(browser, file) {
  const [s, url] = await serve(file),
    p = await open(await browser.newContext({ viewport: { width: 1400, height: 900 } }), url),
    shots = [];
  await sampleLot(p);
  // the drawing alone: buttons and bars may change
  await p.addStyleTag({ content: '#stage > :not(#cv) { visibility: hidden !important }' });
  for (const i of await p.evaluate(() => sheets().map((_, i) => i))) {
    await p.evaluate(i => flip(sheets()[i]), i);
    await p.waitForTimeout(700);
    // always at the same place in the window, whatever is around it
    await p.evaluate(() => {
      const b = sBox(page());
      Z = Math.min(1000 / (b[2] - b[0]), 850 / (b[3] - b[1]));
      off = [200 - b[0] * Z, 40 - b[1] * Z];
      render();
      over();
    });
    await p.waitForTimeout(200);
    shots.push([await p.evaluate(() => page().title), await p.screenshot()]);
  }
  s.close();
  return shots;
}
// every file the app can make from the sample
async function exportsOf(browser, file) {
  const [s, url] = await serve(file),
    p = await open(await browser.newContext(), url);
  await sampleLot(p);
  const made = await p.evaluate(async () => {
    PID = D.id = 'lot';
    const r = { dxf: dxf(), files: JSON.stringify([...files()]) },
      n = D.items.length;
    // the time it was made and a random id are the only things that differ from one PDF to the next
    r.pdf = (await (await pdf(sheets())).text()).replace(/\/(CreationDate|ID)[^\n]*/g, '');
    await openZips(await zip());
    r.back = D.items.length === n;
    return r;
  });
  s.close();
  return made;
}
// undo, and shapes of one's own
async function undoing(browser, url) {
  const p = await lot(browser, url);
  const r = await p.evaluate(() => {
    const m = () => D.items.find(o => o.type === 'meadow'),
      r = {};
    undo = [];
    commit(() => (m().note = 'x'));
    commit(() => {});
    r.steps = undo.length;
    hist(undo, redo);
    r.undone = m().note;
    hist(redo, undo);
    r.redone = m().note;
    const was = JSON.stringify(D);
    try {
      commit(() => {
        D.items.length = 5;
        null.x;
      });
    } catch (e) {}
    r.whole = JSON.stringify(D) === was;
    return r;
  });
  ok('an edit that changes nothing leaves no undo step', r.steps === 1, r.steps);
  ok('undo and redo', !r.undone && r.redone === 'x', JSON.stringify(r));
  ok('an edit that fails halfway is put back', r.whole);
  const u = await p.evaluate(() => {
    const now = () => JSON.stringify([D.items, D.types]),
      was = now(),
      sq = x => [
        [x, 60],
        [x + 60, 60],
        [x + 60, 120],
        [x, 120]
      ],
      a = { id: D.next++, k: 'area', type: 'paving', pts: sq(60), in: 1 },
      b = { id: D.next++, k: 'area', type: 'paving', pts: sq(120), in: 1 };
    commit(() => {
      D.items.push(a, b);
      ty('paving').fill = 'none';
    });
    const all = resolve(phOf(sheets().find(s => s.title === 'Materials Plan').id)),
      between = r =>
        edges(r, all)
          .flat()
          .filter(q => Math.abs(q[0] - 120) < 0.1).length,
      line = between(all.find(r => r.o && r.o.id === a.id)) + between(all.find(r => r.o && r.o.id === b.id));
    sel = new Set([b.id]);
    makeUnique();
    const r = {
      line,
      own: byId(b.id).type !== 'paving',
      rest: byId(a.id).type === 'paving',
      gray: toneN(ty(byId(b.id).type)) !== toneN(ty('paving'))
    };
    hist(undo, redo);
    hist(undo, redo);
    r.back = now() === was;
    return r;
  });
  ok('two paved shapes that meet keep the line between them', u.line >= 2, JSON.stringify(u));
  ok('Make unique changes only what is selected', u.own && u.rest && u.gray && u.back, JSON.stringify(u));
  ok(
    'a hatch is line work with no gray behind it',
    await p.evaluate(() =>
      Object.values(FILLG)
        .flat()
        .every(fill => toneOf({ ...ty('paving'), fill, tone: '4' }) === '#ffffff')
    )
  );
}
// shadows, hatches and how lines meet
async function hatches(browser, url) {
  const p = await lot(browser, url);
  const w = await p.evaluate(() => {
    const was = JSON.stringify(D.items),
      sheet = page(),
      box = (x, h) => ({
        id: D.next++,
        k: 'area',
        type: 'building',
        in: 1,
        h,
        pts: [
          [x, 0],
          [x + 120, 0],
          [x + 120, 120],
          [x, 120]
        ]
      }),
      r = {};
    commit(() => {
      D.shade = 1;
      D.sun = { hour: 13, season: 'summer' };
      D.items.push(box(9000, 10));
    });
    const [S] = shadowPrims(D.items.slice(-1), 'test'),
      v = shadeV(),
      b = bbox(S.R.flat());
    // one o'clock by the summer clock is noon by the sun: due north, 0.3 of the height
    r.north = Math.abs(v[0]) < 0.03 && v[1] < -0.25 && v[1] > -0.35;
    r.reach = Math.abs(b[1] - v[1] * 120) < 1 && Math.abs(b[3]) < 1;
    const back = load(files());
    r.kept = back.shade === 1 && back.sun.hour === 13;
    flip(sheets().find(s => /Materials/.test(s.title)));
    commit(() => (ty('gravel').fill = 'fines'));
    const l = plan_(siteA(), AS).filter(p => p.k === 'hatch'),
      marks = z => (svg(l, q => q.map(n => n * z), z).match(/M/g) || []).length;
    r.zoom = marks(0.5) > 50 && marks(0.5) === marks(4);
    hist(undo, redo);
    hist(undo, redo);
    r.back = JSON.stringify(D.items) === was;
    flip(sheet);
    return r;
  });
  ok(
    'a shadow points away from the sun and is as long as the height makes it',
    w.north && w.reach,
    JSON.stringify(w)
  );
  ok('shadows are saved with the project', w.kept && w.back, JSON.stringify(w));
  ok('a pattern has the same marks at every zoom', w.zoom, JSON.stringify(w));
  const h = await p.evaluate(() => {
    const sq = (x, y, w, h) => [
        [x, y],
        [x + w, y],
        [x + w, y + h],
        [x, y + h]
      ],
      R = [
        [
          [0, 0],
          [150, 10],
          [170, 90],
          [90, 60],
          [20, 110]
        ],
        sq(40, 25, 20, 20).reverse()
      ],
      marks = k => {
        const o = [];
        NAT_.grain(o, R, k, 120);
        return o;
      },
      r = {},
      seen = Object.keys(STONES).map(k => {
        const l = marks(k).flatMap(q => q.S);
        r[k] = l.length > 50 && l.every(s => s.every(q => inR(q, R) && NAT_.dE(q, R, 9) > 0.2));
        return l.map(s => s.length).join();
      });
    r.unlike = new Set(seen).size === seen.length;
    // with room around it a natural hatch crosses its line a little, and never gets into what is solid
    const room = [sq(-60, -1, 290, 171)];
    ['river', 'gravel', 'pea', 'riprap', 'mulch', 'meadow', 'long', 'fern', 'cover'].forEach(k => {
      const o = [];
      NAT_.grain(o, R, k, 48, room);
      const q = o.flatMap(x => x.S || []).flat(),
        out = q.filter(p => !inR(p, R));
      r.pen =
        r.pen !== false &&
        o.every(x => x.k !== 'hatch' || (x.col === HPEN.col && x.w === (x.dot ? HPEN.dot : HPEN.w)));
      r[k + ' spills'] = out.length > 0 && out.length < q.length * 0.45 && q.every(p => p[1] > -1.5);
    });
    // solid stone and water are never outside their line, room or no room
    ['rock', 'water'].forEach(k => {
      const o = [];
      NAT_.grain(o, R, k, 48, room);
      const q = o.flatMap(x => x.S || []);
      r[k + ' stays'] =
        q.length > 5 && q.every(l => l.every(p => inR(p, R))) && o.every(x => x.w === (x.dot ? HPEN.dot : HPEN.w));
    });
    r.names = [
      ['Granite', 'rock'],
      ['Granite step', 'rock'],
      ['Stone steps', 'rock'],
      ['Crushed granite', 'gravel'],
      ['Granite gravel', 'gravel'],
      ['Bluestone patio', 'ashlar'],
      ['River stone', 'river'],
      ['Riprap', 'riprap'],
      ['Pond', 'ripple'],
      ['Concrete slab', 'joints'],
      ['Ivy groundcover', 'cover']
    ].every(([n, f]) => (r[n] = makeT(n, 'area').fill) === f);
    r.wall = makeT('Granite curb', 'line').fill === 'rock' && makeT('Concrete curb', 'line').fill === 'gray';
    // a step around the corner of a deck: every board as long as its side, none across
    const step = [
        [0, 100],
        [200, 100],
        [200, 0],
        [212, 0],
        [212, 112],
        [0, 112]
      ],
      b = boardsOf([step], step, [5.5], 0, 0, 5);
    r.boards =
      b.length === 3 && b.some(([p, q]) => dist(p, q) > 200) && b.some(([p, q]) => p[0] === q[0] && dist(p, q) > 100);
    return r;
  });
  ok(
    'a natural hatch crosses its line only where there is room, and boards turn a corner',
    Object.values(h).every(Boolean),
    JSON.stringify(h)
  );
  const e = await p.evaluate(() => {
    // stones cross the open side of a bed, and stop at the edging on the other
    const pts = [
        [5000, 0],
        [5200, 0],
        [5200, 100],
        [5000, 100]
      ],
      was = JSON.stringify(D),
      room = o => {
        const l = D.items.filter(x => x.type !== undefined && holds(x));
        return roomOf({ o, type: o.type, ps: [toC(pts)] }, [], 48, l);
      };
    D.sites = [{ id: -1, k: 'site', pts: pts.map(([x, y]) => [x + (x > 5100 ? 100 : -100), y + (y ? 100 : -100)]) }];
    let o;
    commit(() => (o = put({ k: 'area', type: 'gravel', pts })));
    memo = new Map();
    const open = inR([5203, 50], room(o));
    commit(() => put({ k: 'line', type: 'edging', pts: [pts[1], pts[2]] }));
    memo = new Map();
    const shut = room(byId(o.id)),
      r = { open, shut: !inR([5203, 50], shut), left: inR([4997, 50], shut), inside: inR([5197, 50], shut) };
    // an old project with solid stone drawn as loose stone opens with the right one, once
    const t = { ...clone(ty('paving')), id: 'gr', name: 'Granite', layers: '', made: 'Granite', fill: 'river' };
    D.types.push(t);
    D.nat = 1;
    tidyD();
    r.old = t.fill === 'rock' && ty('gravel').fill !== 'rock';
    t.fill = 'river';
    tidyD();
    r.once = t.fill === 'river' && load(files()).nat === D.nat;
    // put it all back
    D = JSON.parse(was);
    undo.length -= 2;
    changed();
    return r;
  });
  ok(
    'loose stone stops at an edging along it, and granite is solid',
    Object.values(e).every(x => x === true),
    JSON.stringify(e)
  );
  const g = await p.evaluate(() => {
    const was = JSON.stringify(D.items),
      n = D.items.length,
      ids = [];
    commit(() =>
      [0, 40].forEach(x =>
        ids.push(
          put({
            k: 'area',
            type: 'paving',
            pts: [
              [100 + x, 700],
              [130 + x, 700],
              [130 + x, 730]
            ]
          }).id
        )
      )
    );
    commit(() => ids.forEach(i => (byId(i).in = 0)));
    const cost = () => (bid().find(r => r.key === 'g:paving') || { q: 0 }).q,
      q = cost(),
      r = {};
    flip(sheets()[0]);
    startRelocate(ids.map(byId));
    r.sheet = page().when === 'after' && page().focus.includes('ground');
    click([400, 900]);
    const to = ids.map(i => moveOf(byId(i)));
    r.placed = to.every(o => o && o.in === 1) && dist(midOf(to), [400, 900]) < 0.1;
    r.stays = ids.every(i => byId(i).out === 1 && byId(i).pts[0][1] === 700);
    r.free = Math.abs(cost() - q) < 0.1;
    r.row = bid().some(x => x.key === 'mv:paving' && x.ids.length === 2);
    r.kept = to.every(o => load(files()).items.some(x => x.id === o.id && x.from === o.from));
    while (D.items.length > n) hist(undo, redo);
    r.back = JSON.stringify(D.items) === was;
    return r;
  });
  ok(
    'shapes found on site can be moved together, and are not bought again',
    Object.values(g).every(Boolean),
    JSON.stringify(g)
  );
  const bricks = await p.evaluate(() => {
    const at = A => {
      const o = {
          k: 'area',
          type: 'paving',
          pts: [
            [0, 0],
            [2 * A, 0],
            [2 * A, 2 * A],
            [0, 2 * A]
          ]
        },
        l = [];
      paint(l, [o.pts], { ...ty('paving'), fill: 'pavers', piece: '4x8' }, A, o.pts, o);
      return l.find(p => p.k === 'hatch').S;
    };
    const long = S => {
      // the length of one brick along its course: how far apart the short joints of a course are
      const v = S.filter(s => Math.abs(s[0][0] - s[1][0]) < 0.01 && Math.abs(Math.abs(s[0][1] - s[1][1]) - 4) < 0.01);
      const by = {};
      v.forEach(s => (by[Math.round(Math.min(s[0][1], s[1][1]))] ||= []).push(s[0][0]));
      const gaps = Object.values(by).flatMap(x =>
        x
          .sort((a, b) => a - b)
          .slice(1)
          .map((n, i) => n - x[i])
      );
      return gaps.filter(g => g > 0.1).sort((a, b) => a - b)[Math.floor(gaps.length / 4)];
    };
    return [120, 240, 480].map(A => long(at(A)));
  });
  ok(
    'a 4 by 8 brick is 4 by 8 at every scale',
    bricks.every(v => Math.abs(v - 8) < 0.05),
    JSON.stringify(bricks)
  );
}
// demolition, eye and lock, drawing once or repeating, and the materials there are
async function marking(browser, url) {
  const p = await lot(browser, url);
  const dm = await p.evaluate(() => {
    const r = {},
      was = JSON.stringify(D.items),
      n0 = undo.length,
      go = w => goPage(plans().find(q => q.when === w && (w !== 'after' || q.focus.includes('ground')))),
      box = [
        [100, 700],
        [220, 700],
        [220, 760],
        [100, 760]
      ];
    go('before');
    let id;
    commit(() => (id = put({ k: 'area', type: 'paving', pts: box }).id));
    r.found = byId(id).in === 0;
    go('remove');
    r.demo = onDemo();
    markGone([byId(id)]);
    r.gone = byId(id).out === 1 && bid().some(x => x.key === 'rm:paving' && x.ids.includes(id));
    r.only = bid().every(x => x.set !== 'demo' || x.ids.length > 0);
    markGone([byId(id)]);
    r.kept = !byId(id).out;
    go('after');
    sel = new Set([id]);
    shiftBy([48, 0], false);
    const m = moveOf(byId(id));
    r.moved = !!m && m.in === 1 && byId(id).out === 1 && sel.has(m.id) && byId(id).pts[0][0] === 100;
    shiftBy([-48, 0], false);
    r.back = !moveOf(byId(id)) && !byId(id).out && sel.has(id);
    del();
    r.del = !!byId(id) && byId(id).out === 1;
    while (undo.length > n0) hist(undo, redo);
    r.undone = JSON.stringify(D.items) === was;
    return r;
  });
  ok(
    'a click marks what comes out, and moving what is there moves it on site',
    Object.values(dm).every(Boolean),
    JSON.stringify(dm)
  );
  const ey = await p.evaluate(() => {
    const r = {},
      n0 = undo.length,
      marks = () => plan(D.scale, { set: cs }).length,
      cost = JSON.stringify(bid()),
      o = D.items.find(o => o.type === 'gravel' && o.in),
      all = marks();
    goPage(plans().find(q => q.when === 'after' && q.focus.includes('ground')));
    const at = asPaper(marks);
    setMark('eye', [eyeKey(o)], true, 'Gravel');
    r.hides = marks() < at;
    r.prints = asPaper(marks) === at;
    r.counts = JSON.stringify(bid()) === cost;
    r.saved = JSON.stringify(load(files()).eye) === JSON.stringify(D.eye);
    setMark('eye', [eyeKey(o)], false, 'Gravel');
    r.shows = marks() === at && !D.eye;
    sel = new Set([o.id]);
    setMark('lock', [eyeKey(o)], true, 'Gravel');
    sel = new Set([o.id]);
    r.locked = !picked().length && load(files()).lock.length === 1;
    del();
    r.safe = !!byId(o.id);
    while (undo.length > n0) hist(undo, redo);
    sel = new Set();
    return { ...r, all: all > 0 };
  });
  ok(
    'what the eye hides still prints and counts, and what is locked cannot be changed',
    Object.values(ey).every(Boolean),
    JSON.stringify(ey)
  );
  const ux = await p.evaluate(async () => {
    const r = {},
      top = q => (suggest(q)[0] || { t: '' }).t,
      n = D.types.length;
    goPage(sheets().find(s => s.when === 'after' && sideOf(s)));
    jump(ap);
    drawer('R', 1);
    setView('all');
    r['the whole table covers the drawing'] = covers();
    stE.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    r['Esc comes back to the page'] = tabE.hidden && !offPage();
    drawer('R', 1);
    setTool('draw');
    r['a tool brings the page back'] = tabE.hidden && !offPage();
    setTool('select');
    setView('sheet');
    newThing('Hello there');
    r['a new name can be drawn'] = D.types.length === n + 1;
    setTool('select');
    r['a name never drawn is dropped'] = D.types.length === n;
    r['words from other programs'] =
      /save/.test(top('save')) && /Zoom/.test(top('fit')) && top('text') === 'Note' && top('scale') === 'Settings';
    r['a plant and a number'] = /Hackberry, 25'/.test(top('hackberry 25'));
    const w = D.items.find(o => o.type === 'paving' && o.pts.length === 4);
    sel = new Set([w.id]);
    over();
    panel();
    const i = selE.querySelector('input');
    i.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));
    r['one click takes the whole value'] = i.selectionStart === 0 && i.selectionEnd === i.value.length;
    i.blur();
    sel.clear();
    over();
    panel();
    return r;
  });
  ok(
    'no word, field or view leaves you stuck',
    Object.values(ux).every(x => x === true),
    JSON.stringify(ux)
  );
  const lo = await p.evaluate(() => {
    const r = {},
      g = D.sites[0].pts.map(xy),
      [x, y] = [Math.max(...g.map(q => q[0])), Math.min(...g.map(q => q[1]))],
      n0 = undo.length,
      was = { ...LOOPS },
      two = (a, b) => (click(a), click(b)),
      box = () => {
        newThing('Test deck');
        opt.shape = 'box';
      };
    goPage(sheets().find(s => s.when === 'after' && s.focus.includes('ground')));
    LOOPS.shape = false;
    box();
    two([x - 60, y + 60], [x + 90, y + 200]);
    const o = D.items[D.items.length - 1],
      t = ty(o.type);
    r['once puts the tool away and keeps what it drew'] = T.k === 'select' && sel.has(o.id);
    r['a new deck has boards'] = t.fill === 'boards';
    LOOPS.shape = true;
    box();
    two([x + 200, y + 60], [x + 300, y + 200]);
    r['repeat keeps the tool'] = T.k === 'draw';
    r['the same name is the same material'] =
      opt.type === o.type && D.types.filter(q => q.name === t.name).length === 1;
    setTool('select');
    sel.clear();
    SCRN = true;
    const A = layOf(page()).scale,
      on = plan(A, { ...page(), set: ap }).filter(q => q.faint).length;
    SCRN = false;
    r['past the line it shows, faint'] = on > 0;
    r['and does not print'] = !plan(A, { ...page(), set: ap }).some(q => q.faint);
    r['and can be picked'] = (pick([x + 250, y + 130]) || {}).id === D.items[D.items.length - 1].id;
    const marks_ = () =>
        plan(A, { ...page(), set: ap }).reduce(
          (n, q) => n + (q.k === 'hatch' ? q.S.length : q.k === 'poly' ? 1 : 0),
          0
        ),
      m0 = marks_();
    t.finish = '|Oiled:stipple';
    o.fin = 'Oiled';
    memo = new Map();
    r['a finish does not change the texture'] = m0 > 0 && marks_() === m0;
    r['on a plan, a new material comes before a detail one'] = suggest('asphalt')[0].t === 'New: Asphalt';
    Object.assign(LOOPS, was);
    while (undo.length > n0) hist(undo, redo);
    D.types = D.types.filter(q => q !== t && q.name !== 'Test deck');
    opt.type = 'paving';
    opt.shape = 'path';
    memo = new Map();
    render();
    return r;
  });
  ok(
    'draw once or repeat, boards on a deck, and nothing lost past the property line',
    Object.values(lo).every(x => x === true),
    JSON.stringify(lo)
  );
  const st = await p.evaluate(() => {
    const r = {},
      n0 = D.types.length,
      T0 = D.types.map(t => t.id).join(),
      kind = n => {
        const t = makeT(n);
        return [t.kind, t.look, t.fill].join(' ');
      },
      want = {
        Cobblestone: 'area paving cobble',
        'Grass pavers': 'area paving grid',
        'Limestone paving': 'area paving ashlar',
        'River rock': 'area paving river',
        'Artificial turf': 'area paving grass',
        Woodland: 'area mulch fern',
        'Brick wall': 'line wall courses',
        'Timber wall': 'line wall timbers',
        'Gabion wall': 'line wall gabion',
        'Stone wall': 'line wall rock',
        'Brick house': 'area building gray',
        'Stone bench': 'point bench none',
        'Crushed limestone': 'area paving gravel',
        Fern: 'point perennial none'
      },
      bad = Object.entries(want).filter(([n, w]) => kind(n) !== w),
      L = spareOf(false).flatMap(([, l]) => l);
    r['a name is drawn as what it says'] = bad.length === 0 || bad.map(([n]) => n + ': ' + kind(n)).join();
    r['none of them has a price or a thickness'] =
      L.filter(q => !q.have).every(q => !q.t.unit_cost && !q.t.layers) ||
      L.filter(q => q.t.layers && !q.have)
        .map(q => q.name)
        .join();
    r['every area has a texture'] =
      L.filter(q => !q.have && q.t.kind === 'area' && q.t.fill === 'none')
        .map(q => q.name)
        .join() === '';
    r['nothing drawn is on the list'] = !L.some(q => D.items.some(o => o.type === q.t.id));
    r['looking adds nothing'] = D.types.map(t => t.id).join() === T0;
    r['part of a word finds it'] = suggest('cobb')[0].t === 'Draw cobblestone';
    r['a whole word stays yours'] = suggest('gabion')[0].t === 'New: Gabion';
    goPage(sheets().find(s => s.when === 'after' && s.focus.includes('ground')));
    render();
    drawer('R', 1);
    $('#tabl .sph').click();
    const b = [...document.querySelectorAll('#tabl .spi')].find(x => x.textContent === 'Cobblestone');
    r['the table lists it, with its texture'] = !!b && !!b.querySelector('path');
    b.click();
    r['a click starts drawing it'] = T.k === 'draw' && ty(opt.type).name === 'Cobblestone' && !SPO;
    setTool('select');
    unname();
    r['and leaves nothing if it is not drawn'] = D.types.length === n0;
    opt.type = 'paving';
    jump(ap);
    render();
    return r;
  });
  ok(
    'the table lists what is not drawn yet, and each has a texture',
    Object.values(st).every(x => x === true),
    JSON.stringify(st)
  );
}
// the side drawers and the magnifier
async function drawers(browser, url) {
  const p = await lot(browser, url);
  const dw = await p.evaluate(async () => {
    const r = {},
      press = (key, x = {}) =>
        document.body.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...x })),
      wait = ms => new Promise(f => setTimeout(f, ms));
    sel = new Set();
    lk = null;
    setTool('select');
    goPage(sheets().find(s => s.when === 'after' && sideOf(s)));
    drawer('R', 0);
    drawer('L', 0);
    jump(ap);
    const at = [Z, ...off];
    press('[');
    r['[ opens the sheets'] = !lpE.hidden;
    press(']');
    r['] opens the table'] = !tabE.hidden;
    r['the page keeps its size, and slides'] = Z === at[0] && off[0] !== at[1];
    r['a sheet has its own rows'] =
      TROWS.length > 3 &&
      TROWS.map(q => q.id)
        .sort()
        .join() ===
        rowsOut()
          .filter(q => q.t)
          .map(q => q.id)
          .sort()
          .join();
    press('[');
    press(']');
    r['closed, it is back where it was'] = Z === at[0] && Math.abs(off[0] - at[1]) < 1 && lpE.hidden && tabE.hidden;
    press('[');
    const n = ap;
    press('ArrowDown');
    r['down is the next sheet'] = ap === sheets()[sheets().findIndex(s => s.id === n) + 1].id;
    press('ArrowUp');
    r['up is the last one'] = ap === n;
    thumbsSoon(0);
    for (let i = 0; i < 60 && !sheets().every(s => (THUMB.get(s.id) || {}).h); i++) await wait(100);
    r['every sheet has its picture'] = sheets().every(s => (THUMB.get(s.id) || {}).h);
    Z *= 3;
    render();
    press('Z', { shiftKey: true });
    r['Shift+Z is the whole page'] = isFit();
    press(']');
    const q = TROWS.find(q => byId(q.ids[0]) && !held_(byId(q.ids[0]))),
      e = tabS.querySelectorAll('tr[data-k]')[TROWS.indexOf(q)];
    e.click();
    r['a click on a row selects it'] = q.ids.some(i => sel.has(i)) && e.classList.contains('at_');
    sel = new Set();
    setView('all');
    r['the whole project has more'] = TROWS.length > rowsOut().filter(q => q.t).length;
    r['the total is at its foot'] = tabF.textContent.includes(usd(projectCost()));
    setView('sheet');
    drawer('R', 0);
    drawer('L', 1);
    jump(ap);
    return r;
  });
  ok('the sheets and the table are drawers', Object.values(dw).every(Boolean), JSON.stringify(dw));
  const cols = await p.evaluate(() => {
    drawer('R', true);
    const at = r => [...r.children].map(c => Math.round(c.getBoundingClientRect().left)).join(),
      rows = [...document.querySelectorAll('#tabl tr.tr_')].filter(r => !r.querySelector('[colspan]')),
      r = { rows: rows.length > 5, same: new Set(rows.map(at)).size === 1 };
    drawer('R', false);
    return r;
  });
  ok('the columns of the table line up', cols.rows && cols.same, JSON.stringify(cols));
  const lz = await p.evaluate(() => {
    const w = D.items.find(o => o.type === 'gravel' && o.pts.length === 4),
      go = q => {
        const s = S(q);
        LENP = s;
        cur = snap(q);
        over();
        return !lenE.hidden;
      },
      c = xy(w.pts[0]),
      r = { 'not while selecting': !go(c) };
    setTool('draw');
    r['at a corner'] = go(c);
    r['in wireframe, larger'] = lenE.querySelectorAll('path').length > 2;
    r['not in the open'] = !go([c[0] + 4000, c[1] + 4000]);
    lensGo();
    r['off when asked'] = !go(c);
    lensGo();
    setTool('select');
    return r;
  });
  ok('the magnifier shows where lines meet', Object.values(lz).every(Boolean), JSON.stringify(lz));
}
// a picture on its own page
async function pictures(browser, url) {
  const p = await lot(browser, url);
  const pic = await p.evaluate(async () => {
    const r = {},
      n0 = undo.length,
      wait = ms => new Promise(f => setTimeout(f, ms)),
      near_ = (a, b, e = 0.6) => Math.abs(a - b) < e,
      was = D.items.length,
      file = await new Promise(f => {
        const c = document.createElement('canvas');
        c.width = 400;
        c.height = 300;
        c.getContext('2d').fillRect(50, 50, 80, 60);
        c.toBlob(b => f(new File([b], 'air.png', { type: 'image/png' })));
      }),
      from = sheets().find(s => s.when === 'after' && s.focus.includes('ground') && scope(s) === null);
    goPage(from);
    const drawn = () => JSON.stringify([D.items, D.sites]),
      d0 = drawn();
    await addRef(file, 'Aerial');
    r['with something drawn, a new picture asks to be matched'] = !!REFV && T.k === 'align' && ap === from.id;
    const f = D.field,
      a = [f.x + 100, f.y + 100],
      b = [f.x + 400, f.y + 100],
      A = xy(D.sites[0].pts[0]),
      w0 = f.w;
    click(a);
    click(A);
    await wait(60);
    r['one pair puts it in place'] = near_(D.field.x, A[0] - 100) && near_(D.field.y, A[1] - 100);
    click([A[0] + 300, A[1]]);
    click([A[0], A[1] + 600]);
    await wait(400);
    r['a second pair turns and sizes it'] =
      T.k === 'select' && near_(D.field.t, 90) && near_(D.field.h, w0 * 2, 3) && !!D.field.sc;
    r['north turns with it'] = near_(D.loc.north, 90);
    r['the drawing did not move'] = drawn() === d0;
    // nothing can be picked, moved or deleted there
    const s = S(mean(D.items.find(o => o.type === 'paving'))),
      ev = (t, x) =>
        cv.dispatchEvent(
          new PointerEvent(t, { clientX: s[0] + x, clientY: s[1] + 0, pointerId: 1, buttons: 1, bubbles: true })
        ),
      cap = cv.setPointerCapture;
    cv.setPointerCapture = () => {};
    ev('pointerdown', 0);
    ev('pointermove', 40);
    ev('pointerup', 40);
    cv.setPointerCapture = cap;
    runCmd('Select all');
    r['nothing can be changed on it'] = !picked().length && drawn() === d0;
    two('scale');
    click([D.field.x + 10, D.field.y + 10]);
    click([D.field.x + 210, D.field.y + 10]);
    ed.value = "50'";
    ed.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    await wait(200);
    r['two clicks and a length size it'] = near_(D.field.h, w0 * 2 * 3, 9) || D.field.h;
    setTool('draw');
    r['a drawing tool goes back to the sheet, with the picture under it'] = !REFV && ap === from.id && lit_();
    setTool('select');
    airGo();
    r['off'] = !lit_();
    airGo();
    r['and on again'] = lit_();
    airGo();
    while (undo.length > n0) hist(undo, redo);
    r['undo takes it all back'] = !D.field && D.items.length === was;

    // any plan shows through any other, on the screen only
    const rem = sheets().find(q => q.when === 'remove'),
      see = [...document.querySelectorAll('#pages .see')].find(e => e.ariaLabel.includes(rem.title));
    see.click();
    r['the demolition plan shows through'] = through(page(), 48).length > 5 && SEEN.size === 1;
    let got = 0;
    onSheet(page(), k => (got += k === 'through'));
    r['but does not print'] = got === 0;
    SEEN.clear();

    // with no material named it is a sketch line, and the rest steps back
    runCmd('Rectangle');
    r['no name is a sketch line'] = T.k === 'draw' && opt.type === 'sketch' && sketching();
    r['the rest steps back'] = !!document.querySelector('#stat g[opacity=".3"]');
    const c0 = xy(D.sites[0].pts[0]);
    opt.shape = 'box';
    LOOPS.shape = false;
    click(V.add(c0, [40, 40]));
    click(V.add(c0, [160, 100]));
    r['and comes forward again'] = !sketching() && one().type === 'sketch';
    r['a sketched box has a width and a length'] =
      [...selE.querySelectorAll('input')].map(e => e.ariaLabel).join() === 'Width,Length';
    changeTo('gravel');
    r['it can become a material'] = one().type === 'gravel' && one().k === 'area';

    // a guide turns about where it is held
    const g0 = (D.guides || []).length;
    commit(() => mkG(V.add(c0, [100, 100]), [1, 0]));
    const g = D.guides[g0];
    GS = g.id;
    GP = V.add(c0, [100, 100]);
    panel();
    r['a guide has two dots'] = gdGrips(gsOn()).length === 2;
    const i = selE.querySelector('input');
    i.value = '30';
    i.dispatchEvent(new Event('change'));
    r['and an angle'] = gdDeg(gsOn().u) === 30 && Math.abs(off_(gsOn(), GP)) < 0.01;
    GS = 0;
    while (undo.length > n0) hist(undo, redo);
    setTool('select');
    sel.clear();
    opt.type = 'paving';
    opt.shape = 'path';
    jump(ap);
    render();
    strip();
    panel();
    return r;
  });
  ok(
    'pictures are set up on their own page, sheets show through, sketches stand out, and guides turn',
    Object.values(pic).every(x => x === true),
    JSON.stringify(pic)
  );
}
// shapes that share edges, and trimming overlaps
async function edges(browser, url) {
  const p = await lot(browser, url);
  const se = await p.evaluate(() => {
    const r = {},
      was = JSON.stringify(D),
      on = ap,
      sq = (type, pts, x) => ({ id: D.next++, k: 'area', type, in: 1, pts, ...x }),
      wavy = [
        [6000, 200],
        [5990, 150],
        [6012, 60],
        [6000, 0]
      ],
      scene = x =>
        commit(() => {
          D.items = [
            sq('building', [
              [5800, -100],
              [6200, -100],
              [6200, 0],
              [5800, 0]
            ]),
            sq('paving', [
              [5850, 0],
              [6000, 0],
              [6000, 200],
              [5850, 200]
            ]),
            sq(
              'mulch',
              [
                [6000, 0],
                [6100, 0],
                [6100, 260],
                [5900, 260],
                [5900, 200],
                [6000, 200]
              ],
              x
            )
          ];
        }),
      push = (o, v, bring) => {
        const before = JSON.stringify(D);
        sel = new Set([o.id]);
        commit(() => {
          shiftItem(o, v);
          followDrag({ k: 'move', before, done: v, moved: 1, bring });
        });
      },
      has = (o, p) => o.pts.some(q => dist(q, p) < 0.1);
    jump(sheets().find(s => s.title === 'Materials Plan').id);
    scene();
    let [house, patio, bed] = D.items;
    push(patio, [20, 40]);
    r.alone = has(bed, [6000, 200]) && !has(bed, [6020, 240]);
    hist(undo, redo);
    [house, patio, bed] = D.items;
    push(patio, [20, 40], true);
    r.follow = has(bed, [6020, 240]) && overlap(bed.pts, patio.pts) < 1 && house.pts[2].join() === '6200,0';
    hist(undo, redo);
    r.back = has(D.items[2], [6000, 200]) && has(D.items[1], [5850, 0]);
    scene({ in: 0 });
    [house, patio, bed] = D.items;
    push(patio, [20, 40], true);
    r.existing = has(bed, [6000, 200]) && !has(bed, [6020, 240]);
    scene();
    [house, patio, bed] = D.items;
    opt.type = 'mulch';
    opt.shape = 'path';
    setTool('draw');
    dr = [
      [5850, 60],
      [5780, 60],
      [5780, 260],
      [5880, 260]
    ];
    const tb = traceNow([5880, 200]);
    r.trace = !!tb && tb.pts.some(q => dist(q, [5850, 200]) < 0.1) && overlap(tb.pts, patio.pts) < 1;
    dr = [];
    commit(() => {
      patio.pts = [[5850, 0], ...wavy.slice().reverse(), [5850, 200]];
      bed.pts = [...wavy, [6100, 0], [6100, 260], [5900, 260], [5900, 200]];
    });
    setTool('straight');
    click([5850, 0]);
    click([6000, 200]);
    r.across = patio.pts.length === 6;
    setTool('straight');
    dr = [];
    click([6000, 0]);
    click([6000, 200]);
    [house, patio, bed] = D.items;
    r.straight =
      patio.pts.length === 4 && !has(bed, [5990, 150]) && has(bed, [6000, 0]) && overlap(bed.pts, patio.pts) < 1;
    // drawn roughly over each other: a click says what stays, a second one switches, a third is back
    commit(() => {
      patio.pts = [
        [5850, 0],
        [6020, 0],
        [6020, 200],
        [5850, 200]
      ];
      bed.pts = [
        [5990, 0],
        [6100, 0],
        [6100, 260],
        [5990, 260]
      ];
    });
    startCuts();
    r.found = overlapsNow().length === 1;
    const area = () =>
      D.items
        .slice(1)
        .map(o => Math.round(Math.abs(areaR(o.pts))))
        .join();
    cutClick([6005, 100]);
    const first = area();
    cutClick([6005, 100]);
    const second = area();
    cutClick([6005, 100]);
    r.trim = first === '34000,22600' && second === '28000,28600' && area() === first && !overlapsNow().length;
    // a gap goes to the shape that is selected
    commit(() => {
      D.items[1].pts = [
        [5850, 0],
        [5950, 0],
        [5950, 200],
        [5850, 200]
      ];
      D.items[2].pts = [
        [6000, 0],
        [6100, 0],
        [6100, 200],
        [6000, 200]
      ];
    });
    const q = grownInto(D.items[2], [
      [5950, 0],
      [6000, 0],
      [6000, 200],
      [5950, 200]
    ]);
    r.grow = !!q && Math.round(Math.abs(areaR(q))) === 30000;
    setTool('select');
    commit(() => {
      const w = JSON.parse(was);
      D.items = w.items;
    });
    jump(on);
    return r;
  });
  ok(
    'on a plan, neighbors come along when asked, outlines trace edges, edges go straight, and overlaps are trimmed',
    Object.values(se).every(x => x === true),
    JSON.stringify(se)
  );
}
// saying what things are, by typing and from the keyboard
async function naming(browser, url) {
  const p = await lot(browser, url);
  const nm = await p.evaluate(() => {
    const was = JSON.stringify(D),
      wall = D.items.find(o => o.type === 'wall'),
      n = D.types.length;
    nameO([wall], 'Paving');
    const joined = wall.type === 'paving' && wall.k === 'area' && D.types.length === n;
    hist(undo, redo);
    nameO([D.items.find(o => o.type === 'bench')], 'Teak seat');
    const own = D.types.filter(t => t.name === 'Teak seat').length === 1;
    hist(undo, redo);
    return { joined, own, back: JSON.stringify(D.items) === JSON.stringify(JSON.parse(was).items) };
  });
  ok(
    'a name that is known is joined, and one that is new gets its own row',
    nm.joined && nm.own && nm.back,
    JSON.stringify(nm)
  );
  const says = await p.evaluate(() => {
    const r = {},
      n0 = undo.length,
      box = (x, y, w, h) =>
        [
          [x, y],
          [x + w, y],
          [x + w, y + h],
          [x, y + h]
        ].map(q => q.map(v => v * 12)),
      on = o => (sel = new Set([o.id])),
      add = o => {
        let q;
        commit(() => (q = put({ in: 1, ...o })));
        on(q);
        return () => byId(q.id);
      },
      run = v => suggest(v)[0].go(),
      slash = v => {
        SAYING = true;
        run(v);
        SAYING = false;
      };
    goPage(sheets().find(s => /Materials/.test(s.title)));
    setTool('select');
    const a = add({ k: 'line', type: 'sketch', closed: true, pts: box(5, 5, 6, 6) });
    run('brick path');
    r['a sketched box becomes a brick path'] = a().k === 'area' && ty(a().type).name === 'Brick path';
    slash('$12, honed');
    r['a price and a finish'] = ty(a().type).unit_cost === 12 && finsOf(ty(a().type)).some(f => f.n === 'Honed');
    r['words draw when it has a name'] = /^(Draw|New)/.test(suggest('fence')[0].t);
    const b = add({
      k: 'line',
      type: 'sketch',
      pts: [
        [60, 60],
        [160, 60]
      ]
    });
    run("gravel path 4'");
    r['a line becomes a path as wide as it says'] =
      b().k === 'area' && Math.abs(amount(b())[0] - (100 / 12) * 4) < 0.1;
    const c = add({ k: 'point', type: 'TR', x: 100, y: 100 }),
      d = add({ k: 'point', type: 'TR', x: 200, y: 100 });
    on(c());
    run('japanese maple');
    r['one tree gets its name and its Latin'] =
      ty(c().type).botanical === 'Acer palmatum' && ty(d().type).name !== ty(c().type).name;
    add({ k: 'area', type: 'paving', pts: box(-300, 0, 5, 5) });
    add({ k: 'line', type: 'sketch', closed: true, pts: box(1, 1, 2, 2) });
    const rows = tabRows().filter(q => !/^(f:|gr:|dig)/.test(q.key));
    r['everything drawn is in the table once'] = D.items
      .filter(o => o.type !== undefined && !o.only && !isG(o) && !['grade', 'detail'].includes(ty(o.type).plan))
      .every(o => rows.filter(q => q.ids.includes(o.id)).length === (o.out ? 2 : 1));
    r['a sheet has a row for what is moved'] = here()
      .filter(o => o.from && page().focus.includes(ty(o.type).plan))
      .every(o => rowFor(o));
    const L = D.items.filter(isET);
    if (L.length) {
      const h = L.map(tall);
      commit(() => (L[0].h = 61));
      r['one existing tree is as tall as it says'] =
        tall(L[0]) === 61 && L.slice(1).every((o, i) => tall(o) === h[i + 1]);
    }
    sel.clear();
    while (undo.length > n0) hist(undo, redo);
    panel();
    return r;
  });
  ok(
    'typing says what a thing is, and the table has everything once',
    Object.values(says).every(x => x === true),
    JSON.stringify(says)
  );
  // five new shrubs and five others, found and filled in without the mouse
  await p.evaluate(() => {
    goPage(sheets().find(s => /Planting/.test(s.title)));
    setTool('select');
    window.UNDO0 = undo.length;
    commit(() => {
      const a = makeT('shrub'),
        b = { ...a, id: 'othershrub', name: 'Other shrub' };
      D.types.push(a, b);
      for (let i = 0; i < 10; i++)
        put({ in: 1, k: 'point', type: i < 5 ? a.id : b.id, x: 1000 + (i % 5) * 90, y: i < 5 ? 1300 : 1400 });
      window.NEW5 = D.items.slice(-10).map(o => o.id);
    });
    choose([byId(NEW5[0])], '');
    document.activeElement.blur();
  });
  const press = async (...k) => {
      for (const x of k) await p.keyboard.press(x);
    },
    row = async t => {
      for (let i = 0; i < 20 && (await p.evaluate(() => sug[si].t)) !== t; i++) await press('ArrowDown');
    };
  await press('/', '/');
  const like = await p.evaluate(() => [sug[si].h, likeLit().length]);
  await press('Enter', 'Enter');
  await p.keyboard.type('inkberry');
  await press('Enter');
  await row('Price');
  await p.keyboard.type('45');
  await press('Enter');
  const filled = await p.evaluate(() => [
    ...NEW5.map(id => ty(byId(id).type)).map(t => t.name + t.unit_cost),
    sug[si].t + sug[si].h
  ]);
  await press('Escape');
  // one of them alone, and the rest are left as they were
  await p.evaluate(() => choose([byId(NEW5[0])], ''));
  await press('/');
  await row('Price');
  await press('ArrowRight');
  await p.keyboard.type('60');
  await press('Enter', 'Escape');
  const alone = await p.evaluate(() => {
    const v = NEW5.slice(0, 5).map(id => ty(byId(id).type).unit_cost);
    sel.clear();
    while (undo.length > UNDO0) hist(undo, redo);
    panel();
    return v;
  });
  ok(
    'the arrows and Enter fill in facts, and // selects what is similar',
    like.join() === '5,5' &&
      filled.join() === [...Array(5).fill('Inkberry45'), ...Array(5).fill('Other shrub0'), 'Price$45'].join() &&
      alone.join() === '60,45,45,45,45',
    JSON.stringify([like, filled, alone])
  );
}
// plants, their sizes and tags
async function planting(browser, url) {
  const p = await lot(browser, url);
  const plants = await p.evaluate(() => {
    const r = {},
      n0 = undo.length,
      at = (type, x, more) => put({ in: 1, k: 'point', type, x, y: 1500, ...more }),
      col = (o, k, v) => {
        const c = COLS().find(c => c.k === k);
        if (v !== undefined) commit(() => setFact([o], c, v, true));
        return c.get(rowOf([byId(o.id)]));
      };
    let a, b, c, d;
    commit(() => {
      const t = makeT('Flowering dogwood', 'tree');
      D.types.push(t);
      a = at(t.id, 1000);
      b = at(t.id, 1100, { w: 12 });
    });
    const t = () => ty(byId(a.id).type);
    r['a dogwood is a small tree'] = t().width_ft === 25 && t().height_ft === 25;
    r['its tag is from its botanical name'] = tg(t().id) === 'COFL';
    r['the table says when they differ'] =
      COLS()
        .find(c => c.k === 'width')
        .get(rowOf([a, b].map(o => byId(o.id)))) === 'Mixed';
    col(a, 'width', "18'");
    r['a width for all of them is how wide they all are'] =
      wide(byId(a.id)) === 18 && wide(byId(b.id)) === 18 && byId(b.id).w === undefined;
    commit(() => [a, b].forEach(o => (byId(o.id).w = 15)));
    r['all given one size makes it the size of the kind'] = t().width_ft === 15 && byId(a.id).w === undefined;
    commit(() => {
      const x = { ...clone(t()), id: 'dogapart', name: 'Shrubby thing', botanical: '', width_ft: 40 };
      D.types.push(x);
      c = at(x.id, 1200);
      d = at(x.id, 1300, { w: 9 });
    });
    matchTo([byId(c.id), byId(d.id)], byId(a.id));
    r['match makes them the same'] = [c, d].every(o => byId(o.id).type === t().id && wide(byId(o.id)) === 15);
    commit(() => {
      const x = { ...clone(t()), id: 'dogtwo', name: 'Dogwood two', botanical: "Cornus florida 'Cherokee Princess'" };
      D.types.push(x);
      at(x.id, 1400);
    });
    r['no two share a tag'] = tg('dogtwo') === 'COFLCP';
    shadeAll();
    const on = shadowPrims([byId(a.id)], 'x').length;
    shadeAll();
    r['shadows are on or off for everything'] = on === 1 && !shadowPrims([byId(a.id)], 'x').length;
    sel.clear();
    while (undo.length > n0) hist(undo, redo);
    panel();
    return r;
  });
  ok(
    'plants are the size they say, tagged by botanical name, and can be matched',
    Object.values(plants).every(x => x === true),
    JSON.stringify(plants)
  );
}
// views of a plan, messages and selecting with a box
async function views(browser, url) {
  const p = await lot(browser, url);
  const looks = await p.evaluate(() => {
    const r = {},
      n0 = undo.length,
      home = page(),
      s = plans().find(p => p.when === 'after' && mates(p).length);
    goto(s);
    const l = () => layOf(page()),
      was = l().scale,
      paper = () => [...Sw([page().x, page().y]), Z * D.scale].map(n => n.toFixed(2)).join(),
      p0 = paper();
    startAdjust();
    adjStep(1);
    adjDone();
    r['the scale changes and the paper holds still'] = l().scale < was && !l().auto && paper() === p0;
    adjusting(() => adjBy(50, 50));
    adjDone();
    const b = layBox(l()),
      c = V.rot(l().c, rad(l().turn));
    r['the plan can not be pushed off the sheet'] =
      c[0] >= b[0] - 1 && c[0] <= b[2] + 1 && c[1] >= b[1] - 1 && c[1] <= b[3] + 1;
    fitSheet();
    r['fit to sheet puts it back'] = l().auto && l().scale === was && paper() === p0;
    setTool('select');
    const o = D.items.find(o => o.in && o.k === 'area' && !isPlant(o) && !o.only),
      q = bbox(flat(o.pts, true)),
      n = sheets().length;
    toPg = 'new';
    enlargeOwn([q[0] - 30, q[1] - 30, q[2] + 30, q[3] + 30]);
    const f = one();
    r['an enlarged plan gets a sheet'] = sheets().length === n + 1 && f.on === ap && layOf(s).scale > f.scale;
    r['it names what it shows'] = dLabels(f).some(x => x.id === o.id);
    const box = () =>
        geo(byId(f.id))
          .box.map(n => Math.round(n * 10))
          .join(),
      b0 = box(),
      z = f.scale;
    startAdjust();
    adjStep(-1);
    adjDone();
    r['its scale changes inside the same frame'] = byId(f.id).scale > z && box() === b0;
    setTool('select');
    sel = new Set([f.id]);
    const on = byId(f.id).on;
    commit(() => (byId(f.id).src = [q[0] - 900, q[1] - 900, q[2] + 900, q[3] + 900]));
    moveDrawing(byId(f.id), s.id);
    r['a sheet with no room says no'] = byId(f.id).on === on;
    while (undo.length > n0) hist(undo, redo);
    goto(home);
    sel.clear();
    panel();
    return r;
  });
  ok(
    'a view can be adjusted, fitted and enlarged',
    Object.values(looks).every(Boolean),
    Object.keys(looks)
      .filter(k => !looks[k])
      .join(', ')
  );
  ok(
    'a message shows with nothing selected',
    await p.evaluate(() => {
      sel.clear();
      over();
      panel();
      say('Shadows on.');
      const h = $('#hint'),
        r = h.getBoundingClientRect();
      h.style.pointerEvents = 'auto';
      const top = document.elementFromPoint(r.right - 6, r.top + r.height / 2) === h;
      h.style.pointerEvents = '';
      say('');
      return top;
    })
  );
  const boxes = await p.evaluate(() => {
    const n0 = undo.length,
      r = {};
    let a, b;
    commit(() => {
      const put = m => (D.items.push((m = { id: D.next++, k: 'line', type: 'wall', in: 1, ...m })), m);
      a = put({
        pts: [
          [2000, 2000],
          [2100, 2000]
        ]
      });
      b = put({
        pts: [
          [2050, 1900],
          [2050, 2400]
        ]
      });
    });
    const see = turn => {
      layOf(page()).turn = turn;
      memo = new Map();
      arrange();
      const [p, q] = [
          [1990, 1890],
          [2110, 2110]
        ].map(S),
        [x0, y0, x1, y1] = bbox([p, q]),
        hit = box => boxHits(box).map(o => o.id);
      return [
        hit([
          [x0, y0],
          [x1, y1]
        ]),
        hit([
          [x1, y1],
          [x0, y0]
        ])
      ];
    };
    const t = layOf(page()).turn;
    [0, 90].forEach(k => {
      const [right, left] = see(k);
      r['right takes what is inside, turned ' + k] = right.includes(a.id) && !right.includes(b.id);
      r['left takes what it touches, turned ' + k] = left.includes(a.id) && left.includes(b.id);
    });
    layOf(page()).turn = t;
    while (undo.length > n0) hist(undo, redo);
    return r;
  });
  ok(
    'a box dragged right takes what is inside, and left what it touches',
    Object.values(boxes).every(Boolean),
    Object.keys(boxes)
      .filter(k => !boxes[k])
      .join(', ')
  );
}
// the last edit before the page closes
async function closing(browser, url) {
  const p = await lot(browser, url);
  await p.evaluate(() => stow());
  await note(p, 'meadow', 'last');
  await p.reload();
  await p.waitForFunction(() => PID);
  ok(
    'an edit made just before closing is kept',
    (await p.evaluate(() => D.items.find(o => o.type === 'meadow')?.note)) === 'last'
  );
}
// drawing square to an angled site without turning the view, the quiet bar, and what each sheet says about itself
async function axis(browser, url) {
  const p = await lot(browser, url, { viewport: { width: 1400, height: 860 } });
  const r = await p.evaluate(() => {
    goPage(plans().find(q => q.when === 'after'));
    const out = {},
      side = D.sites.find(s => s.name === 'Side Lot'),
      e = longest(side.pts),
      run = V.sub(e.b, e.a),
      turned = o => {
        const s = segs(o.pts, true)[0];
        return Math.abs(fold(degOf(V.sub(s.b, s.a)) - degOf(run))) < 0.01;
      },
      box = () => {
        shape('area', 'box', 'lawn');
        dr = [[1000, 700]];
        cur = [1100, 800];
        typed('10x20');
        return D.items[D.items.length - 1];
      };
    out.quiet = axE.classList.contains('on') === false && !axNow();
    const flat_ = box();
    out.level = !turned(flat_);
    flipAxis();
    out.on = axNow()?.n === 'Side Lot' && axE.classList.contains('on');
    const b = box();
    out.box =
      turned(b) &&
      isRect(b) &&
      segs(b.pts, true)
        .map(s => Math.round(slen(s)))
        .sort((x, y) => x - y)
        .join() === '120,120,240,240';
    out.bench = Math.abs(fold(axRot().rot - degOf(run))) < 0.01;
    out.dim =
      axFor([1000, 700], V.add([1000, 700], AX.I([100, 0])), V.add([1000, 700], AX.I([50, 40]))) === axRot().rot;
    flipAxis();
    out.off = !axNow() && !axRot().rot;
    askAxis();
    axisClick([-900, -900]);
    axisClick([-700, -800]);
    out.set = D.axes.length === 1 && axNow()?.r.toFixed(1) === '26.6';
    out.kept = JSON.stringify(D.axes);
    hist(undo, redo);
    out.undone = !(D.axes || []).length && !axNow();
    hist(redo, undo);
    // where the side lot is already level it is the page, and the main lot is at an angle
    goPage(sheets().find(s => s.title === 'Side Lot Layout'));
    out.other = axList()[0].n === 'Main Lot';
    useAxis('');
    return out;
  });
  Object.keys(r).forEach(k => k !== 'kept' && ok('axis: ' + k, r[k], r[k]));
  const tools = await p.evaluate(() => {
    const out = [],
      type = v => {
        bar.value = v;
        bar.oninput();
        return sug[0]?.t;
      };
    esc_();
    esc_();
    toolDrawer(true);
    const gone = TOOLS.flatMap(g => g[1]).filter(([n]) => !comOf(n));
    if (gone.length) out.push('no command: ' + gone.map(g => g[0]));
    [
      ['parallel', 'Offset'],
      ['round corner', 'Fillet'],
      ['flip', 'Mirror'],
      ['oo', 'Offset'],
      ['fence', 'Draw fence']
    ].forEach(([v, n]) => type(v) === n || out.push(v + ' finds ' + type(v)));
    type('');
    TOOLR.find(t => t.t === 'Circle').e.click();
    if (toolsOn() || opt.shape !== 'circle') out.push('a click does not start it');
    // one line, whatever is in hand, with what to do next beside its name
    const h = $('#hint');
    for (const [k, v] of Object.entries(HINT)) {
      if (!v) continue;
      drawT(D.types.find(t => t.name === 'Paving'));
      say(v);
      if (h.scrollWidth > h.clientWidth + 1 || h.getBoundingClientRect().top > 2) out.push('no room: ' + k);
    }
    if ($('#opts').children.length !== 1 || !handE.querySelector('.seg')) out.push('settings are in the bar');
    esc_();
    esc_();
    return out.join(', ');
  });
  ok('the tools drawer has them all, finds them by other names, and the bar keeps to one line', !tools, tools);
  const back = await p.evaluate(async () => {
    const s = sheets()[1];
    goPage(sheets()[0]);
    const row = i => document.querySelectorAll('#pages .sf')[i];
    const t = [...row(1).querySelectorAll('select')].find(
      x => /Paper|sheet/i.test(x.ariaLabel || '') || [...x.options].some(o => o.text === 'Tabloid')
    );
    t.value = '111x17';
    t.onchange();
    return [page() === s, String(paperOf(s)), document.querySelectorAll('#idle_ button').length].join('|');
  });
  ok('a sheet’s paper is changed from its row, and the bar has one line', back === 'true|11,17|1', back);
}
// what an add-on may do, and what it may not
async function addons(browser, url) {
  let calls = 0;
  const s = http.createServer((q, r) => {
    calls++;
    r.setHeader('Access-Control-Allow-Origin', '*');
    r.end('1');
  });
  await new Promise(done => s.listen(0, done));
  const p = await open(await browser.newContext(), url),
    away = 'http://127.0.0.1:' + s.address().port + '/',
    one = body => `addon({ name: 'Try', commands: [{ name: 'Try it', draw(ask) { ${body} } }] })`,
    ask = body =>
      p.evaluate(async src => {
        try {
          const a = await addAddon(src);
          if (a.err) return a.err;
          return JSON.stringify(await askAddon(a.key, 'draw', 0, askFrom('6 2\'6"', 10)));
        } catch (e) {
          return e.message;
        }
      }, one(body));
  await p.waitForFunction(() => ADDS_.length);
  await sampleLot(p);
  const guide = fs.readFileSync(path.join(__dirname, '../add-ons/GUIDE.md'), 'utf8'),
    parking = fs.readFileSync(path.join(__dirname, '../add-ons/parking.js'), 'utf8').trim(),
    hatches = await p.evaluate(() =>
      Object.keys(FILLS)
        .filter(k => k !== 'none')
        .map(k => FILLS[k])
        .join(' · ')
    );
  ok(
    'the add-on guide has the hatches and the example there are now',
    guide.includes(hatches) && guide.includes(parking)
  );
  const row = await p.evaluate(async () => {
    goPage(plans().find(q => q.when === 'after'));
    const n = D.items.length;
    matching('parking 5')[0].go();
    const tool = T.k;
    await addonClick([600, 200]);
    await addonClick([1200, 200]);
    const l = D.items.slice(n),
      t = ty(l[0].type);
    hist(undo, redo);
    return [tool, l.length, t.name, l[1].x - l[0].x, D.items.length - n, D.types.some(x => x.name === t.name)].join();
  });
  ok('parking 5 draws five stalls, and one undo takes them back', row === 'addon,5,Parking stall,108,0,false', row);
  ok(
    'a material from an add-on is drawn by its name',
    await p.evaluate(() => {
      matching('parking stall')[0].go();
      const good = T.k === 'draw' && ty(opt.type).name === 'Parking stall' && !!D.blocks[opt.type];
      setTool('select');
      return good;
    })
  );
  ok('an add-on is told what was typed', (await ask('return ask')).includes('"numbers":[6],"lengths":[2.5]'));
  await p.evaluate(u => fetch(u), away);
  const before = calls;
  await ask(`const u = '${away}'; fetch(u).catch(() => 0); import(u).catch(() => 0);
    try { importScripts(u) } catch (e) {} try { new WebSocket(u.replace('http', 'ws')) } catch (e) {}
    try { const x = new XMLHttpRequest(); x.open('GET', u, false); x.send() } catch (e) {} return 1`);
  await p.waitForTimeout(400);
  ok('an add-on can’t reach the internet', before === 1 && calls === 1, before + ' then ' + calls);
  ok(
    'an add-on can’t see the page',
    (await ask('return [typeof document, typeof localStorage, typeof D]')) === '["undefined","undefined","undefined"]'
  );
  ok('one that never ends is stopped', (await ask('for (;;);')) === 'It took too long and was stopped.');
  const wrong = await p.evaluate(async () => {
    const n = JSON.stringify(D.items),
      say_ = [];
    for (const l of [
      5,
      [],
      [{ what: 'Bench' }],
      [{ what: 'Bench', at: [null, 1] }],
      [{ what: 'Gravel', at: [0, 0] }]
    ])
      try {
        putShapes(readShapes(l), facing([0, 0], [9, 0]), { name: 'Try' });
      } catch (e) {
        say_.push(e.message);
      }
    return [say_.length, n === JSON.stringify(D.items)].join();
  });
  ok('a wrong answer leaves the drawing as it was', wrong === '5,true', wrong);
  s.close();
}
async function tabs(browser, url) {
  const ctx = await browser.newContext(),
    a = await open(ctx, url);
  await sampleLot(a);
  await note(a, 'meadow', 'start');
  await a.evaluate(() => stow());
  const b = await open(ctx, url),
    at = (p, t) => p.evaluate(t => D.items.find(o => o.type === t).note, t);
  await note(a, 'meadow', 'A');
  await a.waitForTimeout(1500);
  ok('the other tab picks up a change', (await at(b, 'meadow')) === 'A');
  await Promise.all([note(a, 'meadow', 'mine'), note(b, 'gravel', 'yours')]);
  await a.waitForTimeout(3000);
  const c = await open(ctx, url),
    all = await c.evaluate(async () => {
      const out = [];
      for (const k of IX.keys()) out.push(JSON.stringify((await db_('pr:' + k))?.D.items || ''));
      return [out.some(x => x.includes('"mine"')), out.some(x => x.includes('"yours"')), out.length];
    });
  ok('two tabs that both change it lose nothing', all[0] && all[1], JSON.stringify(all));
}
(async () => {
  const browser = await chromium.launch(),
    [s, url] = await serve(here);
  ok('index.html is what src/ makes', fs.readFileSync(here, 'utf8') === build(), 'Run: npm run build');
  // each has a page of its own, so they run side by side, a few at a time
  const groups = [
    undoing,
    hatches,
    marking,
    drawers,
    pictures,
    edges,
    naming,
    planting,
    views,
    closing,
    axis,
    addons,
    tabs
  ];
  await Promise.all(
    [1, 2, 3].map(async () => {
      for (let g; (g = groups.shift());) await g(browser, url);
    })
  );
  const made = await exportsOf(browser, here);
  ok('PDF', made.pdf.startsWith('%PDF') && made.pdf.length > 1e5, made.pdf.length);
  ok('DXF', made.dxf.includes('ENTITIES') && made.dxf.trim().endsWith('EOF'));
  ok('a project comes back out of its zip', made.back);
  if (other) {
    const [now, was] = await Promise.all([here, path.resolve(other)].map(f => sheetsOf(browser, f)));
    ok('same number of sheets', now.length === was.length, now.length + ' and ' + was.length);
    const old = await exportsOf(browser, path.resolve(other));
    ['pdf', 'dxf', 'files'].forEach(k => ok('same ' + k, made[k] === old[k]));
    now.forEach(([t, x], i) => ok('same picture: ' + t, !!was[i] && x.equals(was[i][1])));
  }
  s.close();
  await browser.close();
  console.log(bad ? bad + ' failed.' : 'All good.');
  process.exit(bad ? 1 : 0);
})().catch(e => {
  console.error(e.message);
  process.exit(1);
});
