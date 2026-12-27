// A folder on this computer that holds every project as plain files. The browser keeps a copy
/* the bar has only what a hand-placed label or a drawn section needs */

const CANF = () => !!window.showDirectoryPicker && window.top === window,
  INP = p => p === 'project.json' || p === 'types.csv' || p.startsWith('plan/');
let RWAIT = null,
  MT = {},
  again = false,
  retry = 0;
const fileAt = async (h, p) => {
    try {
      const [d, n] = await seat_(h, p, false);
      return await (await d.getFileHandle(n)).getFile();
    } catch (e) {
      return null;
    }
  },
  mtOf = async h => {
    const o = {};
    for (const p of ['project.json', 'types.csv', ...FILES.map(f => f[0])]) {
      const f = await fileAt(h, p);
      if (f) o[p] = f.lastModified;
    }
    return o;
  },
  differ = (a, b) => {
    const k = new Set([...Object.keys(a || {}), ...Object.keys(b || {})]);
    return [...k].some(p => (a || {})[p] !== (b || {})[p]);
  };
const writeAt = async (h, p, v) => {
  const [d, n] = await seat_(h, p, true),
    f = await d.getFileHandle(n, { create: true }),
    w = await f.createWritable();
  try {
    await w.write(p.startsWith('refs/') ? bytes(v) : v);
    await w.close();
  } catch (e) {
    try {
      await w.abort();
    } catch (x) {}
    throw e;
  }
  return (await f.getFile()).lastModified;
};
/* the project's own files go first, and the record of them last. A file open in another program is tried again later */
const writeAll = async (h, out, was) => {
  const L = [...out].filter(([p, v]) => was.get(p) !== v),
    rk = ([p]) => (p.startsWith('refs/') ? 0 : p === 'project.json' ? 2 : INP(p) ? 1 : 3),
    bad = [],
    mt = {},
    kept = new Map(out);
  for (const [p, v] of L.sort((a, b) => rk(a) - rk(b)))
    try {
      const t = await writeAt(h, p, v);
      if (INP(p)) mt[p] = t;
    } catch (e) {
      bad.push([p, e]);
      if (was.has(p)) kept.set(p, was.get(p));
      else kept.delete(p);
    }
  return { bad, mt, kept };
};
const refolder = async h => {
  MT = await mtOf(h);
  known = new Map();
  dir = h;
};

const sibWrote = async (pid, now) => {
  const k = SIBS.has(pid) && (await db_('ix:' + pid));
  return !!(k && k.mt && !differ(now, k.mt));
};
async function sync(force) {
  if (!dir) return;
  if (dragging_) {
    again = true;
    return;
  }
  dragging_ = true;
  const pid = PID,
    h = dir,
    l = IX.get(pid),
    mt0 = MT;
  let kn = known;
  try {
    const out = files(),
      at = l && l.at,
      now = force ? 0 : await mtOf(h);
    if (!force && differ(now, mt0) && (await sibWrote(pid, now))) kn = new Map();
    else if (!force && differ(now, mt0)) {
      dragging_ = false;
      return pid === PID && dir === h ? await parted() : 0;
    }
    const r = await writeAll(h, out, force ? new Map() : kn);
    if (pid === PID && dir === h) {
      known = r.kept;
      MT = { ...MT, ...r.mt };
      dirty = false;
    }
    if (l) {
      Object.assign(l, { mt: { ...(force ? {} : l.mt), ...r.mt }, ...(r.bad.length ? {} : { dk: at }) });
      await putIx(l);
      tell(pid);
    }
    clearTimeout(retry);
    if (r.bad.length) {
      say(r.bad[0][0].split('/').pop() + ' is open in another program. Close it to finish saving.');
      retry = setTimeout(() => sync(), 8000);
    }
  } catch (e) {
    if ((e && e.name === 'NotFoundError') || (e && e.name === 'NotAllowedError')) lost();
    else say('Folder save failed. ' + e.message);
  } finally {
    dragging_ = false;
    if (again) {
      again = false;
      sync();
    }
  }
}

const lost = () => {
  dir = null;
  RWAIT = ROOT || RWAIT;
  ROOT = null;
  deskBar();
  say('Folder disconnected. Saving to this browser.');
};
/* changed here and in the folder: both are kept */
async function parted() {
  const h = dir,
    pid = PID,
    l = IX.get(pid),
    n = newId(),
    at = Date.now(),
    D_ = { ...lean(D), name: D.name + ' (browser copy)' };
  dir = null;
  await db_('pr:' + n, { at, D: D_ });
  await db_('im:' + n, { ...IMG });
  const c = { ...l, dir: undefined, mt: undefined, dk: undefined, pid: n, name: D_.name, at, up: 0 };
  IX.set(n, c);
  await putIx(c);
  const m = await readDir(h),
    d = load(m);
  delete d.pid;
  await openUp(pid, d, LIMG, { fresh: 1, disk: 1 });
  dir = h;
  MT = await mtOf(h);
  known = m;
  const k = IX.get(pid);
  if (k) {
    k.mt = MT;
    k.dk = k.at;
    await putIx(k);
  }
  await pushAll();
  say('Changed in two places. Both versions kept.');
}
const dirN = s => {
  const n = String(s || '')
    .replace(/[<>:"\/\\|?*\u0000-\u001f]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^\.+|[. ]+$/g, '')
    .slice(0, 80);
  return /^(con|prn|aux|nul|com\d|lpt\d)$/i.test(n) || !n ? 'Project ' + n : n;
};
/* one folder for each project, named once */
async function placeOf(l) {
  if (!l.dir) {
    const b = dirN(l.name),
      used = new Set([...IX.values()].filter(x => x !== l && x.dir).map(x => x.dir.toLowerCase()));
    let n = b,
      i = 2;
    for (;;) {
      if (!used.has(n.toLowerCase())) {
        let h = null;
        try {
          h = await ROOT.getDirectoryHandle(n);
        } catch (e) {}
        if (!h || !(await fileAt(h, 'project.json'))) break;
      }
      n = b + ' ' + i++;
    }
    l.dir = n;
    await putIx(l);
  }
  return ROOT.getDirectoryHandle(l.dir, { create: true });
}
let ATT = null;
function attach() {
  return ATT || (ATT = attach_().finally(() => (ATT = null)));
}

const attach_ = async () => {
  if (!ROOT || dir || !PID) return;
  const l = IX.get(PID),
    pid = PID;
  if (!l || l.disk) return;
  let h;
  try {
    h = await placeOf(l);
  } catch (e) {
    return lost();
  }
  if (pid !== PID || dir) return;
  const now = await mtOf(h),
    there = !!now['project.json'],
    moved = there && differ(now, l.mt),
    mine = l.dk !== l.at;
  if (moved && !mine) {
    const m = await readDir(h);
    try {
      const d = load(m);
      delete d.pid;
      await openUp(pid, d, LIMG, { disk: 1 });
      dir = h;
      MT = now;
      known = m;
      l.mt = now;
      dirty = false;
      await putIx(l);
      return;
    } catch (e) {
      return say('Could not read the project folder. ' + e.message);
    }
  }
  dir = h;
  MT = now;
  if (moved && mine) return parted();
  known = there && !mine ? files() : new Map();
  if (!there || mine) await sync(true);
};
/* projects not open are written too, so the folder is always the whole set */
const filesOf = async l => {
  const r = await db_('pr:' + l.pid),
    im = (await db_('im:' + l.pid)) || {};
  if (!r) return null;
  const k = [D, IMG, sel, cs, ap, ds, PID];
  try {
    D = clone(r.D);
    IMG = im;
    PID = l.pid;
    sel = new Set();
    cs = ap = pg(0).id;
    ds = null;
    ready();
    memo = new Map();
    return files();
  } finally {
    [D, IMG, sel, cs, ap, ds, PID] = k;
    memo = new Map();
    arrange();
  }
};
async function pushAll() {
  if (!ROOT) return;
  for (const l of [...IX.values()]) {
    if (l.disk || l.pid === PID || (l.dir && l.dk === l.at)) continue;
    try {
      const fresh = !l.dir,
        h = await placeOf(l);
      if (!fresh && differ(await mtOf(h), l.mt)) continue;
      const out = await filesOf(l);
      if (!out) continue;
      const r = await writeAll(h, out, new Map());
      l.mt = r.mt;
      if (!r.bad.length) l.dk = l.at;
      await putIx(l);
    } catch (e) {}
  }
}
/* what is in the folder is in the list */
async function scan() {
  if (!ROOT) return;
  const skip = new Set((await db_('skip')) || []),
    seen = new Map();
  try {
    for await (const [n, h] of ROOT.entries()) {
      if (h.kind !== 'directory' || skip.has(n)) continue;
      const f = await fileAt(h, 'project.json');
      if (!f) continue;
      let J;
      try {
        J = JSON.parse(await f.text());
      } catch (e) {
        continue;
      }
      if (!['Trace', 'Document'].includes(J.app)) continue;
      seen.set(n, { J, at: f.lastModified });
    }
  } catch (e) {
    return lost();
  }
  const byDir = new Map([...IX.values()].filter(l => l.dir).map(l => [l.dir, l]));
  for (const [n, { J, at }] of seen) {
    if (byDir.has(n)) continue;
    let l = J.id && IX.get(J.id);
    if (l && (!l.dir || !seen.has(l.dir))) {
      l.dir = n;
      await putIx(l);
      continue;
    }
    const pid = J.id && !IX.has(J.id) ? J.id : newId(),
      x = {
        pid,
        name: J.name || n,
        address: (J.titleblock || {}).address || '',
        sheets: (J.sheets || []).length,
        thumb: '',
        at,
        dir: n,
        disk: 1,
        dk: at
      };
    IX.set(pid, x);
    await putIx(x);
  }
  for (const l of [...IX.values()])
    if (l.disk && l.dir && !seen.has(l.dir)) {
      IX.delete(l.pid);
      await drop_('ix:' + l.pid);
    }
}
const linkUp = async h => {
  ROOT = h;
  RWAIT = null;
  dir = null;
  await db_('root', h);
  await stow();
  await scan();
  if (PID && IX.has(PID)) await attach();
  await pushAll();
  deskBar();
  if (!$('#home').hidden) drawHome();
};
const pickRoot = async () => {
  try {
    const h = await showDirectoryPicker({ mode: 'readwrite', id: 'document' });
    if (await fileAt(h, 'project.json')) return homeSay('That is one project. Pick the folder it is in.');
    await linkUp(h);
    homeSay('Projects are saved in “' + h.name + '”.');
  } catch (e) {
    if (e.name !== 'AbortError') homeSay(e.message);
  }
};
const relink = async () => {
  const h = RWAIT;
  if (!h) return;
  try {
    if ((await h.requestPermission({ mode: 'readwrite' })) !== 'granted') return say('Folder not connected.');
    await linkUp(h);
    say('Folder connected.');
  } catch (e) {
    say(e.message);
  }
};
const folderB = () =>
  CANF()
    ? RWAIT
      ? B('Reconnect folder', relink, true)
      : B(ROOT ? 'Folder: ' + ROOT.name : 'Choose folder', pickRoot)
    : null;

const saveNote = () =>
  !CANF()
    ? 'Autosaved to this browser.'
    : ROOT
      ? 'Saved in the folder “' + ROOT.name + '”, with a copy in this browser.'
      : RWAIT
        ? 'Folder “' + RWAIT.name + '” is not connected. Saving to this browser only.'
        : 'Saved in this browser only. Choose a folder to keep the files on your computer.';

async function refresh() {
  if (!dir || dragging_ || dirty || drag || dr.length || document.activeElement?.closest?.('.ed,.ci,#selbar input'))
    return;
  if (behind()) return;
  const h = dir,
    now = await mtOf(h);
  if (!differ(now, MT)) return;
  if (await sibWrote(PID, now)) {
    MT = now;
    known = new Map();
    return;
  }
  const m = await readDir(h);
  if ([...m].every(([p, v]) => !INP(p) || known.get(p) === v)) {
    MT = now;
    return;
  }
  try {
    const d = load(m),
      pid = PID,
      at = ap;
    delete d.pid;
    await openUp(pid, d, LIMG, { disk: 1, same: 1 });
    if (byId(at) && ap !== at) goPage(byId(at));
    dir = h;
    MT = now;
    known = m;
    const l = IX.get(pid);
    if (l) {
      l.mt = now;
      l.dk = l.at;
      await putIx(l);
    }
    say('Updated from the folder.');
  } catch (e) {
    say('Could not read the changed file. ' + e.message);
  }
}

addEventListener('focus', () => {
  if (ROOT && !$('#home').hidden)
    scan()
      .then(() => drawHome())
      .catch(() => {});
});

const bootF = async () => {
  if (!CANF()) return;
  try {
    navigator.storage?.persist?.();
  } catch (e) {}
  const h = await db_('root').catch(() => null);
  if (!h) return;
  let p = 'prompt';
  try {
    p = await h.queryPermission({ mode: 'readwrite' });
  } catch (e) {
    p = 'granted';
  }
  if (p === 'granted') await linkUp(h);
  else {
    RWAIT = h;
    deskBar();
    if (!$('#home').hidden) drawHome();
  }
};
