// The keyboard. As in Rayon, a command starts the moment its letters are complete. Words still work, through the search bar
let keyMode = 'now',
  buf = '',
  bufT = 0,
  firedAt = 0;
try {
  keyMode = localStorage.getItem('trace-keys') || 'now';
} catch (e) {}
const NOT_HERE = {
  bb: 'Bucket',
  ac: 'Arc. While drawing a polyline, A turns arcs on',
  op: 'Opening',
  dv: 'Zone divider',
  pg: 'Polygon',
  ad: 'Angular dimension',
  aw: 'Arrow. DR draws a note with one',
  da: 'Diameter. RD labels a radius',
  tg: 'Tag. Plants tag themselves',
  al: 'Align',
  ap: 'Polar array',
  bo: 'Boolean. J joins, SU subtracts',
  br: 'Break. SP splits',
  ch: 'Chamfer',
  dd: 'Divide',
  x: 'Explode',
  sc: 'Scale. Everything here is drawn full size',
  cm: 'Comment',
  an: 'Annotate',
  aa: 'Area. Select a shape to see its size',
  cw: 'Camera view',
  pn: 'Sheet number. Sheets number themselves'
};
const codes_ = () => CM.filter(c => c.a).map(c => c.a);
// what has been typed so far shows at the pointer from the first letter, whether or not it turns out to be a shortcut
function showBuf() {
  bar.value = buf;
  seatBar();
  findE.classList.add('typing');
  listSug();
}
function dropBuf() {
  clearTimeout(bufT);
  buf = '';
  bar.value = '';
  if (!findE.classList.contains('typing')) return;
  findE.classList.remove('typing');
  if (document.activeElement !== bar) listSug(false);
}
// from here on it is a word, not a shortcut
function toBar(v = buf) {
  dropBuf();
  bar.value = v;
  bar.focus();
  listSug();
}
function fire(v) {
  dropBuf();
  firedAt = performance.now();
  FIRED = T.k === 'select' && !dr.length && v.length < 3 ? v : '';
  FROM = [edits, ap].join();
  if (canMode(v)) {
    modeKey(v);
    return;
  }
  const c = CM.find(c => c.a === v),
    t = !c && byKey(v);
  if (c && NEEDS.includes(v) && !(v === 'ed' && one() && one().type !== undefined)) {
    return toBar(v + ' ');
  }
  if (dr.length) {
    finish(false);
    dr = [];
  }
  runSug({ go: c ? () => c.run(v === 'ed' ? ty(one().type).name : '') : () => drawT(t) });
}
let FIRED = '',
  FROM = ''; // a word typed slowly: the first two letters ran a command, so take it back and keep the word
const slow_ = k => {
  if (
    !FIRED ||
    performance.now() - firedAt > 700 ||
    !/[a-z]/.test(k) ||
    [edits, ap].join() !== FROM ||
    dr.length ||
    (canMode(k) && performance.now() - firedAt > 450)
  )
    return false;
  const v = FIRED;
  FIRED = '';
  esc_();
  toBar(v + k);
  return true;
};
function keyIn(ch) {
  clearTimeout(bufT);
  buf += ch;
  const l = codes_(),
    hit = l.includes(buf) || canMode(buf),
    more = l.some(x => x.length > buf.length && x.startsWith(buf));
  if (hit && (dr.length || (canMode(buf) && buf.length === 1)) && !more) return fire(buf);
  showBuf();
  if (hit) {
    const v = buf;
    bufT = setTimeout(() => fire(v), more ? (v.length === 1 ? 600 : 340) : 260);
    return;
  }
  if (more) {
    if (!/^\d+$/.test(buf)) bufT = setTimeout(toBar, 900);
    return;
  }
  if (NOT_HERE[buf]) {
    bufT = setTimeout(() => {
      const v = buf;
      dropBuf();
      say('Not available: ' + NOT_HERE[v] + '.');
    }, 800);
    return;
  }
  if (/^\d+$/.test(buf)) return;
  if (Object.keys(NOT_HERE).some(x => x.startsWith(buf))) {
    bufT = setTimeout(toBar, 900);
    return;
  }
  toBar();
}
function setKeys(m) {
  keyMode = m;
  try {
    localStorage.setItem('trace-keys', m);
  } catch (e) {}
}
// while a tool is going: A switches its mode, S the side of a wall, L once or keep going
const canMode = k => {
  if (T.k === 'select' || (T.k === 'draw' && !T.par && ty(opt.type).kind === 'point')) return false;
  const t = ty(opt.type);
  return k === 'l'
    ? ['draw', 'dim', 'radius'].includes(T.k)
    : k === 'a'
      ? ['text', 'dim', 'radius', 'draw'].includes(T.k)
      : k === 's'
        ? T.k === 'draw' && t.kind === 'line' && t.width_ft > 0
        : false;
};
function modeKey(k) {
  if (T.k === 'select' || (T.k === 'draw' && ty(opt.type).kind === 'point' && !T.par)) return false;
  if (k === 'l' && ['draw', 'dim', 'radius'].includes(T.k)) {
    setLoop(!LOOPS[loopOf()]);
    say(LOOPS[loopOf()] ? 'Repeat.' : 'Once.');
    return true;
  }
  if (k === 'a' && T.k === 'text') {
    const m = opt.cloud ? 0 : opt.arrow ? 2 : 1;
    opt.arrow = m === 1;
    opt.cloud = m === 2;
    dr = [];
    opts();
    over();
    say(['Note: text.', 'Note: arrow.', 'Note: cloud.'][m]);
    return true;
  }
  if (k === 'a' && (T.k === 'dim' || T.k === 'radius')) {
    setTool(T.k === 'dim' ? 'radius' : 'dim');
    return true;
  }
  if (T.k !== 'draw') return false;
  if (k === 'a' && (dr.length || kindNow() === 'line')) {
    arcOn = !arcOn;
    opts();
    over();
    say(arcOn ? 'Arc.' : 'Straight.');
    return true;
  }
  if (k === 'a' && kindNow() === 'area') {
    opt.shape = T.par
      ? { path: 'box', box: 'circle', circle: 'path' }[opt.shape] || 'path'
      : {
          path: 'box',
          box: 'circle',
          circle: 'curve',
          curve: 'free',
          free: 'tilt',
          tilt: (D.guides || []).length ? 'cell' : 'path',
          cell: 'path'
        }[opt.shape];
    SH.set(opt.type, opt.shape);
    opts();
    over();
    say(
      {
        path: 'Outline.',
        box: 'Box.',
        circle: 'Circle.',
        curve: 'Curve through points.',
        free: 'Freehand.',
        tilt: 'Angled box.',
        cell: 'Between guides.'
      }[opt.shape]
    );
    return true;
  }
  if (k === 's' && ty(opt.type).width_ft && ty(opt.type).kind === 'line') {
    opt.al = opt.al === -1 ? 0 : opt.al === 1 ? -1 : 1;
    opts();
    over();
    say('Wall ' + { '-1': 'left of', 0: 'centered on', 1: 'right of' }[opt.al] + ' line.');
    return true;
  }
  return false;
}
function doneMain() {
  if (T.k === 'trim' && !T.cut) {
    T.cut = 'all';
    opts();
    over();
    return say('Pick parts to trim.');
  }
  if (dr.length) return ['rotate', 'move', 'copy', 'mirror'].includes(T.k) ? undefined : finish(false);
  if (T.k !== 'select') return setTool('select');
  if (!ds && one() && isD(one()) && (one().on === ap || one().t === 'view')) return goIn(one());
  if (last) last.go();
}
function esc_() {
  ROWAT = null;
  if (D.edit && T.k === 'select' && !sel.size && !dr.length) return doneEdit();
  if (dr.length && !T.chain && !T.one) {
    dr = [];
    opts();
    return over();
  }
  if (T.k === 'select' && !sel.size && !lk && !bend) {
    if (lvOn()) return setLive(null);
    if (ds) return goOut();
    if (offPage()) return jump(ap);
  }
  sel.clear();
  bend = false;
  setTool('select');
}
addEventListener('keydown', e => {
  if (!$('#home').hidden) {
    if (e.key === 'Escape') home(false);
    return;
  }
  if (e.key === 'Shift') {
    shift = true;
    return;
  }
  if (e.key === 'Alt') return;
  if (e.key === 'Control' || e.key === 'Meta') free_ = true;
  if (
    e.key === 'Tab' &&
    !e.shiftKey &&
    !e.ctrlKey &&
    !e.altKey &&
    !e.metaKey &&
    !$('#adds') &&
    !e.target.matches?.('input,select,textarea,button:focus-visible')
  ) {
    e.preventDefault();
    if (!e.repeat) lastSheet();
    return;
  }
  if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
  const k = e.key.toLowerCase();
  if (e.ctrlKey || e.metaKey) {
    if (k === 'z') {
      e.preventDefault();
      const go = () => (e.shiftKey ? hist(redo, undo) : hist(undo, redo));
      adjDone();
      T.k === 'adjust' ? stay(go) : go();
    }
    if (k === 'y') {
      e.preventDefault();
      hist(redo, undo);
    }
    if (k === 'b') {
      e.preventDefault();
      return e.shiftKey ? breakApart() : makeBlock();
    }
    if (k === 'u') {
      e.preventDefault();
      return makeUnique();
    }
    if (k === 'e' && D.edit) {
      e.preventDefault();
      return doneEdit();
    }
    if (k === 'e' && isBlock(one())) {
      e.preventDefault();
      return editBlock(one());
    }
    if (k === 'e' && one() && one().type !== undefined) {
      e.preventDefault();
      return CM.find(c => c.n === 'Edit').run(ty(one().type).name);
    }
    if (k === 'k') {
      e.preventDefault();
      bar.focus();
    }
    if (k === 'p') {
      e.preventDefault();
      openPrint(true);
    }
    if (k === 'a') {
      e.preventDefault();
      if (e.shiftKey) {
        const h = new Set(here().map(o => o.id));
        sel = new Set([...h].filter(i => !sel.has(i)));
        over();
        panel();
        return;
      }
      CM.find(c => c.n === 'Select all').run('');
    }
    const l = picked().filter(o => !isF(o) && o.k !== 'site');
    if (k === 'c' && l.length) {
      clipb = JSON.stringify(l);
      say(l.length + ' copied.');
    }
    if (k === 'v') PASTE_ = setTimeout(paste, 30);
    if (k === 'd') {
      e.preventDefault();
      if (l.length) commit(() => (sel = new Set(l.map(o => shiftItem(dupe(o), AS.I(ds ? [2, 2] : [24, 24])).id))));
    }
    return;
  }
  if (T.k === 'adjust' && !buf && adjKey(k, e.shiftKey)) return e.preventDefault();
  const ar_ = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] }[k];
  if (ar_ && dr.length && T.k !== 'select') {
    e.preventDefault();
    const same = T.dir && T.dir.join() === ar_.join();
    T.dir = same ? null : ar_;
    if (T.dir) cur = V.add(xy(dr[dr.length - 1]), AX.I(ar_), Math.max(60 / Z, dist(dr[dr.length - 1], cur)));
    snapAt = T.dir ? 'locked' : null;
    say(T.dir ? 'Locked ' + k.slice(5) + '.' : 'Unlocked.');
    return over();
  }
  if (buf && (k === 'arrowdown' || k === 'arrowup')) {
    e.preventDefault();
    toBar();
    return bar.onkeydown(e);
  }
  if (ar_ && T.k === 'select') {
    if (nudge(...ar_, e.shiftKey)) e.preventDefault();
    else if (ar_[1] && opened('L') && !sel.size && !lk) {
      e.preventDefault();
      nextSheet(ar_[1]);
    }
    return;
  }
  if (k === 'pageup' || k === 'pagedown') {
    e.preventDefault();
    return nextSheet(k === 'pageup' ? -1 : 1);
  }
  if (k === 'escape') {
    if (toolsOn()) return toolDrawer(false);
    if (buf) return dropBuf();
    return esc_();
  }
  if ((k === 'enter' || k === ' ') && e.target.tagName !== 'BUTTON') {
    e.preventDefault();
    if (buf) {
      const v = buf,
        g = /^\d+$/.test(v) && sheets()[+v - 1],
        // Enter takes the first of the list, once the arrows have been used
        s = si && sug[si];
      dropBuf();
      if (s) return runSug(s);
      if (codes_().includes(v) || canMode(v) || byKey(v)) return fire(v);
      if (g) return goPage(g);
      return toBar(v + (k === ' ' ? ' ' : ''));
    }
    if (k === ' ' && performance.now() - firedAt < 450) return;
    if (k === 'enter' && T.k === 'select' && ROWAT && !tabE.hidden && ROWAT.id === (heldO() || {}).id) {
      const { id } = ROWAT;
      ROWAT = null;
      return openCell('', id, 'name');
    }
    if (
      k === 'enter' &&
      T.k === 'select' &&
      !phone() &&
      (sel.size || lk || lvOn() || gsOn()) &&
      !(!ds && one() && isD(one()) && (one().on === ap || one().t === 'view'))
    ) {
      const l = barFields();
      if (l.length) return toField(l[0]);
    }
    return done_();
  }
  if (k === 'delete' || k === 'backspace') {
    e.preventDefault();
    // while a command is being typed it takes back a letter, never what is selected
    if (buf) {
      const v = buf.slice(0, -1);
      return v ? toBar(v) : dropBuf();
    }
    return del();
  }
  if (T.k === 'draw' && dr.length > 1 && k === 'c') return finish(true);
  if (e.key === '[' || e.key === ']') {
    e.preventDefault();
    return drawer(e.key === '[' ? 'L' : 'R');
  }
  if ((e.key === '{' || e.key === '}') && sel.size) {
    e.preventDefault();
    return runCmd(e.key === '}' ? 'Bring above' : 'Send below');
  }
  if (e.key === '?') {
    e.preventDefault();
    return toolDrawer();
  }
  if (k === '/') {
    e.preventDefault();
    return tellOf().length ? sayIt(buf) : bar.focus();
  }
  if (e.key.length !== 1 || e.altKey) return;
  // with the tools pulled down, letters look for one
  if (toolsOn() && !e.shiftKey && k !== ' ') return bar.focus();
  if (e.shiftKey && 'ozrfpatx'.includes(k) && !(k === 'x' && buf)) {
    e.preventDefault();
    if (k === 'x') return flipAxis();
    if (k === 'a') return airGo();
    if (k === 't') return toRow();
    if (k === 'o') {
      ortho = !ortho;
      return say(ortho ? 'Ortho on.' : 'Ortho off.');
    }
    if (k === 'p') {
      noSnap = !noSnap;
      return say(noSnap ? 'Snapping off.' : 'Snapping on.');
    }
    if (k === 'z') {
      const l = picked();
      // the page first. Once it fills the window, what is selected
      if (!l.length || !isFit()) return jump('all');
      const b = bbox(l.flatMap(o => corners(bounds(o)).map(isF(o) ? xy : AS.out))),
        m = 0.5 * D.scale;
      return fitTo([b[0] - m, b[1] - m, b[2] + m, b[3] + m]);
    }
    if (k === 'r') return CM.find(c => c.n === 'Rotate').run('90');
    const l = need();
    if (!l.length) return;
    const b = bbox(l.flatMap(o => corners(bounds(o)).map(AX.R))),
      x = (b[0] + b[2]) / 2;
    return commit(() =>
      carry(l).forEach(o =>
        mapItem(
          o,
          p => {
            const q = AX.R(p);
            return AX.I([2 * x - q[0], q[1]]);
          },
          true
        )
      )
    );
  }
  if (!buf && slow_(k)) {
    e.preventDefault();
    return;
  }
  if (!buf && dr.length && modeKey(k)) {
    e.preventDefault();
    return;
  }
  if (
    keyMode !== 'now' ||
    (T.k !== 'select' && !/[a-z]/.test(k) && !buf) ||
    (k === 'r' && dr.length && T.k === 'draw') ||
    !/[a-z0-9]/.test(k)
  ) {
    dropBuf();
    return bar.focus();
  }
  if (buf && /\d/.test(k) && codes_().includes(buf) && !codes_().some(x => x.startsWith(buf + k))) {
    fire(buf);
    if (T.k !== 'select') return bar.focus();
  }
  e.preventDefault();
  keyIn(k);
});
addEventListener('blur', () => {
  shift = free_ = false;
});
addEventListener('keyup', e => {
  if (e.key === 'Shift') shift = false;
  if (e.key === 'Control' || e.key === 'Meta') free_ = false;
});
addEventListener('resize', () => {
  strip();
  panel();
  render();
});

// typing follows the hand
const seatBar = () => {
  if (COARSE || !PTR) return;
  if (atTop()) {
    findE.classList.remove('up');
    findE.style.left = stE.style.getPropertyValue('--tl');
    findE.style.top = '0px';
    return;
  }
  const r = stE.getBoundingClientRect(),
    up = PTR[1] + 288 > r.height;
  findE.classList.toggle('up', up);
  findE.style.left = Math.max(8, Math.min(r.width - 262, PTR[0] + 16)) + 'px';
  findE.style.top = Math.min(r.height - 40, up ? PTR[1] - 40 : PTR[1] + 18) + 'px';
};
stE.addEventListener(
  'pointermove',
  e => {
    const r = stE.getBoundingClientRect();
    PTR = [e.clientX - r.left, e.clientY - r.top];
    if (document.activeElement !== bar || $('#sug').hidden) seatBar();
  },
  true
);
bar.addEventListener('focus', () => {
  if (!PTR) {
    const r = stE.getBoundingClientRect();
    PTR = [r.width / 2, r.height / 2];
  }
  seatBar();
});
seatBar();
cv.addEventListener(
  'pointerdown',
  () => {
    if (printing) openPrint(false);
  },
  true
);
addEventListener(
  'keydown',
  e => {
    if (e.key === 'Escape') FIRED = '';
    if (e.key === 'Escape' && printing) openPrint(false);
  },
  true
);
