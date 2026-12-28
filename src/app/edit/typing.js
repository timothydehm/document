// Words are changed where they are: same place, same size, no box
// type right where the words are
let ed = null;

/* a note is typed at the size it prints */
function writeNote(p, to) {
  const G = AS.out(p);
  editAt(
    [...G, ...G],
    '',
    v => {
      const str = v.trim();
      if (str)
        commit(() => {
          const o = put({
            k: 'text',
            x: p[0],
            y: p[1],
            str,
            size: opt.size,
            ...(to ? { to: xy(to) } : {}),
            ...(opt.cloud ? { cloud: 1 } : {})
          });
          if (!LOOPS.note) sel = new Set([o.id]);
        });
      if (str && LOOPS.note) queueMicrotask(() => setTool('text'));
    },
    { name: 'Note', ph: 'note', size: TXT[opt.size], area: 1 }
  );
  T = { k: 'select' };
  dr = [];
  say('');
  opts();
  over();
}

function editAt(b, val, done, o = {}) {
  if (ed) ed.blur();
  val = String(val ?? '');
  const m = stE.getBoundingClientRect(),
    c = cv.getBoundingClientRect(),
    a = Sw([b[0], b[1]]),
    z = Sw([b[2], b[3]]),
    B0 = [Math.min(a[0], z[0]), Math.min(a[1], z[1]), Math.max(a[0], z[0]), Math.max(a[1], z[1])],
    date = o.type === 'date',
    K = D.scale * Z * 1.35,
    nz = x =>
      String(x)
        .toLowerCase()
        .replace(/[^\p{L}\p{N}]+/gu, ''),
    ox = c.left - m.left,
    oy = c.top - m.top;
  if (date) val = niceDate(val);
  const V_ = nz(val),
    near = [...cv.querySelectorAll('text')]
      .map(e => {
        const r = e.getBoundingClientRect();
        return {
          e,
          s: nz(e.textContent),
          x0: r.left - c.left,
          x1: r.right - c.left,
          y0: r.top - c.top,
          y1: r.bottom - c.top,
          f: +e.getAttribute('font-size') || 12,
          by: +e.getAttribute('y') || 0,
          an: e.getAttribute('text-anchor') || 'start',
          tr: e.getAttribute('transform')
        };
      })
      .filter(t => {
        const g = t.f * 1.4 + 4,
          cy = (t.y0 + t.y1) / 2;
        return !t.tr && t.s && cy > B0[1] - g && cy < B0[3] + g && t.x1 > B0[0] - g && t.x0 < B0[2] + g;
      });
  near.sort((p, q) => p.by - q.by);
  let run = [];
  if (V_ && o.area)
    for (let i = 0; i < near.length && !run.length; i++) {
      let acc = '',
        l = [];
      for (let j = i; j < near.length; j++) {
        if (Math.abs(near[j].x0 - near[i].x0) > 2) continue;
        if (!V_.startsWith(acc + near[j].s)) break;
        acc += near[j].s;
        l.push(near[j]);
        if (acc === V_) {
          run = l;
          break;
        }
      }
    }
  let T_ = run.length ? run : V_ ? near.filter(t => V_.includes(t.s)) : [];
  if (T_.length && !o.area) {
    const q = T_.find(t => t.s === V_);
    if (q) T_ = [q];
  }
  if (T_.length && T_.reduce((n, t) => n + t.s.length, 0) < V_.length * 0.6) T_ = [];
  const part = !T_.length && V_ ? near.find(t => t.s.includes(V_)) : null;
  T_.sort((p, q) => p.by - q.by);
  if (o.full)
    T_ = near.filter(
      t =>
        (t.x0 + t.x1) / 2 > B0[0] &&
        (t.x0 + t.x1) / 2 < B0[2] &&
        (t.y0 + t.y1) / 2 > B0[1] - 2 &&
        (t.y0 + t.y1) / 2 < B0[3] + 2
    );
  const t0 = T_[0] || part,
    f0 = t0 ? (T_.length > 1 ? Math.min(...T_.map(t => t.f)) : t0.f) : (o.size || S1) * K,
    call = !o.full && (!T_.length || f0 < 11.5),
    f = call ? (COARSE ? 16 : 12.5) : o.full ? Math.max(f0, 10.5) : f0,
    an = T_.length ? t0.an : 'start',
    step = T_.length > 1 ? (T_[T_.length - 1].by - t0.by) / (T_.length - 1) / f0 : 1.5,
    area = !!(o.area || T_.length > 1);
  const e = (ed = E(area ? 'textarea' : 'input', {
    value: val,
    className: 'ed ip',
    ariaLabel: o.name || 'Edit',
    placeholder: o.ph || '',
    spellcheck: false
  }));
  if (area) e.rows = 1;
  const lh = call ? 1.4 : area ? Math.max(1.25, step) : 1.32;
  e.style.fontSize = f + 'px';
  e.style.lineHeight = lh;
  const size = () => {
    const n =
        Math.max(...e.value.split('\n').map(l => l.length), (o.ph || '').length, o.list ? 24 : call ? 8 : 3) + 1,
      cw = f * 0.6;
    return [n, cw];
  };
  let box = null,
    mark = null;
  let off_ = false;
  const end = ok => {
    if (off_) return;
    off_ = true;
    ed = null;
    const v = e.value;
    (box || e).remove();
    mark && mark.remove();
    dl && dl.remove();
    T_.forEach(t => {
      t.e.style.visibility = '';
      if (t.was !== undefined) t.e.textContent = t.was;
    });
    if (o.gone) o.gone();
    if (ok && v.trim() !== val.trim()) {
      if (date) {
        const d = new Date(/\d{4}/.test(v) ? v : v + ', ' + new Date().getFullYear());
        if (isNaN(d)) return say('Type a date, like December 26, 2026.');
        return done(
          d.getFullYear() +
            '-' +
            String(d.getMonth() + 1).padStart(2, '0') +
            '-' +
            String(d.getDate()).padStart(2, '0')
        );
      }
      done(v);
    }
  };
  let dl = null;
  if (o.list) {
    dl = E('datalist', { id: 'dl_' + Date.now() });
    o.list.forEach(t => dl.append(new Option(t)));
    document.body.append(dl);
    e.setAttribute('list', dl.id);
  }
  let fit;
  if (o.full) {
    T_.forEach(t => (t.e.style.visibility = 'hidden'));
    e.style.lineHeight = T_.length > 1 ? Math.max(1.25, (T_[1].by - T_[0].by) / f0 || 1.4) : 1.4;
    e.style.background = '#fff';
    fit = () => {
      e.style.width = Math.min(c.width - B0[0] - 8, ((B0[2] - B0[0]) * f) / f0) + 'px';
      e.style.left = B0[0] + ox + 'px';
      e.style.height = '0';
      const mx = c.height - Math.max(BAR + 2, B0[1]) - 12;
      e.style.overflow = e.scrollHeight > mx ? 'auto' : 'hidden';
      e.style.height = Math.min(mx, e.scrollHeight) + 'px';
    };
    stE.append(e);
    fit();
    e.style.top = Math.max(BAR + 2, B0[1]) + oy + 'px';
  } else if (!call) {
    const y = t0.by - f * (1.02 + (lh - 1.32) / 2),
      x =
        an === 'middle'
          ? (t0.x0 + t0.x1) / 2
          : an === 'end'
            ? Math.max(...T_.map(t => t.x1))
            : Math.min(...T_.map(t => t.x0));
    e.style.background = 'transparent';
    T_.forEach(t => (t.e.style.visibility = 'hidden'));
    fit = () => {
      const [n, cw] = size();
      let w = area ? Math.max(Math.min(n * cw, Math.max(B0[2] - B0[0], f * 14)), f * 5) : n * cw;
      w = Math.min(w, c.width - 16);
      const l = Math.max(6, Math.min(c.width - w - 6, an === 'middle' ? x - w / 2 : an === 'end' ? x - w : x));
      e.style.width = w + 'px';
      e.style.left = l + ox + 'px';
      e.style.textAlign = an === 'middle' ? 'center' : an === 'end' ? 'right' : 'left';
      if (area) {
        e.style.height = '0';
        const mx = Math.max(80, c.height - y - 20);
        e.style.overflow = e.scrollHeight > mx ? 'auto' : 'hidden';
        e.style.height = Math.min(mx, e.scrollHeight) + 'px';
      } else e.style.height = f * 1.32 + 'px';
    };
    stE.append(e);
    fit();
    e.style.top = Math.max(BAR + 2, Math.min(c.height - 30, y)) + oy + 'px';
  }
  /* too small to type in: the words are marked where they are, and typed in a callout whose corner points at them */
  else {
    const R = T_.length
        ? [
            Math.min(...T_.map(t => t.x0)),
            Math.min(...T_.map(t => t.y0)),
            Math.max(...T_.map(t => t.x1)),
            Math.max(...T_.map(t => t.y1))
          ]
        : part
          ? [Math.max(part.x0, B0[0]), part.y0, Math.min(part.x1, Math.max(B0[2], part.x0 + 9)), part.y1]
          : o.pt
            ? [(B0[0] + B0[2]) / 2, (B0[1] + B0[3]) / 2, (B0[0] + B0[2]) / 2, (B0[1] + B0[3]) / 2]
            : B0,
      pt = R[2] - R[0] < 3,
      TL = 11,
      TW = 15,
      PX = 9,
      PY = 5;
    if (pt) R[1] = R[3];
    if (!pt) {
      mark = E('div', { className: 'mark' });
      Object.assign(mark.style, {
        left: R[0] - 2 + ox + 'px',
        top: R[1] - 1 + oy + 'px',
        width: R[2] - R[0] + 4 + 'px',
        height: R[3] - R[1] + 2 + 'px'
      });
      stE.append(mark);
    }
    box = E('div', { className: 'co' });
    box.innerHTML = '<svg><path/></svg>';
    box.append(e);
    stE.append(box);
    const live = T_.length === 1 && !area ? T_[0] : null,
      up_ = live && live.e.textContent === live.e.textContent.toUpperCase() && /\p{L}/u.test(live.e.textContent);
    if (live) live.was = live.e.textContent;
    fit = () => {
      const [n, cw] = size(),
        max = Math.min(area ? 340 : 460, c.width - 24);
      const w = Math.min(max, Math.max(n * cw, area ? 150 : 60));
      e.style.width = w + 'px';
      if (area) {
        e.style.height = '0';
        const s_ = e.scrollHeight,
          mx = Math.max(120, c.height * 0.42);
        e.style.height = Math.min(s_, mx) + 'px';
        e.style.overflow = s_ > mx ? 'auto' : 'hidden';
      } else e.style.height = f * lh + 'px';
      const h = parseFloat(e.style.height),
        W = w + PX * 2,
        H = h + PY * 2,
        above = o.below && R[3] + TL + H < c.height - 6 ? false : R[1] - TL - H - 1 > BAR + 2,
        lx = R[0] + (pt ? 0 : 3),
        right = lx + W > c.width - 6,
        tip = right ? Math.min(c.width - 6, R[2] - (pt ? 0 : 3)) : lx,
        L = Math.max(6, right ? tip - W : tip),
        T0 = above ? R[1] - 2 - TL - H : R[3] + 2,
        y0 = above ? 0 : TL;
      box.style.left = L + ox + 'px';
      box.style.top = T0 + oy + 'px';
      box.style.width = W + 'px';
      box.style.height = H + TL + 'px';
      e.style.left = PX + 'px';
      e.style.top = y0 + PY + 'px';
      const g = box.firstChild;
      g.setAttribute('width', W + 2);
      g.setAttribute('height', H + TL + 2);
      const X0 = 0.5,
        X1 = W + 0.5,
        Y0 = y0 + 0.5,
        Y1 = y0 + H + 0.5;
      g.firstChild.setAttribute(
        'd',
        above
          ? right
            ? `M${X0} ${Y0}H${X1}V${Y1 + TL}L${X1 - TW} ${Y1}H${X0}Z`
            : `M${X0} ${Y0}H${X1}V${Y1}H${X0 + TW}L${X0} ${Y1 + TL}Z`
          : right
            ? `M${X0} ${Y0}H${X1 - TW}L${X1} ${Y0 - TL}V${Y1}H${X0}Z`
            : `M${X0} ${Y0 - TL}L${X0 + TW} ${Y0}H${X1}V${Y1}H${X0}Z`
      );
      if (live) {
        live.e.textContent = up_ ? e.value.toUpperCase() : e.value;
        if (mark) {
          const r = live.e.getBoundingClientRect();
          if (r.width > 1) {
            mark.style.left = r.left - m.left - 2 + 'px';
            mark.style.width = r.width + 4 + 'px';
          }
        }
      }
    };
    fit();
  }
  e.onblur = () => end(true);
  e.oninput = fit;
  e.onkeydown = k => {
    k.stopPropagation();
    if (k.key === 'Escape') end(false);
    else if (k.key === 'Tab' && o.next) {
      k.preventDefault();
      end(true);
      {
        const d = k.shiftKey ? -1 : 1;
        o.now ? o.next(d) : setTimeout(() => o.next(d), 30);
      }
    } else if (k.key === 'Enter' && (!o.lines || k.ctrlKey || k.metaKey) && !(area && k.shiftKey)) {
      k.preventDefault();
      end(true);
    }
  };
  setTimeout(() => {
    if (!e.isConnected || document.activeElement === e) return;
    e.focus({ preventScroll: true });
    if (!o.area) e.select();
    else {
      e.setSelectionRange(val.length, val.length);
      if (o.full) e.scrollTop = 0;
    }
  }, 30);
  if (o.say) say(o.say);
}
cv.addEventListener(
  'wheel',
  () => {
    if (ed) ed.blur();
  },
  { capture: true, passive: true }
);

let NEWP = '';

/* where a message sends you, that spot opens and turns red for a moment */
const showSetting = (k, m) => {
  printing = false;
  sel.clear();
  lk = null;
  over();
  if (k !== 'Hidden' && !MSET) MSET = true;
  panel();
  const L = [...(k === 'Hidden' ? hidE : setE).querySelectorAll('.ln_,.hd_')].filter(
    e => k === 'Hidden' || e.textContent.startsWith(k)
  );
  L.forEach(e => {
    e.classList.add('look');
    setTimeout(() => e.classList.remove('look'), 4000);
  });
  DKSAY = 1;
  say(m);
};
const editWords = o =>
  editAt(pBox(o), o.str, v => commit(() => (o.str = v.trimEnd())), {
    full: 1,
    area: 1,
    lines: 1,
    name: 'Words',
    say: 'Dash: bullet.'
  });
/* a note for the whole sheet is typed at the foot of its own list */
const sheetNote = s => {
  if (!sideOf(s)) return say('Schedule is off.');
  const G = colGeo(s),
    A = D.scale,
    c = Math.max(0, G.n - 1),
    x = colX(s, c),
    y = Math.min(G.end, GR().B - 0.2);
  editRow({ k: 'notes', id: s.id, W: G.W, b: [s.x + x * A, s.y + y * A, s.x + (x + G.W) * A, s.y + (y + 0.2) * A] });
};

/* the scale over a detail is the scale, not the title */
const scaleHit = (o, w) => {
  if (!o.scale || (!isD(o) && o.t !== 'section')) return false;
  const b = headBox(o),
    n = lw_(scaleName(o.scale), S2) * D.scale;
  if (w[0] < b[2] - n - 0.05 * D.scale) return false;
  return pop(
    [b[2] - n, b[1], b[2], b[3]],
    pickList(scaleList(), o.scale, v => commit(() => (o.scale = +v)), 'Scale')
  );
};
/* words on the drawing that stand for something else: a page number goes to the page, a height is typed */
const txtAt = e =>
  [...cv.querySelectorAll('#stat text')].find(t => {
    const r = t.getBoundingClientRect();
    return e.clientX > r.left - 2 && e.clientX < r.right + 2 && e.clientY > r.top - 1 && e.clientY < r.bottom + 1;
  });
cv.addEventListener(
  'pointerdown',
  e => {
    if (T.k !== 'select' || e.button || ds || REFV || e.shiftKey) return;
    const t = txtAt(e);
    if (!t) return;
    const s = t.textContent.trim(),
      stop = () => {
        e.preventDefault();
        e.stopImmediatePropagation();
      },
      pg =
        /page|^see /i.test(s) &&
        sheets().find(q =>
          s.toLowerCase().endsWith((/page/i.test(s) ? 'page ' : 'see ') + String(sheetNo(q)).toLowerCase())
        );
    if (pg && pg.id !== ap) {
      stop();
      return goPage(pg);
    }
    if (/^\d+\.\d+$/.test(s)) {
      const p = M(loc(e)),
        l = here()
          .filter(o => o.k === 'point' && isG(o) && o.el != null && fmtE(o.el) === s)
          .sort((a, b) => dist([a.x, a.y], p) - dist([b.x, b.y], p))[0];
      if (l && dist([l.x, l.y], p) * Z < 60) {
        stop();
        lk = null;
        sel = new Set([l.id]);
        over();
        panel();
        return askH(l);
      }
    }
  },
  true
);
