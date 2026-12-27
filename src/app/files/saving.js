// The browser's own storage, zips, and reading a folder
let DBC = null;
const openDB = () =>
  DBC
    ? Promise.resolve(DBC)
    : new Promise((ok, no) => {
        const r = indexedDB.open('trace', 1);
        r.onupgradeneeded = () => r.result.createObjectStore('p');
        r.onerror = () => no(r.error);
        r.onsuccess = () => {
          DBC = r.result;
          DBC.onclose = () => {
            DBC = null;
          };
          DBC.onversionchange = () => {
            DBC.close();
            DBC = null;
          };
          ok(DBC);
        };
      });
// done means committed: a full disk can refuse the commit after the write itself went through
const idb = async fn => {
  const d = await openDB();
  return new Promise((ok, no) => {
    const t = d.transaction('p', 'readwrite'),
      q = fn(t.objectStore('p'));
    t.oncomplete = () => ok(q.result);
    t.onabort = () => no(t.error || q.error);
  });
};
let ROOT = null;
let saveT = 0,
  dir = null,
  known = new Map(),
  dirty = false,
  clash = false;
const toURL = b =>
  new Promise(r => {
    const x = new FileReader();
    x.onload = () => r(x.result);
    x.readAsDataURL(b);
  });
const MIME = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };
const bytes = u => Uint8Array.from(atob(u.split(',')[1]), c => c.charCodeAt(0));
async function readDir(h) {
  const m = new Map();
  for (const n of ['project.json', 'types.csv'])
    try {
      m.set(n, await (await (await h.getFileHandle(n)).getFile()).text());
    } catch (e) {}
  for (const d of ['plan', 'refs']) {
    let s;
    try {
      s = await h.getDirectoryHandle(d);
    } catch (e) {
      continue;
    }
    for await (const [n, x] of s.entries())
      if (x.kind === 'file') {
        const e = n.split('.').pop().toLowerCase();
        if (d === 'refs' ? MIME[e] : e === 'svg') {
          const q = await x.getFile();
          m.set(d + '/' + n, d === 'refs' ? await toURL(new Blob([q], { type: MIME[e] })) : await q.text());
        }
      }
  }
  return m;
}
async function seat_(h, p, create) {
  const a = p.split('/'),
    n = a.pop();
  for (const d of a) h = await h.getDirectoryHandle(d, { create });
  return [h, n];
}

addEventListener('focus', () => refresh().catch(() => {}));
async function give(name, data) {
  const d = window.claude?.use ? await window.claude.use('downloads') : null;
  try {
    if (d) return await d.save({ filename: name, data });
    if (window.claude?.use) return say('Downloads unavailable.');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(data instanceof Blob ? data : new Blob([data]));
    a.download = name;
    a.click();
  } catch (e) {
    say('Download not saved.');
  }
}
async function zip() {
  const z = new JSZip();
  for (const [p, v] of files()) z.file(slug(D.name) + '/' + p, p.startsWith('refs/') ? bytes(v) : v);
  return z.generateAsync({ type: 'blob' });
}
