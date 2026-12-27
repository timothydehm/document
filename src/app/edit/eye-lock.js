// The eye and the lock beside each row of the table: what is out of the way while you draw.
// Neither changes the sheets. What is hidden here still prints, and still counts
let PAPER_ = false; // the PDF is being made, so everything shows
const eyeKey = o => (isET(o) ? 'o:' + o.id : (o.in ? '' : 'x:') + o.type),
  marked = (l, o) =>
    !!l && l.length > 0 && o.type !== undefined && (l.includes(eyeKey(o)) || (!o.in && l.includes('*'))),
  eyeOff = o => !PAPER_ && !isG(o) && marked(D.eye, o),
  locked = o => marked(D.lock, o),
  // not drawn on the screen
  unseen = (o, q) => hidden(o, q) || eyeOff(o),
  // can't be picked or changed
  held_ = o => locked(o) || eyeOff(o),
  labUnseen = l => {
    if (!D.eye || !D.eye.length) return false;
    const q = (l.ids || [l.id]).map(byId).filter(o => o && o.type !== undefined);
    return q.length > 0 && q.every(eyeOff);
  };
// everything as it prints, whatever is hidden on the screen
function asPaper(fn) {
  PAPER_ = true;
  memo = new Map();
  try {
    return fn();
  } finally {
    PAPER_ = false;
    memo = new Map();
  }
}
const EYEN = { eye: ['hidden here. It still prints.', 'showing.'], lock: ['locked.', 'unlocked.'] };
function setMark(w, keys, on, name) {
  if (!keys.length) return;
  commit(() => {
    const l = (D[w] || []).filter(k => !keys.includes(k));
    if (on) l.push(...keys);
    if (l.length) D[w] = l;
    else delete D[w];
  });
  say(name + ' ' + EYEN[w][on ? 0 : 1]);
}
function markSel(w, s = '') {
  const t = s.trim() && findType(s.trim());
  if (t) return setMark(w, [t.id, 'x:' + t.id], true, t.name);
  const l = picked().filter(o => o.type !== undefined);
  if (!l.length) return say('Select something first.');
  const n = [...new Set(l.map(o => ty(o.type).name))];
  setMark(w, [...new Set(l.map(eyeKey))], true, n.length > 1 ? n.length + ' kinds of thing' : n[0]);
}
// something new is always there to see and to change
function unmark(o) {
  const k = eyeKey(o);
  ['eye', 'lock'].forEach(w => {
    if (!(D[w] || []).includes(k)) return;
    D[w] = D[w].filter(x => x !== k);
    if (!D[w].length) delete D[w];
  });
}
const EYE_ = {
  eye: 'M1.5 8S4 3.5 8 3.5 14.5 8 14.5 8 12 12.5 8 12.5 1.5 8 1.5 8ZM8 6a2 2 0 1 1 0 4 2 2 0 0 1 0-4Z',
  eyeOff: 'M1.5 8S4 3.5 8 3.5 14.5 8 14.5 8 12 12.5 8 12.5 1.5 8 1.5 8ZM2.5 13.5 13.5 2.5',
  lock: 'M3.5 7.5h9v6h-9ZM5.5 7.5V5a2.5 2.5 0 0 1 5 0v2.5',
  lockOff: 'M3.5 7.5h9v6h-9ZM5.5 7.5V4.5a2.5 2.5 0 0 1 4.8-1'
};
// the two icons left of a row. keys: what they act on
function eyeBtns(keys, name) {
  const b = (w, off_) => {
    const on = keys.length > 0 && keys.every(k => (D[w] || []).includes(k)),
      e = E('button', {
        type: 'button',
        className: 'ek' + (on ? ' on' : ''),
        ariaPressed: on,
        ariaLabel: (w === 'eye' ? 'Hide ' : 'Lock ') + name,
        title: w === 'eye' ? (on ? 'Show' : 'Hide here. It still prints') : on ? 'Unlock' : 'Lock'
      });
    e.innerHTML = `<svg viewBox="0 0 16 16"><path d="${EYE_[off_ ? w + 'Off' : w]}"/></svg>`;
    e.onclick = v => {
      v.stopPropagation();
      setMark(w, keys, !on, name);
    };
    return e;
  };
  const eOn = keys.every(k => (D.eye || []).includes(k)),
    lOn = keys.every(k => (D.lock || []).includes(k));
  return E('div', { className: 'eks' }, b('eye', eOn), b('lock', !lOn));
}
