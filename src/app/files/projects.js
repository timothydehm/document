// The list of projects: opening, copying, removing, and one project open in two tabs
$('#homeb').onclick = () => home($('#home').hidden);
function start() {
  cs = ap = pg(cs).id;
  ds = null;
  ph = phOf(cs);
  ready();
  opts();
  strip();
  panel();
  jump();
  say('');
}
// Rows a project uses belong to that project, so an old drawing never changes behind your back.
let PID = '',
  IX = new Map(),
  LIMG = {},
  dirtyP = false,
  AT = 0,
  saveP = Promise.resolve(),
  askDel = '';
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

// put the standard materials around the rows a project brought with it
function shelve() {
  memo = new Map();
  D.blocks = D.blocks || {};
  D.cols = D.cols || [];
  const keep = D.types.filter(t => inProj(t) || t.id === D.base),
    ids = new Set(keep.map(t => t.id)),
    nm = new Set(keep.filter(t => t.plan !== 'detail').map(t => t.name.toLowerCase())),
    P_ = ['ground', 'furnish', 'plant', 'grade', 'base', 'detail'];
  [...BASIC(), ...GT].forEach(t => {
    if (!ids.has(t.id) && (t.plan === 'detail' || !nm.has(t.name.toLowerCase())))
      keep.push({ ...clone(t), project: 'no' });
  });
  D.types = keep
    .map((t, i) => [t, P_.indexOf(t.plan), i])
    .sort((a, b) => a[1] - b[1] || a[2] - b[2])
    .map(x => x[0]);
  memo = new Map();
}
// a project is stored with only the rows it uses
const lean = d => {
  const stow = new Set(d.types.filter(t => inProj(t) || t.id === d.base).map(t => t.id)),
    B_ = Object.fromEntries(Object.entries(d.blocks || {}).filter(([k]) => stow.has(k)));
  return { ...d, types: d.types.filter(t => stow.has(t.id)), blocks: B_ };
};

// what counts as a change to the project: not where sheets happen to sit on screen
const gist = d =>
  JSON.stringify({
    ...d,
    scale: 0,
    frames: d.frames.map(f => ({ ...f, x: Math.round((f.x / d.scale) * 1e3), y: Math.round((f.y / d.scale) * 1e3) }))
  });
/* saving: in this browser, and in a folder if one was chosen */
const db_ = (k, v) => (v === undefined ? idb(s => s.get(k)) : idb(s => s.put(v, k))),
  drop_ = k => idb(s => s.delete(k)),
  putIx = l => db_('ix:' + l.pid, l);
const used_ = d =>
  [
    ...d.frames.filter(p => p.t === 'pic').map(p => p.name),
    ...[d.field, ...(d.more || [])].filter(Boolean).flatMap(f => [f.img, f.adj && f.adj.img])
  ].filter(Boolean);
/* one project open in two tabs. Each tab knows which saved version it started from (BASE) and never writes over a newer one it has not seen */
let BASE = 0,
  catchT = 0,
  catching = false;
const SIBS = new Set(),
  MARKS = new Map(),
  chan = (() => {
    try {
      return new BroadcastChannel('trace');
    } catch (e) {
      return null;
    }
  })();
const markOf = pid => {
    try {
      const v = +localStorage.getItem('trace-at:' + pid);
      if (v) return v;
    } catch (e) {}
    return MARKS.get(pid) || 0;
  },
  mark = (pid, at) => {
    MARKS.set(pid, at);
    try {
      localStorage.setItem('trace-at:' + pid, at);
    } catch (e) {}
  },
  tell = (pid, at) => {
    if (at) mark(pid, at);
    try {
      chan?.postMessage([pid, at || 0]);
    } catch (e) {}
  },
  behind = () => {
    const m = PID && markOf(PID);
    return !!m && m !== BASE;
  };
const putPr = async (pid, rec) => {
  const d = await openDB();
  return new Promise((ok, no) => {
    const t = d.transaction('p', 'readwrite'),
      o = t.objectStore('p'),
      g = o.get('pr:' + pid);
    let done = true;
    g.onsuccess = () => {
      const a = g.result && g.result.at;
      if (a && a !== rec.at && a !== BASE) {
        done = false;
        return;
      }
      o.put(rec, 'pr:' + pid);
    };
    t.oncomplete = () => ok(done);
    t.onabort = () => no(t.error || g.error);
  });
};
// both tabs changed it: this one goes on as a project of its own
function split() {
  const o = IX.get(PID) || {},
    was = PID,
    n = newId(),
    name = D.name.replace(/ \(other tab\)$/, '') + ' (other tab)';
  PID = n;
  D.name = name;
  BASE = 0;
  dir = null;
  known = new Map();
  imgKept = '';
  wasD = '';
  dirtyP = true;
  IX.set(n, { ...o, dir: undefined, mt: undefined, dk: undefined, disk: undefined, pid: n, name, up: 0 });
  try {
    localStorage.setItem('trace-last', n);
  } catch (e) {}
  setTimeout(async () => {
    const nm = l => l.map(x => JSON.stringify({ ...JSON.parse(x), name }));
    undo = nm(undo);
    redo = nm(redo);
    strip();
    panel();
    $('#homeb').textContent = $('#home').hidden ? 'Projects' : 'Back to ' + D.name;
    say('Changed in two tabs. Both versions kept.');
    const l = await db_('ix:' + was).catch(() => null);
    if (l) IX.set(was, l);
  }, 0);
}
// only the other tab changed it: take its version
async function catchUp() {
  clearTimeout(catchT);
  if (catching || !behind() || document.hidden) return;
  if (dirtyP) {
    await stow();
    if (dirtyP || !behind()) return;
  }
  const busy_ = () => drag || dr.length || D.edit || document.activeElement?.closest?.('.ed,.ci,#selbar');
  if (busy_()) {
    catchT = setTimeout(catchUp, 1500);
    return;
  }
  catching = true;
  try {
    const pid = PID,
      q = await db_('pr:' + pid),
      im = await db_('im:' + pid),
      l = await db_('ix:' + pid);
    if (pid !== PID || !q) return;
    if (q.at === BASE) return mark(pid, BASE);
    if (dirtyP || busy_()) {
      catchT = setTimeout(catchUp, 300);
      return;
    }
    const h = dir,
      hm = !$('#home').hidden;
    SIBS.add(pid);
    if (l) IX.set(pid, l);
    await openUp(pid, q.D, im || {}, { same: 1, disk: 1, at: q.at });
    if (h && !dir && PID === pid) await refolder(h);
    if (hm) home(true);
    say('Updated from another tab.');
  } finally {
    catching = false;
  }
}
const heard = async (pid, at) => {
  SIBS.add(pid);
  if (at) MARKS.set(pid, at);
  if (pid === PID) return catchUp();
  const l = await db_('ix:' + pid);
  if (l && pid !== PID) IX.set(pid, l);
};
if (chan) chan.onmessage = e => heard(...e.data).catch(() => {});
addEventListener('storage', e => {
  if ((e.key || '').startsWith('trace-at:') && e.newValue) heard(e.key.slice(9), +e.newValue).catch(() => {});
});
addEventListener('focus', () => catchUp().catch(() => {}));
document.addEventListener('visibilitychange', () => catchUp().catch(() => {}));
function save() {
  dirty = dirtyP = true;
  // the fraction keeps two tabs that save in the same millisecond apart
  AT = Date.now() + Math.random();
  clearTimeout(saveT);
  saveT = setTimeout(stow, 700);
}
const stow = () => {
  clearTimeout(saveT);
  return (saveP = saveP.then(stow_).catch(() => {
    wasD = '';
    if (PID) dirtyP = true;
    say('Not saved. Export a project zip.');
  }));
};
// leaving the page inside the save delay: write now, there is no time to wait for the usual save
function leave() {
  if (!PID || !dirtyP || !DBC) return;
  if (behind()) {
    if (IX.has(PID) && gist(lean(D)) === wasD) {
      dirtyP = false;
      return;
    }
    split();
  }
  try {
    const o = IX.get(PID) || {},
      x = DBC.transaction('p', 'readwrite'),
      t = x.objectStore('p');
    t.put({ at: AT, D: lean(D) }, 'pr:' + PID);
    if (!BASE) t.put({ ...IMG }, 'im:' + PID);
    t.put(
      { pid: PID, thumb: '', ...o, name: D.name, address: D.tb.address || '', sheets: sheets().length, at: AT },
      'ix:' + PID
    );
    x.commit?.();
    BASE = AT;
    tell(PID, AT);
  } catch (e) {}
  stow();
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) leave();
});
addEventListener('pagehide', leave);
let imgKept = '',
  wasD = '';
async function stow_() {
  if (!PID) return;
  if (dirtyP && IX.has(PID) && gist(lean(D)) === wasD) dirtyP = false;
  if (dirtyP) {
    dirtyP = false;
    const pid = PID,
      at = AT,
      d = lean(D),
      names = used_(d),
      is = pid + names.map(n => n + (IMG[n] || '').length).join(),
      th = COVER,
      o = { ...IX.get(pid), ...(SIBS.has(pid) ? await db_('ix:' + pid) : {}) };
    if (!(await putPr(pid, { at, D: d }))) {
      split();
      return stow_();
    }
    wasD = gist(d);
    BASE = at;
    tell(pid, at);
    if (is !== imgKept) {
      await db_('im:' + pid, Object.fromEntries(Object.entries(IMG)));
      imgKept = is;
    }
    const l = {
      pid,
      ...o,
      name: D.name,
      address: D.tb.address || '',
      sheets: sheets().length,
      at,
      thumb: th.length && th.length < 60000 ? th : o.thumb || ''
    };
    IX.set(pid, l);
    await putIx(l);
    if (!$('#home').hidden) drawHome();
  }
  if (!dir && ROOT) attach();
  if (dir) sync();
  else dirty = false;
}
async function openUp(pid, d, img, o = {}) {
  REFV = '';
  TWO = null;
  TSIG = barSig = '';
  PUSH = HR = ROWAT = null;
  RK = '';
  LT = new Set();
  await loadProject(pid, d, img, o);
  if (AS) {
    tidyD();
    memo = new Map();
    render();
    strip();
  }
  if (d && d.tilt) {
    delete D.tilt;
    commit(() =>
      onPaperOf(
        sheets().filter(s => !s.paper),
        () => {
          D.tb.paper = '11x8.5';
        }
      )
    );
    undo.length = 0;
    strip();
  }
  if (AS) {
    jump(ap);
    panel();
  }
  if (ROOT && !o.disk) await attach();
}
async function loadProject(pid, d, img, o = {}) {
  if (!o.same) await stow();
  const at_ = o.at ?? (o.same ? BASE : ((await db_('pr:' + pid).catch(() => 0)) || {}).at || 0),
    was = ap;
  PID = pid;
  BASE = at_;
  if (at_ && markOf(pid) !== at_) mark(pid, at_);
  dir = null;
  known = new Map();
  clash = false;
  undo = [];
  redo = [];
  IMG = img || {};
  IME.clear();
  IMG_G.clear();
  COVER = '';
  HID.clear();
  sel.clear();
  lk = LV = null;
  LENS.clear();
  SEEN.clear();
  BACK = 0;
  ds = null;
  cs = ap = 0;
  T = { k: 'select' };
  dr = [];
  bend = false;
  imgKept = '';
  D = d;
  opt.type = 'paving';
  ready();
  shelve();
  regrid();
  opt.type = D.types.some(t => t.id === 'paving') ? 'paving' : D.types[0].id;
  start();
  if (o.same && byId(was)) goPage(byId(was));
  wasD = gist(lean(D));
  if (o.fresh) save();
  try {
    localStorage.setItem('trace-last', pid);
  } catch (e) {}
  home(false);
}
function regrid() {
  if (D.grid) return;
  D.grid = 1;
  memo = new Map();
  sheets().forEach(s => {
    const l = onPg(s);
    if (s.kind === 'detail' && l.length && l.every(f => isD(f) && !f.hand)) {
      const was = l.map(f => [f.px, f.py]);
      if (!pack(s))
        l.forEach((f, i) => {
          [f.px, f.py] = was[i];
          delete f.sp;
        });
      memo = new Map();
    }
  });
}
async function openP(pid) {
  const l = IX.get(pid);
  if (!l) return;
  if (pid === PID) return home(false);
  if (l.disk) return openFromFolder(pid, l);
  const r = await db_('pr:' + pid);
  if (!r) return homeSay('“' + l.name + '” could not be read.');
  await openUp(pid, r.D, (await db_('im:' + pid)) || {}, { at: r.at });
  say(D.name + ' is open.');
}
// a project this browser has only seen in the folder
async function openFromFolder(pid, l) {
  if (!ROOT) return homeSay('Reconnect the folder to open this project.');
  try {
    const h = await ROOT.getDirectoryHandle(l.dir),
      m = await readDir(h),
      d = load(m);
    delete d.pid;
    delete l.disk;
    const mt = await mtOf(h);
    await openUp(pid, d, LIMG, { fresh: 1, disk: 1 });
    dir = h;
    MT = mt;
    known = m;
    await stow();
    const k = IX.get(pid);
    if (k) {
      delete k.disk;
      k.dir = l.dir;
      if (!k.mt) k.mt = mt;
      await putIx(k);
    }
    return say(D.name + ' is open.');
  } catch (e) {
    return homeSay('“' + l.name + '” could not be read. ' + e.message);
  }
}
async function copyP(pid) {
  if (pid === PID) await stow();
  const l = IX.get(pid),
    r = await db_('pr:' + pid),
    n = newId(),
    at = Date.now(),
    D_ = { ...r.D, name: l.name + ' copy' };
  delete D_.issues;
  await db_('pr:' + n, { at, D: D_ });
  await db_('im:' + n, (await db_('im:' + pid)) || {});
  const c = { ...l, dir: undefined, mt: undefined, dk: undefined, disk: undefined, pid: n, name: D_.name, at };
  IX.set(n, c);
  await putIx(c);
  drawHome();
  await pushAll();
}
/* a project taken off the list keeps its folder */
async function dropP(pid) {
  const l = IX.get(pid),
    n = l && l.dir;
  if (pid === PID) dir = null;
  if (pid === PID) {
    clearTimeout(saveT);
    dirtyP = false;
    PID = '';
    try {
      localStorage.removeItem('trace-last');
    } catch (e) {}
  }
  await saveP;
  await drop_('pr:' + pid);
  await drop_('im:' + pid);
  try {
    localStorage.removeItem('trace-at:' + pid);
  } catch (e) {}
  MARKS.delete(pid);
  IX.delete(pid);
  await drop_('ix:' + pid);
  drawHome();

  if (n) {
    await db_('skip', [...new Set([...((await db_('skip')) || []), n])]);
    homeSay('Removed from the list. The folder “' + n + '” is still on your computer.');
  }
}
async function newProject() {
  const d = sample();
  d.lays = [d.lays[0]];
  const T_ = D.tb,
    o = {
      ...d,
      types: [...BASIC(), ...GT].map(t => ({ ...clone(t), project: 'no' })),
      blocks: {},
      cols: [],
      tb: {
        ...d.tb,
        address: '',
        paper: '11x8.5',
        num: T_.num,
        ...(T_.pl ? { pl: T_.pl } : {}),
        ...(T_.rd ? { rd: T_.rd } : {})
      },
      name: 'New project',
      items: [],
      labs: {},
      fresh: 0,
      sites: [{ ...d.sites[0], name: '', dflt: JSON.stringify(d.sites[0].pts) }],
      frames: d.frames
        .filter(
          f =>
            f.t === 'sheet' &&
            (f.kind === 'detail' || f.lay === d.lays[0].id) &&
            !f.secs &&
            f.title !== 'Grading Plan'
        )
        .map(f => ({ ...f, notes: '' }))
    };
  if (!o.types.length) o.types = d.types.map(t => ({ ...t, project: 'no' }));
  await openUp(newId(), o, {});
  nameProject();
  say('');
}
async function openZips(b) {
  const z = await JSZip.loadAsync(b),
    roots = Object.keys(z.files)
      .filter(n => /(^|\/)project\.json$/.test(n))
      .map(n => n.slice(0, -12));
  if (!roots.length) throw Error('No project in that zip');
  for (const root of roots) {
    const m = new Map();
    for (const n of Object.keys(z.files)) {
      const p = n.slice(root.length);
      if (!n.startsWith(root) || z.files[n].dir) continue;
      const e = p.split('.').pop().toLowerCase();
      if (p.startsWith('refs/')) {
        if (MIME[e]) m.set(p, 'data:' + MIME[e] + ';base64,' + (await z.files[n].async('base64')));
      } else m.set(p, await z.files[n].async('string'));
    }
    const d = load(m);
    delete d.pid;
    await openUp(newId(), d, LIMG, { fresh: 1 });
    if (roots.length > 1) await stow();
  }
  if (roots.length > 1) {
    await stow();
    home(true);
  }
  say(roots.length > 1 ? roots.length + ' projects added.' : 'Project opened.');
}
async function zipAll() {
  await stow();
  const z = new JSZip(),
    taken = new Set();
  for (const l of IX.values()) {
    const r = await db_('pr:' + l.pid),
      im = (await db_('im:' + l.pid)) || {};
    let n = slug(l.name),
      i = 2;
    while (taken.has(n)) n = slug(l.name) + '-' + i++;
    taken.add(n);
    const k = [D, IMG, sel, cs, ap, ds];
    let f;
    try {
      D = clone(r.D);
      IMG = im;
      sel = new Set();
      cs = ap = pg(0).id;
      ds = null;
      ready();
      memo = new Map();
      f = files();
    } finally {
      [D, IMG, sel, cs, ap, ds] = k;
      memo = new Map();
      arrange();
    }
    for (const [p, v] of f) z.file('Projects/' + n + '/' + p, p.startsWith('refs/') ? bytes(v) : v);
  }
  return z.generateAsync({ type: 'blob' });
}

/* the page of projects */
const ago = t => {
  const d = new Date(t),
    n = new Date();
  return d.toDateString() === n.toDateString()
    ? 'Today, ' + d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
    : d.toLocaleDateString([], {
        month: 'short',
        day: 'numeric',
        ...(d.getFullYear() !== n.getFullYear() ? { year: 'numeric' } : {})
      });
};
let homeMsg = '';
const homeSay = t => {
  homeMsg = t;
  if ($('#home').hidden) say(t);
  else drawHome();
};
function home(on) {
  const h = $('#home');
  if (!on && !PID) on = true;
  homeMsg = '';
  askDel = '';
  h.hidden = !on;
  $('#homeb').textContent = on ? 'Back to ' + D.name : 'Projects';
  $('#homeb').hidden = on && !PID;
  $('#top').classList.toggle('away', on);
  if (on) {
    stow();
    drawHome();
  }
}
function drawHome() {
  const h = $('#home'),
    top = h.scrollTop,
    l = [...IX.values()].sort((a, b) => b.at - a.at),
    z = E('input', {
      type: 'file',
      accept: '.zip',
      ariaLabel: 'Open a zip',
      onchange: async () => {
        try {
          await openZips(z.files[0]);
        } catch (e) {
          homeSay(e.message);
        }
      }
    }),
    zl = E('label', { className: 'btn' }, 'Open a zip', z);
  const rows = l.map(x => {
    const th = E('span', { className: 'hth' });
    if (x.thumb)
      th.append(
        E('img', {
          alt: '',
          src:
            'data:image/svg+xml,' +
            encodeURIComponent(x.thumb.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '))
        })
      );
    const bits = [x.address, x.sheets + ' sheet' + (x.sheets === 1 ? '' : 's')].filter(Boolean).join(' / ');
    return E(
      'div',
      { className: 'hr' + (x.pid === PID ? ' on' : '') },
      E(
        'button',
        { className: 'ho', type: 'button', onclick: () => openP(x.pid) },
        th,
        E('b', { textContent: x.name }),
        E('span', { className: 'c1', textContent: x.address }),
        E('span', { className: 'c2', textContent: x.sheets }),
        E('span', { className: 'c4', textContent: ago(x.at) }),
        E('small', { textContent: bits })
      ),
      E(
        'span',
        { className: 'ha' },
        B('Copy', () => copyP(x.pid)),
        B(
          askDel === x.pid ? 'Delete for good?' : 'Delete',
          () => {
            if (askDel === x.pid) {
              askDel = '';
              return dropP(x.pid);
            }
            askDel = x.pid;
            drawHome();
          },
          askDel === x.pid
        )
      )
    );
  });

  h.replaceChildren(
    E(
      'div',
      { className: 'hw' },
      E('div', { className: 'hh' }, E('h1', { textContent: 'Document' }), B('New project', newProject, true), zl),
      ...(homeMsg ? [E('p', { className: 'hm', role: 'status', textContent: homeMsg })] : []),
      ...(l.length
        ? [
            E(
              'div',
              { className: 'ht' },
              E(
                'div',
                { className: 'hr hd', ariaHidden: 'true' },
                E(
                  'div',
                  { className: 'ho' },
                  ...['', 'Project', 'Address', 'Sheets', 'Changed'].map(t => E('span', { textContent: t }))
                ),
                E('span', { className: 'ha' })
              ),
              ...rows
            )
          ]
        : [E('p', { className: 'mute', textContent: 'No projects.' })]),
      E('h4', { textContent: 'Examples' }),
      E(
        'div',
        { className: 'row' },
        B('Small sample lot', () => openUp(newId(), { ...sample(), tilt: 1 }, {}, {}))
      ),
      E('h4', { textContent: 'Your files' }),
      E('p', { className: 'mute', textContent: saveNote() }),
      E(
        'div',
        { className: 'row' },
        ...[folderB()].filter(Boolean),
        ...(l.length ? [B('Download everything (.zip)', async () => give('Document.zip', await zipAll()))] : [])
      )
    )
  );
  h.scrollTop = top;
}
async function boot() {
  let ks = [];
  try {
    ks = await idb(s => s.getAllKeys());
    for (const k of ks)
      if (String(k).startsWith('ix:')) {
        const l = await db_(k);
        // an entry with nothing behind it cannot be opened
        if (!l.gone && (l.disk || ks.includes('pr:' + l.pid))) IX.set(l.pid, l);
      }
  } catch (e) {}
  const v = !IX.size && !ks.includes('lib') && ks.includes('v7') ? await db_('v7').catch(() => null) : null;
  if (v?.D?.sites || v?.D?.site) await openUp(newId(), v.D, v.IMG || {}, { fresh: 1 });
  else {
    let last = '';
    try {
      last = localStorage.getItem('trace-last') || '';
    } catch (e) {}
    const l = IX.get(last) || [...IX.values()].sort((a, b) => b.at - a.at)[0],
      r = l && (await db_('pr:' + l.pid).catch(() => null));
    if (r) await openUp(l.pid, r.D, (await db_('im:' + l.pid).catch(() => null)) || {}, { at: r.at });
    else if (IX.size) home(true);
    else await newProject();
  }
  bootF().catch(() => {});
}
