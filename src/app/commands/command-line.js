// Typing a command: matching it, listing it, running it
// what other programs call things, and where each one is here. Without these a word like "save" would name a material
const OTHERS = [
  ['save, export, pdf, dxf, zip, download, backup', 'Print, save or export', () => openPrint(true)],
  ['fit, home, zoom in, zoom out, zoom fit, zoom extents, fit page, back, reset view', 'Zoom to the sheet'],
  ['new sheet, new page, add page', 'Add sheet'],
  ['text', 'Note'],
  ['tag, callout', 'Label'],
  [
    'table, legend, schedule, price, cost, total, budget, quantities, color, finish, pattern, hatch, material',
    'Open the table',
    () => drawer('R', 1)
  ],
  ['plugin, plugins, plug-in, addons, extension, extensions', 'Add-ons'],
  ['layer, layers, visibility', 'Hide'],
  ['north', 'Rotate view'],
  ['ucs, axes, angle, custom axis, set axis, square to', 'Axis'],
  ['scale, settings, units, paper size, sheet size', 'Settings', () => openSet()],
  ['help, keys, shortcuts, menu, commands', 'Tools'],
  ['demolish, demo', 'Remove'],
  ['ungroup, explode', 'Break apart'],
  ['duplicate', 'Copy'],
  ['make a block', 'Block'],
  ['erase', 'Delete']
].map(([w, t, go]) => ({ w: w.split(', '), t, go: go || (() => runCmd(t)) }));
/* with something selected, words can be about it. What has no name yet is named by them. For the rest, drawing comes first unless it can only be a fact, and "/" makes every word about it */
function suggest(q) {
  const l = tellOf();
  if (SAYING && l.length) return factSug(l, q);
  const L = lookUp(q);
  if (!l.length || q.trim().length < 3) return L;
  const to = /^(change |turn |make )?(it |this )?(in)?to\b/i.test(q.trim()),
    d = describe(l, q),
    first = d.filter(x => to || (x.fact ? x.sure : blank_(l[0]))),
    // a command by its whole name is that command
    cmd = to ? [] : L.filter(x => x.s >= 99 && x.s < 120);
  return [
    ...cmd,
    ...first,
    ...L.filter(x => !cmd.includes(x)).slice(0, first.length ? 3 : 2),
    ...d.filter(x => !first.includes(x)),
    ...L.slice(2)
  ]
    .filter((x, i, a) => a.findIndex(y => y.t === x.t && y.h === x.h) === i)
    .slice(0, 8);
}
/* "holly 5'" says both at once */
function lookUp(q) {
  const m = /^(.*\p{L}\S*)\s+(\d[\d.]*\s*(?:'|\u2019|ft\b|feet\b)[\d\s."\u201d-]*|\d{1,3})$/iu.exec(q.trim()),
    // "holly 5" is feet too, but only for a plant: "bench 2" may be a name
    bare = m && /^\d+$/.test(m[2]),
    L = matching(q);
  if (!m) return L;
  const w = m[1].toLowerCase().split(' ')[0];
  if (CM.some(c => c.n.toLowerCase().split(' ')[0] === w || c.a === w)) return L;
  const n = parseLen(m[2] + (bare ? "'" : ''));
  if (!(n > 0)) return L;
  const P_ = matching(m[1])
    .filter(s =>
      s.t.startsWith('New: ')
        ? (bare ? /^(tree|shrub|perennial|evergreen)$/ : /^(tree|shrub|perennial|evergreen|object)$/).test(s.h)
        : s.t.startsWith('Draw ') &&
          D.types.some(
            t =>
              t.kind === 'point' &&
              (!bare || PLANTS.includes(t.look)) &&
              'draw ' + t.name.toLowerCase() === s.t.toLowerCase()
          )
    )
    .map(s => ({
      ...s,
      t: s.t + ', ' + fmt(n) + ' across',
      s: 120,
      go: () => {
        s.go();
        setSz(n);
      }
    }));
  return P_.length ? [...P_, ...L.filter(s => !s.t.startsWith('New: '))].slice(0, 8) : L;
}
function matching(q) {
  q = q.trim();
  const l = q.toLowerCase(),
    out = [];
  if (!q) return offered();
  CM.forEach(c => {
    const n = c.n.toLowerCase();
    let s = 0,
      a = '';
    if (c.a && (l === c.a || l.startsWith(c.a + ' '))) {
      s = 100;
      a = q.slice(c.a.length);
    } else if (l.includes(' ') && n.startsWith(l)) {
      // well into a longer name: "trim over" is Trim overlaps, not Trim
      s = 99.5;
    } else if (l === n || l.startsWith(n + ' ')) {
      a = q.slice(n.length);
      // "parking stall" is the thing to draw, "parking 12" is the command
      s = c.add && a.trim() && addsM(l) ? 47 : 99;
    } else if (n.startsWith(l)) s = 80;
    else if (n.split(' ').includes(l)) s = 59.8;
    else if (n.split(' ').some(w => w.startsWith(l))) s = 50;
    if (s) out.push({ s, t: c.n + (a.trim() ? ' ' + a.trim() : ''), h: c.h, go: () => c.run(a) });
  });
  OTHERS.forEach(o => {
    if (o.w.includes(l) && !out.some(x => x.s >= 99)) out.push({ s: 99, t: o.t, h: '', go: o.go });
  });
  const found = here().filter(o => o.type !== undefined && matches(o, q));
  (l => {
    const a = l.filter(fitsT);
    return (a.length ? a : l).sort((x, y) => inProj(y) - inProj(x));
  })(
    D.types.filter(t =>
      hits(
        tw(t).flatMap(w => [w, sing(w)]),
        q
      )
    )
  )
    .slice(0, 5)
    .forEach(t =>
      out.push({
        // what only a detail can hold never comes before what this sheet can
        s: !fitsT(t)
          ? 45
          : t.name.toLowerCase() === l
            ? 97
            : t.name.toLowerCase().startsWith(l)
              ? 90
              : l === t.id.toLowerCase()
                ? 95
                : 60,
        t: 'Draw ' + t.name.toLowerCase(),
        h: usedT().has(t.id) ? '' : t.plan === 'detail' ? t.group : '',
        go: () => drawT(t)
      })
    );
  if (
    !onDetail() &&
    l.length > 2 &&
    /\p{L}{2}/u.test(l) &&
    !factish(l) &&
    !D.types.some(t => t.plan !== 'detail' && sameF(t.name, q)) &&
    !CM.some(c => c.n.toLowerCase() === l)
  ) {
    const g = makeT(q);
    out.push({
      s: out.some(o => o.s >= 90) ? 48 : out.some(o => o.s >= 58) ? 57 : 88,
      t: 'New: ' + g.name,
      h: {
        area: 'area',
        line: 'line',
        point: PLANTS.includes(g.look) ? (g.look === 'evergreen' ? 'tree' : g.look) : 'object'
      }[g.kind],
      go: () => newThing(q)
    });
  }
  // the rest of what it knows. Part way through a word it finishes it; a whole word may be a name of your own, so that comes first
  if (!onDetail() && !ds && l.length > 2)
    STOCK.filter(s => s.n && !sameF(s.n, q) && !D.types.some(t => sameF(t.name, s.n)))
      .filter(s => hits(s.n.toLowerCase().split(' '), l) || s.n.toLowerCase().startsWith(l))
      .slice(0, 5)
      .forEach(s =>
        out.push({
          s: s.n.toLowerCase().startsWith(l) && /[a-z]/i.test(s.n[l.length]) ? 89 : 56,
          t: 'Draw ' + s.n.toLowerCase(),
          h: '',
          go: () => newThing(s.n)
        })
      );
  if (found.length)
    out.push(
      {
        s: 59.5,
        t: 'Select ' + found.length + ' “' + q + '”',
        h: 'here now',
        go: () => choose(found, found.length + ' selected.')
      },
      { s: 59, t: 'Hide “' + q + '”', h: 'on every sheet, and in print', go: () => commit(() => D.hide.push(q)) }
    );
  sheets().forEach(s => {
    const n = sheetNo(s);
    if (n.toLowerCase() === l || s.title.toLowerCase().startsWith(l))
      out.push({ s: 85, t: 'Go to ' + s.title, h: n, go: () => goPage(s) });
  });
  IX.forEach(x => {
    const n = x.name.toLowerCase();
    if (x.pid !== PID && l.length > 1 && (n.startsWith(l) || n.split(' ').some(w => w.startsWith(l))))
      out.push({ s: n.startsWith(l) ? 84 : 49, t: 'Open ' + x.name, h: 'project', go: () => openP(x.pid) });
  });
  return out.sort((a, b) => b.s - a.s).slice(0, 8);
}

let sug = [],
  si = 0;
function listSug(on = true) {
  const b = $('#sug'),
    q = $('#bar').value;
  const num_ = isNum(q) && !SAYING;
  bar.placeholder = SAYING
    ? 'What it is, or its height'
    : toolsOn()
      ? 'Type what you want to do'
      : 'Type what to draw or do';
  if (toolsOn() && on && !SAYING) {
    sug = num_ ? [] : findTool(q);
    // a material or a plant of that name is for drawing, not a tool
    const named = q.trim() && !num_ && (!sug.length || matching(q).some(s => s.s >= 90 && s.t.startsWith('Draw ')));
    if (!named) {
      b.hidden = true;
      si = q.trim() ? 0 : -1;
      return lightTools(si);
    }
  }
  findE.classList.toggle('say_', SAYING);
  sug = on && !num_ ? suggest(q) : [];
  const head = on ? factHead() : '';
  si = SAYING && SAY.view !== 'edit' && !q ? Math.max(0, Math.min(SAY.at, sug.length - 1)) : 0;
  // the choice it has now is the one picked out
  if (SAYING && SAY.view === 'edit' && q === SAY.raw)
    si = Math.max(
      0,
      sug.findIndex(s => s.h === 'now')
    );
  SAY.moved = false;
  SAY.blank = !q;
  const c_ = SAYING && SAY.view === 'edit' && toSay(tellOf()).find(c => c.k === SAY.key);
  findE.style.setProperty('--fact', c_ ? JSON.stringify(factName(c_)) : '');
  findE.classList.toggle('fact_', !!c_);
  b.hidden = !sug.length && !head && !(on && q.trim() && !num_);
  b.replaceChildren(
    ...(head || !sug.length ? [E('p', { className: 'mute', textContent: head || 'No match.' })] : []),
    ...sug.map((s, i) => {
      const e = E(
        'button',
        { className: i === si ? 'on' : '', type: 'button' },
        E('span', { textContent: s.t }),
        E('span', { className: 'mute', textContent: s.h })
      );
      e.onpointerdown = v => v.preventDefault();
      e.onclick = () => runSug(s);
      if (s.like) e.onpointerenter = () => pointSug(i);
      return e;
    })
  );
  pointSug(si);
}
// the row the arrows are on
function pointSug(i) {
  si = i;
  if (sug[i]?.e) return lightTools(i);
  const l = [...$('#sug').querySelectorAll('button')];
  l.forEach((c, j) => (c.className = j === i ? 'on' : ''));
  if (l[i]) l[i].scrollIntoView({ block: 'nearest' });
  if (!SAYING) return;
  if (SAY.view !== 'edit') SAY.at = i;
  if (SAY.view === 'like') over();
}
function runSug(s) {
  const b = $('#bar');
  // a fact is filled in and the list comes back, ready for the next one
  if (SAYING) {
    s.go();
    if (!s.stay) backToFacts();
    return;
  }
  if (!s.t || !/^Go to/.test(s.t)) last = s;
  b.value = '';
  b.blur();
  listSug(false);
  toolDrawer(false);
  s.go();
}
function typed(v) {
  if (T.k === 'two') return typedTwo(v);
  if (T.k === 'guide') return typedG(v);
  if (edOn() || T.k === 'addpt') return typedEdge(v);
  if (canSize() && !dr.length && !/[,x@<]/i.test(v) && ty(opt.type).kind === 'point' && parseLen(v) > 0)
    return setSz(parseLen(v));
  return typedMain(v);
}
function typedMain(v) {
  if (NUMT.includes(T.k)) {
    if (T.k === 'rotate') {
      const a = parseFloat(v);
      if (!isFinite(a)) return say('Type an angle, like 45.');
      return spinAll(-a, dr[0] && xy(dr[0]));
    }
    if (T.k === 'array') {
      const m = v.split(/[\s,x]+/i),
        n = parseInt(m[0]),
        d = m[1] ? parseLen(m[1]) : 0;
      if (!(n > 1)) return say("Type count and spacing, like 5 8'.");
      T.n = Math.min(200, n);
      if (d > 0) T.d = d;
      return say(T.n + ' at ' + fmt(T.d) + ' apart. Pick direction.');
    }
    const L = Math.abs(parseLen(v));
    if (!(L > 0)) return say('Invalid length.');
    T.d = L;
    if (T.k === 'offset') return doOffset(cur);
    return say('Radius ' + fmt(L) + '. ' + HINT.fillet);
  }
  const tk_ = v.split(/\s+/);
  if (tk_.length > 1 && tk_.every(x => /[,<@x]/i.test(x) || /^r-?\d/i.test(x))) return tk_.forEach(typed);
  let a = dr[dr.length - 1];
  if (/x/i.test(v) && T.k === 'draw') {
    const d = v.split(/x/i).map(parseLen);
    if (d.length !== 2 || !d.every(isFinite)) return say('Type a size, like 10x20.');
    if (!['area', 'line'].includes(kindNow()) || rowNow() || dr.length > 1) return say('Pick first corner.');
    const o = a ? xy(a) : xy(cur),
      k = opt.shape;
    opt.shape = 'box';
    dr = [o];
    click(V.add(o, AX.I(d)));
    opt.shape = k;
    return opts();
  }
  if (['move', 'copy'].includes(T.k) && !dr.length && v.includes(',')) {
    const d = v.split(',').map(parseLen);
    if (d.every(isFinite)) return shiftBy(AX.I(d), T.k === 'copy');
  }
  if (T.k === 'draw' && /^r-?\s*[\d.]/i.test(v)) {
    T.r = parseLen(v.replace(/^r/i, ''));
    over();
    return say('Arc radius ' + fmt(Math.abs(T.r)) + ' radius. ' + (T.r > 0 ? 'Type r-' : 'Type r') + ' to reverse.');
  }
  if (!a) {
    a = xy(cur);
    if (!v.includes(',')) return;
  }
  let p;
  if (v.includes(',')) {
    const d = v.split(',').map(parseLen);
    p = V.add(xy(a), AX.I(d));
  } else {
    const [l, g] = v.split(/[@<]/),
      L = parseLen(l);
    if (g !== undefined) {
      const t = (-parseFloat(g) * Math.PI) / 180;
      p = V.add(xy(a), AX.I([L * Math.cos(t), L * Math.sin(t)]));
    } else {
      const d = dist(a, cur);
      p = T.dir ? V.add(xy(a), AX.I(T.dir), L) : d > 0.01 ? V.add(xy(a), V.sub(cur, a), L / d) : [a[0] + L, a[1]];
    }
  }
  if (!p.every(isFinite)) return say('Invalid length.');
  T.ex = 1;
  click(p);
  T.ex = 0;
}
// where a thing is written on this sheet, in screen units, so the side can point at it instead of repeating it
function rowBox(s, id) {
  if (!s || !sideOf(s) || s.kind !== 'plan') return null;
  const G = colGeo(s),
    l = G.rows.filter(
      r =>
        r.hit &&
        ((r.hit.k === 'type' && r.hit.id === id) || r.hit.tid === id || String(r.hit.id).startsWith('f:' + id + '|'))
    );
  if (!l.length) return null;
  const A = D.scale,
    x = colX(s, l[0].c),
    q = l.filter(r => r.c === l[0].c);
  return [
    s.x + (x - 0.07) * A,
    s.y + (Math.min(...q.map(r => r.y)) - 0.01) * A,
    s.x + (x + G.W) * A,
    s.y + (Math.max(...q.map(r => r.y + r.h)) - 0.05) * A
  ];
}
bar.onfocus = () => {
  findE.classList.remove('typing');
  listSug();
};
bar.onblur = () =>
  setTimeout(() => {
    if (document.activeElement !== bar && !buf) {
      if (SAYING) closeFacts();
      listSug(false);
      findE.classList.remove('top');
      seatBar();
      seatHint();
    }
  }, 120);
bar.oninput = () => {
  const v = bar.value.toLowerCase();
  if (!SAYING && v[0] === '/' && tellOf().length) {
    SAYING = true;
    SAY = { view: 'list', at: 0 };
    bar.value = bar.value.slice(1);
    return listSug();
  }
  if (SAYING && factInput()) return;
  if (!SAYING && keyMode === 'now' && /^\d+[a-wyz]+$/.test(v) && codes_().includes(v)) {
    bar.blur();
    return fire(v);
  }
  listSug();
};
bar.onkeydown = e => {
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    if (sug.length) {
      pointSug(si < 0 ? 0 : (si + (e.key === 'ArrowDown' ? 1 : -1) + sug.length) % sug.length);
      SAY.moved = true;
    }
    return;
  }
  if (SAYING && tellOf().length && factKey(e)) return;
  if (e.key === 'Escape') {
    if (SAYING) return closeFacts();
    if (toolsOn()) {
      if (!bar.value) return toolDrawer(false);
      bar.value = '';
      return listSug();
    }
    bar.value = '';
    bar.blur();
    return esc_();
  }
  if (e.key === '?' && toolsOn() && !bar.value) {
    e.preventDefault();
    return toolDrawer(false);
  }
  if (e.key === ' ' && !SAYING) {
    const v = bar.value.trim().toLowerCase(),
      c = CM.find(c => c.a === v && !NEEDS.includes(v)),
      t = !c && byKey(v),
      g =
        /^\d+$/.test(v) &&
        T.k === 'select' &&
        sheets().find(s => sheetNo(s) === v || String(sheets().indexOf(s) + 1) === v);
    if (c || t || g) {
      e.preventDefault();
      return runSug({ go: c ? () => c.run('') : t ? () => drawT(t) : () => goPage(g) });
    }
  }
  if (e.key !== 'Enter') return;
  e.preventDefault();
  const v = bar.value.trim();
  if (v && isNum(v) && !SAYING) {
    bar.value = '';
    bar.blur();
    listSug(false);
    toolDrawer(false);
    return typed(v);
  }
  if (!v) {
    if (toolsOn()) return sug[si] ? runSug(sug[si]) : undefined;
    bar.blur();
    return dr.length ? finish(false) : undefined;
  }
  if (sug[si]) runSug(sug[si]);
  else say('Nothing matches “' + v + '”.');
};
