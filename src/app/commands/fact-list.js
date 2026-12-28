// The list under "/": every fact about what is selected, opened and filled in with the arrows and Enter. "//" selects what is like it
/* what the box is showing. view: 'list' of facts, 'edit' for one of them, or 'like'. at: the row it was left on.
   key, raw: the fact being filled in, and what it said. picks: the likenesses that were ticked. from: what was selected before "//" */
let SAY = { view: 'list', at: 0 };
const byKind = l => {
    const m = new Map();
    l.forEach(o => m.set(o.type, [...(m.get(o.type) || []), o]));
    return [...m.values()];
  },
  // the facts everything selected has
  toSay = l => {
    const g = byKind(l).map(k => colsFor(rowOf(k)));
    return g.length ? g[0].filter(c => g.every(x => x.some(y => y.k === c.k))) : [];
  },
  // how wide or tall each one is comes before what its kind says
  valueOf = (c, l) => {
    const t = ty(l[0].type);
    if (c.k === 'name' && isSk(t)) return '';
    if (c.k === 'note' && l.length === 1 && l[0].say) return l[0].say;
    if (c.k === 'width' && !thin_(t)) {
      const w = l.map(wide);
      return w.every(x => Math.abs(x - w[0]) < 0.001) ? ftS(w[0]) : 'Mixed';
    }
    return String(c.get(rowOf(l)) || '');
  },
  factNow = (k, l) => {
    const v = byKind(l).map(g =>
      valueOf(
        colsFor(rowOf(g)).find(c => c.k === k),
        g
      )
    );
    return v.every(x => x === v[0]) ? v[0] : 'Mixed';
  },
  factName = c => (c.k === 'name' ? 'What it is' : c.h),
  factRows = l =>
    toSay(l).map((c, i) => ({ t: factName(c), h: factNow(c.k, l) || '\u2014', go: () => openFact(c.k, i), stay: 1 }));
// one fact, with what it says now ready to type over. v: a first letter already typed
function openFact(k, at = SAY.at, v) {
  const l = tellOf(),
    c = toSay(l).find(c => c.k === k),
    now = c && factNow(k, l),
    raw =
      now === 'Mixed' ? '' : c.raw && byKind(l).length === 1 && k !== 'width' ? String(c.raw(rowOf(l)) || '') : now;
  if (!c) return;
  SAY = { ...SAY, view: 'edit', key: k, at, raw };
  bar.value = v ?? raw;
  if (v === undefined) bar.select();
  listSug();
}
function backToFacts() {
  if (!tellOf().length) return closeFacts();
  SAY = { ...SAY, view: 'list' };
  bar.value = '';
  if (document.activeElement !== bar) bar.focus();
  listSug();
}
function closeFacts() {
  SAYING = false;
  SAY = { view: 'list', at: 0 };
  bar.value = '';
  bar.blur();
  listSug(false);
  over();
}
// the same change for everything selected, each kind of thing by its own rules, and nothing else of its kind
function putFact(k, v) {
  const ids = tellOf().map(o => o.id),
    n = edits;
  commit(() =>
    byKind(ids.map(byId)).forEach(l => {
      const c = colsFor(rowOf(l)).find(c => c.k === k);
      if (!v && k === 'finish') return l.forEach(o => delete o.fin);
      if (c) setFact(l, c, v, false);
    })
  );
  sel = new Set(ids.filter(byId));
  if (edits === n) return;
  const c = toSay(tellOf()).find(c => c.k === k);
  opts();
  over();
  panel();
  if (c) say(factName(c) + ': ' + (factNow(k, tellOf()) || 'none') + '.');
}
// what can be put in the fact that is open: its choices, or what was typed
function fillRows(l, q) {
  const k = SAY.key,
    c = toSay(l).find(c => c.k === k),
    v = q.trim(),
    same = v === SAY.raw,
    low = v.toLowerCase(),
    who = l.length > 1 ? 'all ' + l.length : '';
  if (!c) return [];
  if (k === 'name') return same ? [] : describe(l, v).filter(s => /^Make it /.test(s.t));
  const list = (c.list ? c.list(rowOf(l)) : []).map(o => ({
    t: o,
    h: sameF(o, factNow(k, l)) ? 'now' : '',
    go: () => putFact(k, o)
  }));
  if (same) return list;
  if (!v) return [{ t: 'Leave it blank', h: who, go: () => putFact(k, '') }];
  const starts = list.filter(o => o.t.toLowerCase().startsWith(low)),
    holds = list.filter(o => !starts.includes(o) && hits(o.t.toLowerCase().split(/[\s,]+/), low)),
    only = ['pattern', 'tone', 'count'].includes(k),
    typed_ = { t: (k === 'price' && !/^\$/.test(v) ? '$' : '') + v, h: who, go: () => putFact(k, v) };
  return [...starts, ...(only || starts.some(o => sameF(o.t, v)) ? [] : [typed_]), ...holds];
}
/* ---------- like it ---------- */
/* the ways things can be alike. of: what a thing is in that way, or nothing. t: how to say it */
const LIKE = [
    { of: o => o.type, t: v => ty(v).name },
    { of: o => (blank_(o) ? 1 : ''), t: () => 'No name yet' },
    { of: o => (PLANTS.includes(ty(o.type).look) ? ty(o.type).look : ''), t: v => 'All ' + v + 's' },
    { of: o => (PLANTS.includes(ty(o.type).look) ? 1 : ''), t: () => 'All plants' },
    { of: o => (isPlant(o) ? ftS(wide(o)) : ''), t: v => v + ' wide' },
    { of: o => (isPlant(o) ? ty(o.type).size : ''), t: v => 'Size: ' + v },
    { of: o => (isPlant(o) ? '' : madeOf(ty(o.type))), t: v => 'Made of ' + v.toLowerCase() },
    { of: o => factOf(o, 'finish'), t: v => 'Finish: ' + v.toLowerCase() },
    { of: o => (isPlant(o) ? '' : factOf(o, 'pattern')), t: v => 'Pattern: ' + v.toLowerCase() },
    { of: o => (isPlant(o) ? '' : ty(o.type).group), t: v => 'All ' + v.toLowerCase() },
    { of: o => (hasPrice(o) ? '' : 1), t: () => 'No price yet' },
    { of: o => (o.in ? 1 : 2), t: v => (v === 1 ? 'New' : 'Existing') },
    {
      of: o => (D.sites.length > 1 ? parOf(o) : ''),
      t: v => 'On ' + ((D.sites.find(s => s.id === v) || {}).name || 'this lot')
    }
  ],
  factOf = (o, k) => {
    const c = colsFor(rowOf([o])).find(c => c.k === k),
      v = c ? valueOf(c, [o]) : '';
    return v === 'None' ? '' : v;
  },
  hasPrice = o => ty(o.type).unit_cost > 0,
  // what can be selected on this sheet
  poolOf = () =>
    here().filter(o => o.type !== undefined && o.id >= 0 && !o.only && !isF(o) && !isG(o) && !unseen(o) && !held_(o));
function likeOf(l) {
  const pool = poolOf(),
    ids = new Set(l.map(o => o.id)),
    seen = new Set();
  return LIKE.flatMap((k, i) => {
    const v = k.of(l[0]);
    if (!v || !l.every(o => k.of(o) === v)) return [];
    const m = pool.filter(o => ids.has(o.id) || k.of(o) === v).map(o => o.id),
      s = m.join();
    // one that adds nothing, or is the same things as another
    if (m.length <= l.length || seen.has(s)) return [];
    seen.add(s);
    return [{ i, t: k.t(v), ids: m }];
  });
}
// the things a row would select, along with what was ticked
const likeIds = r => {
    const on = SAY.like.filter(x => SAY.picks.has(x.i) || x === r);
    return on.length ? on[0].ids.filter(id => on.every(x => x.ids.includes(id))) : [];
  },
  likeRows = q =>
    SAY.like
      .filter(r => !q || r.t.toLowerCase().includes(q.trim().toLowerCase()))
      .map(r => ({
        t: (SAY.picks.has(r.i) ? '\u2713 ' : '') + r.t,
        h: String(likeIds(r).length),
        like: r,
        stay: 1,
        go: () => pickLike(r)
      })),
  // what lights up in the drawing
  likeLit = () => (SAYING && SAY.view === 'like' && sug[si] && sug[si].like ? likeIds(sug[si].like) : []);
function openLike(from = tellOf().map(o => o.id)) {
  const l = from.map(byId).filter(Boolean);
  if (!l.length) return;
  SAY = { view: 'like', at: 0, picks: new Set(), from, like: likeOf(l) };
  bar.value = '';
  listSug();
  over();
}
function pickLike(r) {
  const l = likeIds(r).map(byId).filter(Boolean),
    { from } = SAY;
  if (!l.length) return;
  SAY = { view: 'list', at: 0, from };
  choose(l, l.length + ' selected.');
  backToFacts();
}
/* ---------- in the box ---------- */
const factSug = (l, q) =>
  SAY.view === 'like' ? likeRows(q) : SAY.view === 'edit' ? fillRows(l, q) : q.trim() ? describe(l, q) : factRows(l);
// the line over the list
function factHead() {
  const l = tellOf();
  if (!SAYING || !l.length) return '';
  if (SAY.view === 'like')
    return SAY.like.length ? 'Select. Space to combine.' : 'Nothing else like it on this sheet.';
  if (SAY.view === 'edit')
    return sug.length
      ? ''
      : bar.value.trim() === SAY.raw || !bar.value.trim()
        ? 'Type it, then Enter.'
        : 'Keep typing.';
  if (bar.value.trim()) return '';
  if (l.length > 1) return l.length + ' selected. / again for more like them.';
  const n = poolOf().filter(o => o.type === l[0].type).length;
  return (n > 1 ? 'This one of ' + n + '. ' : '') + '/ again for more like it.';
}
// typing in the box. true: it was taken care of
function factInput() {
  const v = bar.value;
  if (SAY.view === 'list' && v[0] === '/') {
    openLike();
    return true;
  }
  // a letter with a fact picked out goes into that fact
  if (SAY.view === 'list' && v.length === 1 && si > 0 && SAY.blank) {
    const c = toSay(tellOf())[si];
    if (c) {
      openFact(c.k, si, v);
      return true;
    }
  }
  if (SAY.view === 'like' && v[0] === '/') bar.value = v.slice(1);
  return false;
}
function factKey(e) {
  const k = e.key,
    v = bar.value,
    go = () => {
      e.preventDefault();
      return true;
    },
    start = !bar.selectionStart && !bar.selectionEnd;
  // undo what was just filled in, and stay in the list
  if (SAY.view === 'list' && !v && (e.ctrlKey || e.metaKey) && k.toLowerCase() === 'z') {
    e.shiftKey ? hist(redo, undo) : hist(undo, redo);
    backToFacts();
    return go();
  }
  if (SAY.view === 'like') {
    if (k === ' ' && !v && sug[si]) {
      const { i } = sug[si].like;
      SAY.at = si;
      SAY.picks.has(i) ? SAY.picks.delete(i) : SAY.picks.add(i);
      listSug();
      over();
      return go();
    }
    if (k === 'Escape' || (k === 'ArrowLeft' && start)) {
      choose(SAY.from.map(byId).filter(Boolean), '');
      SAY = { view: 'list', at: 0 };
      backToFacts();
      over();
      return go();
    }
    if ((k === 'Enter' || (k === 'ArrowRight' && !v)) && sug[si]) {
      runSug(sug[si]);
      return go();
    }
    return k === 'Enter' ? go() : false;
  }
  if (SAY.view === 'edit') {
    if (
      k === 'Escape' ||
      (k === 'ArrowLeft' && (start || (v === SAY.raw && bar.selectionEnd > bar.selectionStart)))
    ) {
      backToFacts();
      return go();
    }
    if (k === 'Enter') {
      if (sug[si] && (v.trim() !== SAY.raw || SAY.moved)) runSug(sug[si]);
      else if (v.trim() === SAY.raw) backToFacts();
      else say('Nothing matches \u201c' + v.trim() + '\u201d.');
      return go();
    }
    return false;
  }
  if (v) return false;
  if ((k === 'Enter' || k === 'ArrowRight') && sug[si]) {
    runSug(sug[si]);
    return go();
  }
  if (k === 'ArrowLeft' && SAY.from) {
    openLike(SAY.from);
    return go();
  }
  return false;
}
