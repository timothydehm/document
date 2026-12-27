// The frame around the page: its containers and the top bar
const mainE = $('#main'),
  stE = $('#stage'),
  selE = E('div', { id: 'selbar', hidden: true }),
  printE = E('div', { id: 'print', hidden: true }),
  findE = $('#find'),
  bar = $('#bar'),
  pagesE = $('#pages'),
  BAR = 30;
const mk_ = (t, id) => {
  const e = E(t);
  e.id = id;
  stE.append(e);
  return e;
};
const barE = mk_('div', 'desk');
{
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.id = 'lead';
  stE.append(s);
}
stE.append(selE, printE, findE, $('#hint'));
mainE.classList.toggle('touch', COARSE);
bar.placeholder = 'Type a command';
let PTR = null,
  NW = 176,
  dragging_ = false;
const usd = n => '$' + Math.round(n).toLocaleString(),
  heldO = () => (lk && labelOwner()) || picked()[0] || null;
const pageBox = () => {
  const b = sBox(page()),
    a = Sw(b),
    c = Sw([b[2], b[3]]);
  return [a[0], a[1], c[0], c[1]];
};
const box_ = o => {
  if (isF(o)) {
    const b = fBox(o);
    return [...Sw(b), ...Sw([b[2], b[3]])];
  }
  return bbox(o.pts ? flat(o.pts, closed(o)).map(S) : corners(bounds(o)).map(S));
};
const askOf = t =>
  hasM(t) &&
  !PLANTS.includes(t.look) &&
  !isET({ type: t.id }) &&
  !['base', 'grade', 'detail'].includes(t.plan) &&
  !buildText(t) &&
  !madeOf(t) &&
  !t.notes &&
  t.look !== 'meadow' &&
  t.look !== 'lawn';
/* the sheet's list, row by row, with what isn't printed */
const rowsOut = () =>
  cached('desk:' + ap, () => {
    const p = page();
    if (!sideOf(p) || p.kind !== 'plan') return [];
    const G = colGeo(p),
      pre = p.when === 'before',
      B_ = inPar(scope(p), () => bid()),
      mine = o => scope(p) === null || parOf(o) === scope(p),
      n = G.rows.filter(
        r =>
          r.k === 'row' &&
          !r.sub &&
          r.hit &&
          (r.hit.k === 'type' || r.hit.tid || (r.hit.k === 'row' && /^(rm|x|mv):/.test(r.hit.id)))
      ),
      seen = new Set(),
      N = Math.max(...G.rows.map(r => r.c), 0),
      under = underOf(p),
      CK = cks();
    return n
      .map(r => {
        const demo = r.hit.k === 'row' && !r.hit.tid,
          q = demo ? B_.find(x => x.key === r.hit.id) : null,
          id = demo ? r.hit.id.replace(/^\w+:/, '') : r.hit.tid || r.hit.id,
          t = ty(id),
          k = (demo ? r.hit.id : id) + '|' + (pre ? r.tag : '');
        if (!t || seen.has(k) || (!demo && !pre && t.count === 'no')) return null;
        seen.add(k);
        const ids = demo
          ? (q && q.ids) || []
          : D.items
              .filter(
                o =>
                  o.type === id &&
                  !o.only &&
                  mine(o) &&
                  (pre ? !o.in && (!isET(o) || trN(o).toUpperCase() === String(r.tag || '').toUpperCase()) : o.in)
              )
              .map(o => o.id);
        if ((demo || (pre && id !== D.base)) && !ids.length) return null;
        const g = demo || pre ? null : B_.find(x => x.key === 'g:' + id),
          nx = G.rows.find(x => x.c === r.c && x.y > r.y + 0.01 && (x.k === 'head' || (x.k === 'row' && !x.sub))),
          A = D.scale,
          Y = v => p.y + v * A;
        return {
          k,
          id,
          ids,
          demo,
          pre,
          kn: r.hit.id,
          by: Y(r.y + 0.1),
          t,
          tag: r.tag || t.name,
          c: r.c,
          N,
          under,
          y0: Y(r.y - 0.055),
          y1: Y(nx ? nx.y - 0.055 : r.y + r.h - 0.03),
          x0: p.x + (colX(p, r.c) - 0.06) * A,
          x1: p.x + (colX(p, r.c) + G.W) * A,
          unit: g ? g.unit : '',
          cost: (g && g.cost) || 0,
          has: !!g,
          ask: !demo && !pre && askOf(t),
          nd: !demo && !pre && NOK.includes(id),
          ck: demo || pre ? [] : CK.filter(c => c.ts.includes(id))
        };
      })
      .filter(Boolean);
  });
const rowFor = o => (o && o.type !== undefined && !isF(o) ? rowsOut().find(q => q.ids.includes(o.id)) || null : null);
/* to stay, to go, or new: said beside the row, and the sheets follow */
const SAY_ = { stay: 'To remain', remove: 'Remove', relocate: 'Relocate', new: 'New', moved: 'Relocated here' },
  sayS = l => {
    const n = {};
    l.forEach(o => {
      const s = stat(o);
      n[s] = (n[s] || 0) + 1;
    });
    const k = Object.keys(n);
    return k.length === 1 ? SAY_[k[0]] : k.map(x => n[x] + ' ' + SAY_[x].toLowerCase()).join(', ');
  };
function setState(l, v) {
  if (v === 'relocate') {
    sel = new Set([l[0].id]);
    lk = null;
    over();
    panel();
    return status('relocate');
  }
  commit(() =>
    l.forEach(o => {
      D.items = D.items.filter(x => x.from !== o.id);
      delete o.out;
      delete o.from;
      o.in = v === 'new' ? 1 : 0;
      if (v === 'remove') o.out = 1;
    })
  );
  sel.clear();
  over();
  panel();
  const w = l.length > 1 ? 'They\u2019re' : 'It\u2019s';
  say(v === 'remove' ? w + ' to remove.' : v === 'stay' ? w + ' to remain.' : w + ' new.');
}
function stateE(l) {
  const k = [...new Set(l.map(stat))],
    one_ = k.length === 1 && k[0] !== 'moved' ? k[0] : '',
    s = E('select', {
      className: 'st' + (k.some(x => x === 'remove' || x === 'relocate') ? ' go' : ''),
      ariaLabel: 'What happens to it'
    });
  if (!one_) s.append(new Option(sayS(l), ''));
  ['stay', 'remove', ...(l.length === 1 && l[0].k !== 'area' ? ['relocate'] : []), 'new'].forEach(x =>
    s.append(new Option(SAY_[x], x))
  );
  if (one_ === 'relocate' && ![...s.options].some(o => o.value === 'relocate'))
    s.append(new Option(SAY_.relocate, 'relocate'));
  s.value = one_;
  s.onclick = e => e.stopPropagation();
  s.onchange = () => {
    const v = s.value;
    s.blur();
    if (v) setState(l, v);
  };
  return s;
}
/* what's left to fix, said beside the thing it's about */
/* a detail is offered, never demanded: plenty of things only need their words */
const cks = () =>
  cached('desk!', () =>
    checks().map(([t, f]) => ({
      t,
      f,
      ts: f.t ? [f.t] : f.ts || [...new Set((f.at || []).map(o => o.type).filter(x => x !== undefined))],
      nd: !!f.ts,
      at: f.at || [],
      pg: f.pg
    }))
  );
const listed_ = (p, id) =>
    p.kind === 'plan' && sideOf(p) && colRows(p).some(x => x.rows.some(r => r.hit && (r.hit.tid || r.hit.id) === id)),
  pageFor = id =>
    page().when === 'after' && listed_(page(), id) ? page() : plans().find(p => p.when === 'after' && listed_(p, id));
let CI = 0,
  DKSAY = 0;
const nextCheck = () => {
  hideTable();
  const L = cks();
  if (!L.length) return say('No issues.');
  const c = L[CI++ % L.length],
    i = ((CI - 1) % L.length) + 1;
  if (c.ts.length && !c.at.length) {
    const p = pageFor(c.ts[0]);
    if (p && p.id !== ap) goPage(p);
    jump(ap);
    pickRow_(c.ts[0]);
  } else {
    if (!c.at.length) jump(ap);
    c.f();
  }
  if (!DKSAY) say((L.length > 1 ? i + ' of ' + L.length + ': ' : '') + c.t + '.');
  DKSAY = 0;
};
const deskOpen = id => {
  hideTable();
  const p = pageFor(id);
  if (p && p.id !== ap) goPage(p);
  pickRow_(id);
};

const inView = o => {
    const b = box_(o),
      p = pageBox();
    return b[2] > p[0] && b[0] < p[2] && b[3] > p[1] && b[1] < p[3];
  },
  objOf = id =>
    here().find(o => o.type === id && o.in && lensed(() => onPage(o)) && inView(o)) ||
    here().find(o => o.type === id && inView(o)) ||
    D.items.find(o => o.type === id && !o.only);
const pickRow_ = id => {
  const q = rowsOut().find(q => q.id === id);
  if (q) return pickRow(q);
  const o = objOf(id);
  if (!o) return;
  lk = null;
  sel = new Set([o.id]);
  over();
  panel();
};
/* write on the desk */
function scrib(e, val, done, area) {
  if (dragging_) return;
  dragging_ = true;
  const i = E(area ? 'textarea' : 'input', {
    className: 'sc',
    value: val,
    ariaLabel: area ? 'Note to yourself' : 'Price'
  });
  if (area) i.rows = Math.max(2, val.split('\n').length);
  let over_ = false;
  const end = ok => {
    if (over_) return;
    over_ = true;
    dragging_ = false;
    const v = i.value.trim();
    i.remove();
    e.hidden = false;
    if (ok && v !== val) done(v);
    else seat();
  };
  i.onblur = () => end(true);
  i.onkeydown = k => {
    k.stopPropagation();
    if (k.key === 'Escape') end(false);
    if (k.key === 'Enter' && !k.shiftKey) {
      k.preventDefault();
      end(true);
    }
  };
  e.hidden = true;
  e.after(i);
  i.focus();
  i.select();
}
/* across the top: the project, then the page */
const top_ = (t, f, c = '') => {
  const b = E('button', { type: 'button', className: c, textContent: t });
  b.onclick = () => f(b);
  return b;
};

let barSig = '';
function deskBar() {
  if (!AS || (barE.contains(document.activeElement) && document.activeElement.matches('select'))) return;
  const p = page(),
    n = nCk,
    cost = cached('desk$', () => inPar(null, () => bid()).reduce((t, r) => t + (r.cost || 0), 0)),
    things = cached(
      'desk#',
      () => new Set(D.items.filter(o => o.type !== undefined && o.in && !o.only).map(o => o.type)).size
    ),
    sg = JSON.stringify([
      D.name,
      p.id,
      p.title,
      p.paper,
      D.tb.paper,
      p.when,
      n,
      Math.round(cost),
      things,
      !!undo.length,
      phone(),
      sheets().map(s => s.title),
      REFV,
      unders().map(refName),
      !!RWAIT
    ]);
  if (sg === barSig) return;
  barSig = sg;
  const paperPick = p => {
      const s = E('select', { ariaLabel: 'Paper', className: 'm' }),
        now = p.paper || D.tb.paper,
        G = (n, k) => {
          const g = E('optgroup', { label: n });
          paperList().forEach(([v, t]) => {
            const o = new Option(t, k + v);
            g.append(o);
          });
          s.append(g);
        };
      G('This sheet', '1');
      G('Every sheet', '*');
      s.value = '1' + now;
      s.onchange = () => {
        const v = s.value;
        s.blur();
        if (v[0] === '1') return setPaper(p, v.slice(1));
        const w = v.slice(1);
        commit(() =>
          onPaperOf(sheets(), () => {
            D.tb.paper = w;
            sheets().forEach(q => delete q.paper);
          })
        );
        jump(ap);
        say(PNAME[w] + ' on all sheets.');
      };
      return s;
    },
    pl = (l, v, f, n) => {
      const s = pickList(l, v, f, n);
      s.classList.add('m');
      return s;
    };
  barE.replaceChildren(
    top_('Projects', () => home(true), 'pj'),
    phone()
      ? pl(
          [
            ...unders().map(f => ['r:' + refKey(f), refName(f)]),
            ...sheets().map((s, i) => [s.id, i + 1 + ' ' + s.title])
          ],
          REFV ? 'r:' + REFV : p.id,
          v => {
            document.activeElement.blur();
            String(v).startsWith('r:') ? toRef(v.slice(2)) : goPage(byId(+v));
          },
          'Sheet'
        )
      : '',
    ...(phone()
      ? []
      : REFV
        ? [E('span', { className: 'm refsay', textContent: 'Reference only' })]
        : [
            paperPick(p),
            ...(p.kind === 'plan'
              ? [
                  pl(
                    Object.entries(WHEN),
                    p.when,
                    v => {
                      document.activeElement.blur();
                      commit(() => (p.when = v));
                    },
                    'Phase'
                  )
                ]
              : [])
          ]),
    E('i'),
    ...(COARSE
      ? [
          Object.assign(
            top_('Undo', () => hist(undo, redo), 'un'),
            { disabled: !undo.length }
          )
        ]
      : []),
    ...(RWAIT ? [top_('Reconnect folder', relink, 'q')] : []),
    top_(
      'Table' + (cost && !phone() ? '  ' + usd(cost) : ''),
      () => (tabE.hidden ? showTable() : hideTable()),
      'tot' + (tabE.hidden ? '' : ' on')
    ),
    top_(n ? n + (n > 1 ? ' issues' : ' issue') : 'No issues', nextCheck, 'ck' + (n ? ' q' : '')),
    top_('Print', () => openPrint(!printing), 'pr')
  );
}
