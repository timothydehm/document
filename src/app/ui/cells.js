// Typing in a cell of the table, where it is
/* a cell is typed in where it is. Tab goes along the row */
const saveC = (q, c, v) => {
  const l = isEX(q.t) ? someT(q) : [],
    n = q.ids.length;
  if (!(c.save && c.save(q, v) !== null)) commit(() => c.put(q, v));
  if (l.length && l.length < n && !q.demo) say('Changed ' + l.length + ' of ' + n + ' trees.');
};
function cellEdit(el, q, c) {
  if (dragging_ || (c.ro && c.ro(q))) return;
  const v0 = String(c.raw ? c.raw(q) : c.get(q)),
    F_ = 11.5;
  dragging_ = true;
  const i = E(c.area ? 'textarea' : 'input', {
      className: 'ci' + (c.n ? ' n' : ''),
      value: v0,
      ariaLabel: c.h,
      spellcheck: false
    }),
    r = el.getBoundingClientRect(),
    h = tabS.getBoundingClientRect();
  if (c.area) i.rows = 1;
  i.style.left = r.left - h.left + tabS.scrollLeft + 'px';
  i.style.top = r.top - h.top + tabS.scrollTop + 'px';
  i.style.minHeight = i.style.height = r.height + 'px';
  i.style.fontSize = F_ + 'px';
  i.style.lineHeight = Math.min(r.height, F_ * 1.5) - 2 + 'px';
  i.style.width = Math.max(r.width, (c.area ? 26 : c.list ? 17 : 0) * F_) + 'px';
  let dl = null;
  if (c.list) {
    dl = E('datalist', { id: 'dc_' + Date.now() });
    c.list(q).forEach(t => dl.append(new Option(t)));
    document.body.append(dl);
    i.setAttribute('list', dl.id);
  }
  const grow = () => {
    if (!c.area) return;
    i.style.lineHeight = F_ * 1.45 + 'px';
    i.style.height = '0';
    i.style.height = Math.max(r.height, i.scrollHeight) + 'px';
  };
  let over_ = false;
  const end = (ok, mv) => {
    if (over_) return;
    over_ = true;
    dragging_ = false;
    const v = i.value.trim(),
      id = id0(q),
      row = q.k;
    i.remove();
    dl && dl.remove();
    el.classList.remove('ed_');
    if (ok && v !== v0.trim()) saveC(q, c, v);
    HR = null;
    TSIG = '';
    drawTable();
    over();
    if (mv) openCell(row, id, c.k, mv);
  };
  i.onblur = () => end(true);
  i.oninput = grow;
  i.onkeydown = k => {
    k.stopPropagation();
    if (k.key === 'Escape') end(false);
    else if (k.key === 'Tab') {
      k.preventDefault();
      end(true, k.shiftKey ? -1 : 1);
    } else if (k.key === 'Enter' && !k.shiftKey) {
      k.preventDefault();
      end(true);
    }
  };
  el.classList.add('ed_');
  HR = q;
  over();
  tabS.append(i);
  i.focus({ preventScroll: true });
  i.select();
  grow();
}
// the row follows the thing, whatever it is called now
const id0 = q => (isEX(q.t) && someT(q)[0] ? someT(q)[0].id : q.ids[0]);
function openCell(row, id, k, mv) {
  if (!showRow(id, row)) return;
  const K = COLS().map(c => c.k),
    all = [...tabS.querySelectorAll('.oc[data-e]')],
    of_ = id === undefined ? [] : all.filter(e => e.dataset.i.split(' ').includes(String(id))),
    L = (of_.length ? of_ : all).filter((e, i, l) => e.dataset.r === (of_.length ? l[0].dataset.r : row)),
    at = K.indexOf(k),
    n = mv
      ? L.filter(e => (K.indexOf(e.dataset.c) - at) * mv > 0).sort(
          (a, b) => (K.indexOf(a.dataset.c) - K.indexOf(b.dataset.c)) * mv
        )[0]
      : L.find(e => e.dataset.c === k);
  if (!n) return;
  n.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  n.click();
}
const cellE = (q, c, miss) => {
  if (!c.on(q)) return E('div', { className: 'oc' + (c.n ? ' n' : '') });
  const v = String(c.get(q) ?? ''),
    ro = c.ro && c.ro(q),
    b = E(ro && !c.go ? 'div' : 'button', {
      className: 'oc' + (c.n ? ' n' : '') + (v ? '' : ' no') + (miss ? ' miss' : ''),
      textContent: v || (ro ? '' : '\u2014'),
      title: v.length > 12 ? v : ''
    });
  if (!ro) {
    b.dataset.e = 1;
    b.onclick = e => {
      e.stopPropagation();
      cellEdit(b, q, c);
    };
  } else if (c.go)
    b.onclick = e => {
      e.stopPropagation();
      c.go(q);
    };
  b.dataset.c = c.k;
  b.dataset.r = q.k;
  b.dataset.i = q.ids.join(' ');
  return b;
};
