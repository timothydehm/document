// Match: click the thing these should be the same as
const okMatch = o =>
    !!o && o.type !== undefined && !isF(o) && !isG(o) && !isSk(ty(o.type)) && ty(o.type).plan !== 'base',
  // whether one can turn into the kind the other is
  fitsMatch = (o, s) => o !== s && (o.k !== 'point' || ty(s.type).kind === 'point'),
  matchName = o => (isET(o) ? cap1(o.sp || 'existing tree') : ty(o.type).name),
  toMatch = () => (T.ids || []).map(byId).filter(Boolean);
function startMatch() {
  if (onDetail() || ds) return say('Things are matched on a plan.');
  const ids = tellOf().map(o => o.id);
  setTool('match', { ids });
  say(ids.length ? 'Click what it should be the same as.' : 'Click the one to copy from.');
}
/* the same kind, size and finish as s. Where it is, its shape and its own note stay */
function matchTo(l, s) {
  l = l.filter(o => fitsMatch(o, s));
  if (!l.length) return 0;
  const ids = l.map(o => o.id);
  commit(() => {
    const was = new Set(l.map(o => o.type)),
      t = ty(s.type),
      old = l.filter(isET),
      rest = l.filter(o => !isET(o));
    // a tree that was already there takes the species. How big it is was measured
    if (old.length) nameTrees(old, isET(s) ? s.sp || 'Tree' : t.name);
    if (old.length && !isET(s) && t.botanical) old.forEach(o => (o.bot = t.botanical));
    if (isET(s)) return rest.length ? beIt(rest, s.sp || 'Tree') : undefined;
    rest.forEach(o => {
      if (o.type !== t.id && become(o, t, isBand(s) ? wide(s) * 12 : 0) === false) return;
      ['w', 'h', 'fin', 'ring', 'pen'].forEach(k => {
        if (k === 'h' && o.k !== 'point') return;
        if (s[k] === undefined) delete o[k];
        else o[k] = s[k];
      });
      delete o.fins;
    });
    memo = new Map();
    putAway(was);
  });
  sel = new Set(ids.filter(byId));
  say((l.length > 1 ? l.length + ' are ' : 'Now ') + matchName(byId(ids[0]) || s).toLowerCase() + '.');
  return l.length;
}
function matchClick(p) {
  const o = pick(p),
    l = toMatch(),
    s = T.src && byId(T.src);
  if (!okMatch(o)) return say('Nothing to match there.');
  if (l.length) {
    if (!l.some(x => fitsMatch(x, o)))
      return say(l.includes(o) ? 'Click a different one.' : "It can't be the same as that.");
    matchTo(l, o);
    const keep = new Set(sel),
      m = $('#hint').textContent;
    setTool('select');
    sel = keep;
    opts();
    over();
    panel();
    return say(m);
  }
  if (!s) {
    T.src = o.id;
    over();
    return say(matchName(o) + '. Now click what should be the same. Esc to finish.');
  }
  if (!fitsMatch(o, s)) return say(o === s ? 'Click a different one.' : "It can't be the same as that.");
  matchTo([o], s);
  sel.clear();
  over();
}
// what is changing, and what it would match
function ghostMatch() {
  const o = inWin(S(cur)) && pick(RAW),
    s = T.src && byId(T.src),
    l = toMatch(),
    ok = okMatch(o) && (l.length ? l.some(x => fitsMatch(x, o)) : !s || fitsMatch(o, s));
  return (
    [...l, s].filter(Boolean).map(litUp).join('') +
    (ok ? litUp(o) + tag_(S(RAW), s ? 'Make it ' + matchName(s).toLowerCase() : matchName(o)) : '')
  );
}
