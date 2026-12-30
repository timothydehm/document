// Where add-ons run: a worker inside a sealed frame, with no internet, no files and no way to reach the page. They are asked questions and give answers, and that is all
const SEAL = "default-src 'none'; script-src 'unsafe-inline' blob:; worker-src blob:",
  // what each add-on's worker starts with, on one line so that the lines of its file keep their numbers
  WORKER_ = `let addon_=null;const addon=d=>{if(addon_)throw Error('addon() is called twice.');addon_=d};self.addEventListener('message',e=>{const[n,op,i,ask]=e.data;try{if(!addon_)throw Error('The file never calls addon({ ... }).');const r=op==='what'?addon_:addon_.commands[i].draw(ask);if(r&&typeof r.then==='function')throw Error('draw() has to answer at once, not later.');postMessage([n,1,JSON.stringify(r===undefined?null:r)])}catch(x){postMessage([n,0,String(x&&x.message||x)])}});`,
  // the frame only passes notes between the page and the workers
  FRAME_ = `const W=new Map(),end=i=>{const w=W.get(i);if(w)w.terminate();W.delete(i)};onmessage=e=>{const[id,op,x]=e.data;if(op==='end')return end(id);if(op==='new'){end(id);const w=new Worker(URL.createObjectURL(new Blob([x],{type:'text/javascript'})));W.set(id,w);w.onmessage=v=>parent.postMessage([id,v.data],'*');w.onerror=v=>{v.preventDefault();parent.postMessage([id,['bad',0,(v.message||'It does not run.').replace(/^Uncaught /,'')+(v.lineno>1?' (line '+(v.lineno-1)+')':'')]],'*')};return}const w=W.get(id);if(w)w.postMessage(x)};parent.postMessage(['ready'],'*')`,
  ASKED = new Map();
let SEALED = null,
  askN = 0;
const sealed = () =>
  (SEALED ||= new Promise((ok, no) => {
    const f = E('iframe', { hidden: true, title: 'Add-ons' }),
      t = setTimeout(() => {
        SEALED = null;
        f.remove();
        no(Error('Add-ons can’t run in this browser.'));
      }, 4000);
    f.setAttribute('sandbox', 'allow-scripts');
    f.srcdoc =
      `<!doctype html><meta http-equiv="Content-Security-Policy" content="${SEAL}"><script>${FRAME_}</` + `script>`;
    addEventListener('message', e => {
      if (e.source !== f.contentWindow || !Array.isArray(e.data)) return;
      const [id, m] = e.data;
      if (id === 'ready') {
        clearTimeout(t);
        return ok(f.contentWindow);
      }
      if (!Array.isArray(m)) return;
      const [n, good, x] = m;
      // a file that doesn't run answers everything asked of it
      [...ASKED].forEach(([k, q]) => {
        if (q.id !== id || (n !== 'bad' && k !== n)) return;
        ASKED.delete(k);
        clearTimeout(q.t);
        if (!good) return q.no(Error(String(x).slice(0, 200)));
        try {
          q.ok(JSON.parse(x));
        } catch (y) {
          q.no(Error('It gave an answer that can’t be read.'));
        }
      });
    });
    document.body.append(f);
  }));
async function startAddon(id, src) {
  (await sealed()).postMessage([id, 'new', WORKER_ + '\n' + src], '*');
}
async function endAddon(id) {
  if (SEALED) (await sealed()).postMessage([id, 'end'], '*');
}
// one that takes too long is stopped, whatever it is doing
async function askAddon(id, op, i, ask) {
  const w = await sealed();
  return new Promise((ok, no) => {
    const n = ++askN,
      t = setTimeout(
        () => {
          ASKED.delete(n);
          w.postMessage([id, 'end'], '*');
          no(Object.assign(Error('It took too long and was stopped.'), { slow: true }));
        },
        op === 'what' ? 3000 : 1000
      );
    ASKED.set(n, { id, ok, no, t });
    w.postMessage([id, 'ask', [n, op, i, ask]], '*');
  });
}
