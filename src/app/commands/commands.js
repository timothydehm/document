// Everything that can be typed as a command
const dArg = (s, d) => {
    const m = String(s)
      .trim()
      .match(/^([\d.'"\s\/-]+)(.*)$/);
    return [m ? parseLen(m[1]) : d, (m ? m[2] : s).trim()];
  },
  findType = s => s && D.types.find(t => hits(tw(t), s));
const LU = {},
  lu = (k, d) => {
    const key = onDetail() + k,
      t = LU[key] && D.types.find(t => t.id === LU[key]);
    return (
      t || D.types.find(t => t.id === d) || D.types.find(t => t.kind === (k === 'area' ? 'area' : 'line') && fitsT(t))
    );
  };
const shape = (k, sh, d, dd, x = {}) => {
  // with no material chosen it is a sketch line
  const t = (!onDetail() && d === 'sketch' && D.types.find(t => t.id === d)) || lu(k, onDetail() ? dd : d);
  opt.type = t.id;
  opt.fill = false;
  opt.shape = sh;
  setTool('draw', x);
  if (!onDetail() || ds)
    say((HINT[sh === 'path' ? t.kind : sh] || '') + (t.id === 'sketch' ? '' : ' ' + t.name + '.'));
};
const CM = [
  ['Line', 'l', 'one segment', () => shape('line', 'path', 'sketch', 'dobj', { seg: 1 })],
  ['Polyline', 'pl', 'connected segments', () => shape('line', 'path', 'sketch', 'dobj')],
  ['Rectangle', 're', '', () => shape('area', 'box', 'sketch', 'dother')],
  ['Circle', 'ci', '', () => shape('area', 'circle', 'sketch', 'dother')],
  ['Curve', 'cu', 'click points, or pull handles', () => shape('line', 'curve', 'sketch', 'dobj')],
  ['Curved area', 'ca', 'smooth outline', () => shape('area', 'curve', 'paving', 'dother')],
  ['Freehand', 'fh', 'draw by hand', () => shape('area', 'free', 'sketch', 'dother')],
  ['Angled box', 'ab', 'side, then depth', () => shape('area', 'tilt', 'sketch', 'dother')],
  ['Guide', 'g', 'endless line to draw against', () => setTool('guide')],
  ['Fill', 'fs', 'an empty space, up to its edges', s => startFill(s)],
  ['Fill between guides', 'fg', 'click a space to fill it', () => fillG()],
  ['Show or hide guides', '', 'Shift+G', () => gdMode()],
  ['Clear guides', '', '', () => gdClear(false)],
  ['Wireframe', '', 'Shift+W', () => wireGo()],
  ['Zone', 'z', 'area', () => shape('area', 'path', 'paving', 'dother')],
  [
    'Wall',
    'w',
    '',
    () => {
      const a = onDetail();
      if (a) lend(pg(cs));
      shape('wall', 'path', 'wall', 'wall');
      if (a) say('Active sheet: ' + page().title + '.');
    }
  ],
  [
    'Leader',
    'dr',
    'note with arrow',
    () => {
      opt.arrow = true;
      opt.cloud = false;
      setTool('text');
    }
  ],
  [
    'Revision cloud',
    'rc',
    'note in cloud',
    () => {
      opt.cloud = true;
      opt.arrow = false;
      setTool('text');
    }
  ],
  ['Block', '', 'from selection', () => makeBlock()],
  [
    'Edit block',
    '',
    '',
    () => {
      const o = picked().find(isBlock);
      if (!o) return say('Select a block.');
      editBlock(o);
    }
  ],
  ['Break apart', '', 'explode block', () => breakApart()],
  ['Shadows', 'sh', 'on or off', () => shadeAll()],
  ['Match', 'ma', 'make it the same as another', () => startMatch()],
  ['Make unique', 'mu', 'its own material or block. Ctrl+U', () => makeUnique()],
  ['Sheets', '', 'open or close the list. [', () => drawer('L')],
  ['Table', '', 'open or close it. ]', () => drawer('R')],
  ['Table row', 'ta', 'of what is selected. Shift+T', () => toRow()],
  ['Join', 'j', 'shapes or lines into one', () => knitStart('join')],
  ['Subtract', 'su', 'cut one shape out of another', () => knitStart('take')],
  ['Common', '', 'keep only the overlap', () => knitStart('common')],
  ['Split', 'sp', 'cut in two', () => setTool('split')],
  ['Add point', 'pt', 'along an edge', () => setTool('addpt')],
  [
    'Offset',
    'oo',
    "offset 2' gravel",
    s => {
      const [d, r] = dArg(s, 12);
      const t = findType(r);
      setTool('offset', { d: Math.abs(s.trim() ? d : opt.od || d) || 12, type: t && t.id });
      say('Offset ' + fmt(T.d) + (t ? ' as ' + t.name.toLowerCase() : '') + '. Pick side, or type distance.');
    }
  ],
  ['Trim overlaps', 'ov', 'click what stays', () => startCuts()],
  ['Trim', 'tr', '', () => setTool('trim', sel.size ? {} : { cut: 'all' })],
  ['Extend', 'tx', '', () => setTool('extend')],
  [
    'Fillet',
    'cf',
    "fillet 5'",
    s => {
      setTool('fillet', { d: Math.abs(dArg(s, 60)[0]) || 60 });
      say('Radius ' + fmt(T.d) + '. Pick corner.');
    }
  ],
  [
    'Band',
    'ba',
    "band 5' round",
    s => {
      const [d, q] = dArg(s, 60),
        rd = /round/.test(q),
        t = findType(q.replace('round', '').trim()),
        l = need().filter(o => o.k === 'line' && !o.closed);
      if (!l.length) return say('Select an open line.');
      let n = 0;
      commit(() =>
        l.forEach(o => {
          const q_ = bandPts(o.pts, d, rd);
          if (!q_) return;
          const x = put({
            k: 'area',
            type: (t && t.kind === 'area' ? t : ty(onDetail() ? 'dother' : 'mulch')).id,
            pts: q_
          });
          if (o.type === 'sketch') D.items = D.items.filter(i => i !== o);
          sel = new Set([x.id]);
          n++;
        })
      );
      say(n ? 'Made a strip ' + fmt(d) + ' wide.' : 'Width too large.');
    }
  ],
  [
    'Smooth',
    'sm',
    '',
    () => {
      const l = need().filter(o => o.pts && o.pts.length > 2);
      if (l.length)
        commit(() =>
          l.forEach(o => {
            untie(o.id);
            o.pts = curveVia(
              nodesOf(o.pts).map(i => o.pts[i]),
              closed(o)
            );
          })
        );
    }
  ],
  [
    'Bend',
    'be',
    'edge to arc',
    () => {
      T = { k: 'select' };
      bend = !bend;
      opts();
      over();
      panel();
      say(bend ? 'Drag a midpoint to bend.' : HINT.select);
    }
  ],
  ['Move', 'mm', '', s => xyArg(s, false)],
  ['Copy', 'cc', '', s => (one() && isD(one()) && !ds ? barAct('Copy') : xyArg(s, true))],
  [
    'Rotate',
    'rr',
    '',
    s => {
      const a = parseFloat(s);
      if (!a) return startSpin();
      T.w = spinFor();
      spinAll(-a);
    }
  ],
  ['Drainage', 'dn', 'slope arrow', () => startDrain()],
  ['Mirror', 'mi', '', () => setTool('mirror')],
  [
    'Array',
    'ar',
    "array 5 8'",
    s => {
      const m = s.trim().match(/^(\d+)\s*(.*)$/);
      setTool('array', { n: Math.min(200, m ? +m[1] : 3), d: m && m[2] ? parseLen(m[2]) || 96 : 96 });
      say(m ? 'Pick row direction.' : "Type count and spacing, like 5 8'.");
    }
  ],
  ['Delete', '', '', () => del()],
  ['Label', 'la', '', () => setTool('label')],
  ['Label all', '', 'this sheet', () => labClick('all')],
  [
    'Note',
    'tt',
    '',
    () => {
      opt.arrow = opt.cloud = false;
      setTool('text');
    }
  ],
  ['Dimension', 'di', '', () => setTool('dim')],
  ['Radius', 'rd', '', () => setTool('radius')],
  ['Dimension everything', 'de', 'selection', () => autoDim()],
  ['Measure', 'ds', '', () => setTool('measure')],
  ['Section', 'se', '', () => needPlan('section')],
  ['Grading', '', '', () => drawT(ty('mound'))],
  ['Enlarge', 'v', 'part of the plan, larger', () => needPlan('view')],
  ['New detail', 'nd', '', () => addDrawing('')],
  ['Adjust view', 'av', 'move the drawing on its sheet, or set its scale', () => startAdjust()],
  ['Fit to sheet', '', 'the whole plan', () => fitSheet()],
  ['Site boundary', '', '', () => drawParcel()],
  [
    'Straighten',
    'st',
    'an edge between two points, or a picture',
    s => {
      if (REFV || /pic|photo|aerial|survey/i.test(s)) return needRef_('level');
      if (onDetail()) return say('Edges are straightened on a plan.');
      setTool('straight');
    }
  ],
  ['Add to this sheet', '', 'a detail, a picture, a site', () => addTo()],
  ['Axis', '', 'which way straight runs', () => askAxis()],
  ['Add-ons', '', 'turn them on, or make one', () => addonCard()],
  ['Magnifier', '', 'on or off, where lines meet', () => lensGo()],
  ['Aerial on or off', '', 'Shift+A', () => airGo()],
  ['Survey', '', 'PDF or picture', () => needRef_('')],
  ['Remove', 'rm', 'demolition', () => status('remove')],
  ['Relocate', 'rl', 'move existing things on site', () => status('relocate')],
  ['Labels', '', 'on or off', () => needPlan('select') && commit(() => (page().labels = !page().labels))],
  [
    'Ortho',
    '',
    'Shift',
    () => {
      ortho = !ortho;
      say(ortho ? 'Ortho on.' : 'Ortho off.');
    }
  ],
  ['Add sheet', 'pp', '', () => newPage('Layout Plan')],
  ['Title block', '', '', nameProject],
  [
    'Show everything',
    '',
    '',
    () =>
      commit(() => {
        D.hide = [];
        delete D.eye;
      })
  ],
  ['Hide', '', 'the selection, here only', s => markSel('eye', s)],
  ['Lock', '', 'the selection', s => markSel('lock', s)],
  ['Unlock everything', '', '', () => commit(() => delete D.lock)],
  ['Change to', '', 'to brick path', s => (s.trim() ? changeTo(s) : queueMicrotask(() => sayIt()))],
  ['Describe', '', 'say what it is. Key: /', s => queueMicrotask(() => sayIt(s.trim()))],
  ['Bring above', '', 'key ]', () => barAct('Bring above', 'Nothing to bring it above.')],
  ['Send below', '', 'key [', () => barAct('Send below', 'Nothing to send it below.')],
  [
    'Set as finish',
    '',
    'of what it is on',
    () => barAct('Set as finish', 'Select one shape that lies on a path or a slab.')
  ],
  ['Edge finish', '', 'a band along a path', () => barAct('Edge finish', 'Select one path first.')],
  ['Convert to shapes', '', 'a section', () => barAct('Convert to shapes', 'Select a section first.')],
  ['Go to plan', '', 'from a section', () => barAct('Go to plan', 'Select a section first.')],
  ['Make a block', '', 'Ctrl+B', () => makeBlock()],
  ['Group tag', '', 'plants', () => barAct('Group tag', 'Select plants that have separate tags.')],
  ['Separate tag', '', 'one plant', () => barAct('Separate tag', 'Select one plant of a group.')],
  ['Auto tag', '', 'plants', () => barAct('Auto tag', 'These tags are automatic already.')],
  ['Select group', '', 'plants', () => barAct('Select group', 'Select one plant of a group.')],
  [
    'Show its label',
    '',
    '',
    () => {
      const h = hiddenLabs(picked().filter(o => o.type !== undefined));
      h.length ? showLabs(h) : say('No hidden label there.');
    }
  ],
  ['Set as existing', '', 'the selection', () => status('stay')],
  ['Set as new', '', 'the selection', () => status('new')],
  ['Select', '', '', () => setTool('select')],
  [
    'Select all',
    '',
    '',
    () => {
      setTool('select');
      sel = new Set(
        here()
          .filter(o => ds || lensed(() => onPage(o)))
          .map(o => o.id)
      );
      over();
      panel();
    }
  ],
  ['Aerial', '', '', openAerial],
  ['Zoom to the sheet', '', '', () => jump(ap)],
  ['Check set', '', '', () => nextCheck()],
  [
    'Edit',
    'ed',
    'ed fence',
    s => {
      const v = s.trim().toLowerCase(),
        t = byKey(v) || findType(v);
      if (!t) return say('Type a material: ed fence.');
      deskOpen(t.id);
    }
  ],
  [
    'Duplicate material',
    'nt',
    'nt fence',
    s => {
      const m = s.trim().split(/\s+/),
        t = byKey(m[0].toLowerCase()) || findType(m[0]),
        nm = m.slice(1).join(' ');
      if (!t) return say("Type a source material: nt fence 4' privacy fence.");
      let id = slug(t.id + '-2'),
        i = 3;
      while (D.types.some(x => x.id === id)) id = slug(t.id + '-' + i++);
      commit(() =>
        D.types.splice(D.types.indexOf(t) + 1, 0, {
          ...t,
          id,
          name: nm || t.name + ' copy',
          project: 'yes',
          regular: 'yes'
        })
      );
      deskOpen(id);
    }
  ],
  ['Tools', '', 'everything it can do. ?', () => queueMicrotask(() => toolDrawer(true))],
  [
    'Snapping',
    '',
    'on or off',
    () => {
      noSnap = !noSnap;
      say(noSnap ? 'Snapping off.' : 'Snapping on.');
    }
  ],
  [
    'Grid',
    'gg',
    'on or off',
    () => {
      GRID = !GRID;
      over();
      say(GRID ? 'Grid on.' : 'Grid off.');
    }
  ],
  ['Projects', 'pj', '', () => home(true)],
  ['New project', '', '', () => newProject()],
  ['Undo', '', '', () => hist(undo, redo)],
  ['Redo', '', '', () => hist(redo, undo)],
  ['Print PDF', '', '', () => openPrint(true)]
].map(([n, a, h, run]) => ({ n, a, h, run }));
// move or turn a parcel with everything drawn on it
function parMap(x, f, turn) {
  const l = D.items.filter(o => !o.only && parOf(o) === x.id);
  commit(() => {
    l.forEach(o => {
      if (o.k === 'dim' && !o.rad && o.ax != null && turn) {
        if (o.ax === 'v') o.off = -o.off;
        o.ax = (o.ax === 'h' ? 0 : o.ax === 'v' ? 90 : o.ax) + turn;
      }
    });
    [x, ...l].forEach(o => mapItem(o, f, false, turn));
  });
}
const norm90 = a => {
  while (a > 45) a -= 90;
  while (a <= -45) a += 90;
  return a;
};
// square a parcel to the page, whichever way round gives the larger scale
function parTurn(l, x) {
  const e = segs(x.pts, true)
    .filter(s => !s.k)
    .sort((a, b) => slen(b) - slen(a))[0];
  if (!e) return 0;
  const u = V.sub(e.b, e.a),
    a = norm90((-Math.atan2(u[1], u[0]) * 180) / Math.PI);
  return [a, a + 90, a - 90]
    .map(t => {
      const c = { ...clone(l), par: x.id, auto: true, turn: r2(t) };
      autoLay(c);
      return c;
    })
    .sort((p, q) => p.scale - q.scale || Math.abs(p.turn) - Math.abs(q.turn))[0].turn;
}
const cover = (l, id) => {
  const x = D.sites.find(s => s.id === id);
  l.auto = true;
  if (x) {
    l.par = id;
    l.turn = parTurn(l, x);
  } else {
    delete l.par;
    l.turn = 0;
  }
};
function addPage(f) {
  const a = D.frames,
    k = a.findIndex(x => x.t === 'sheet' && x.kind === 'detail' && x !== f);
  if (f.kind === 'plan' && k >= 0) {
    a.splice(a.indexOf(f), 1);
    a.splice(k, 0, f);
  }
  return f;
}
function parPages() {
  let n = 0,
    f;
  commit(() =>
    D.sites.forEach(x => {
      if (plans().some(p => scope(p) === x.id)) return;
      const l = { id: D.next++, c: [0, 0], scale: 240, turn: 0, auto: true };
      D.lays.push(l);
      f = addPage(
        putF({ t: 'sheet', ...pageFrom('Layout Plan'), title: (x.name || 'Site') + ' Layout', x: 0, y: 0, lay: l.id })
      );
      cover(l, x.id);
      n++;
    })
  );
  if (f) goPage(f);
  say(n ? n + ' sheet' + (n > 1 ? 's' : '') + ' added.' : 'Every site has a sheet.');
}

function drawParcel() {
  needPlan('select');
  if (scope(page()) !== null) goPage(plans().find(p => scope(p) === null) || page());
  opt.shape = 'path';
  setTool('draw', { par: 1 });
  say('Drag a box or pick corners.');
}
function needPlan(k) {
  if (onDetail()) ['section', 'view'].includes(k) ? lend(pg(cs)) : flip(pg(cs));
  setTool(k);
  return true;
}
function xyArg(s, copy) {
  if (s.includes(',')) {
    const d = s.split(',').map(parseLen);
    if (d.every(isFinite)) {
      if (!copy && whatFor() === 'site') return parMap(one(), p => V.add(xy(p), d), 0);
      return shiftBy(d, copy);
    }
  }
  if (copy && !picked().length) return say('Nothing selected.');
  if (picked().length && isF(picked()[0])) return say('Drag to move.');
  copy ? setTool('copy') : startMove();
}
const del = () => {
  if (ptOn()) return cutPt();
  const v = lvOn();
  if (v && v.id && !v.cut) {
    LV = null;
    const n = ty(v.type).name;
    commit(() => (D.items = D.items.filter(o => o.id !== v.id && o.from !== v.id)));
    return say(n + ' deleted.');
  }
  if (lk) return hideLab();
  let l = picked().filter(o => o.k !== 'site');
  if (!l.length) return say('Nothing selected.');
  // something that is there already isn't deleted from a proposed or a demolition plan. It comes out
  if (!ds && !onDetail() && (ph === 1 || onDemo()) && l.some(canGo)) {
    const q = l.filter(canGo);
    l = l.filter(o => !canGo(o));
    markGone(q);
    if (!l.length) return;
  }
  commit(() => {
    const ids = new Set(l.map(o => o.id));
    l.forEach(o => {
      if (o.from) {
        const q = byId(o.from);
        if (q) delete q.out;
      }
      const m = !o.t && moveOf(o);
      if (m) ids.add(m.id);
    });
    D.items = D.items.filter(o => !ids.has(o.id) && !ids.has(o.only));
    D.frames = D.frames.filter(o => !ids.has(o.id));
  });
};
function status(k) {
  const l = picked().filter(o => o.type !== undefined);
  if (!l.length) return say('Nothing selected.');
  if (k === 'relocate') {
    return startRelocate(l);
  }
  commit(() =>
    l.forEach(o => {
      D.items = D.items.filter(x => x.from !== o.id);
      delete o.out;
      delete o.from;
      o.in = k === 'new' ? 1 : 0;
      if (k === 'remove') o.out = 1;
    })
  );
  say({ remove: 'Marked to remove.', new: 'Marked new.', stay: 'Marked as already there.' }[k]);
}
// what is selected becomes something else, by name
function changeTo(s) {
  const l = tellOf(),
    v = s.trim(),
    q = describe(l, v).find(x => /^Make it /.test(x.t));
  if (!l.length) return say('Select something first.');
  q ? q.go() : say("It can't be " + v.toLowerCase() + '.');
}
const choose = (l, m) => {
  T = { k: 'select' };
  sel = new Set(l.map(o => o.id));
  dr = [];
  opts();
  over();
  panel();
  say(m);
};
