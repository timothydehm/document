// Where everything sits, and redrawing it after a change
const barUp = () => (REFV ? sel.size > 0 : !!(sel.size || lk || lvOn() || gsOn()));
function seat() {
  if (!AS) return;
  const r = stE.getBoundingClientRect(),
    held = barUp(),
    tool = T.k !== 'select',
    home_ = !$('#home').hidden;
  mainE.classList.toggle('tool', tool);
  mainE.classList.toggle('up', ONTOP());
  roomFor();
  seatDrawers();
  seatTools();
  litRows();
  $('#lead').innerHTML = home_ ? '' : listWash();
  selE.hidden = !held || tool;
  printE.hidden = !printing;
  if (printing) {
    const b = barE.querySelector('.pr').getBoundingClientRect(),
      w = printE.offsetWidth;
    printE.style.maxHeight = r.height - BAR - 20 + 'px';
    printE.style.left = Math.max(8, Math.min(b.left - r.left, r.width - w - 8)) + 'px';
    printE.style.top = BAR + 'px';
  }
  idleE.hidden = held || tool || home_;
  if (!idleE.hidden) idleBar();
  seatHint();
  mainE.classList.toggle('ref', !!REFV);
  mainE.classList.toggle('lit', !!REFV || lit_());
  if (REFV && !D.field) {
    outRef();
    strip();
    render();
  }
  refE.hidden = !REFV || !D.field;
  let g = '';
  if (T.k === 'two' && dr.length) g = [S(dr[0]), S(cur)];
  else if (TWO) g = TWO.map(S);
  if (g)
    $('#lead').innerHTML +=
      `<path d="M${g[0]}L${g[1]}" stroke="#fff" stroke-width="4"/><path d="M${g[0]}L${g[1]}" stroke="${RED}" stroke-width="1.6"/>` +
      g.map(q => `<circle cx="${q[0]}" cy="${q[1]}" r="4" fill="${RED}" stroke="#fff" stroke-width="1.5"/>`).join('');
}

// everything is in one bar across the top. A phone or a tablet keeps what is under the thumb at the bottom
const ONTOP = () => !COARSE && !phone();
// the tools go between the project's name and what is always at the right
function roomFor() {
  const at = ONTOP() && barE.querySelector('i');
  if (!at) return;
  stE.style.setProperty('--tl', at.offsetLeft + 'px');
  stE.style.setProperty('--tr', stE.clientWidth - at.offsetLeft - at.offsetWidth + 'px');
  seatHint();
}
// what to do next is said in the bar, after the name of the tool. With a selection it goes after the sizes, or over them for a moment when they fill the bar
function seatHint() {
  const h = $('#hint');
  if (!ONTOP()) return;
  const b = [idleE, selE, $('#dock')].find(e => e.offsetParent),
    r = stE.getBoundingClientRect(),
    tl = parseFloat(stE.style.getPropertyValue('--tl')) || 0,
    tr = parseFloat(stE.style.getPropertyValue('--tr')) || 0,
    kids =
      b && b !== idleE
        ? [...(b.id === 'dock' ? $('#opts') : b).querySelectorAll(':scope > *, .fb, .ab')].filter(e => e.offsetWidth)
        : [],
    x = kids.length ? Math.max(...kids.map(e => e.getBoundingClientRect().right)) - r.left + 16 : tl;
  h.style.top = '';
  h.style.right = tr + 'px';
  h.style.left = x + 'px';
  const full = x > tl && (h.scrollWidth > h.clientWidth + 1 || x > r.width - tr - 60);
  if (full) h.style.left = tl + 'px';
  h.classList.toggle('all', full || x === tl);
}

/* the bar and the card, redrawn after every change */
function panel() {
  endLens();
  if (REFV) sel = new Set(picked().map(o => o.id));
  const held = barUp(),
    at = !touch && !phone() ? document.activeElement : null,
    was = at && selE.contains(at) ? at.ariaLabel : '';
  if (held) {
    printing = false;
    selectionBar(selE);
  } else selE.replaceChildren();
  printE.replaceChildren(...(printing ? printCard() : []));
  deskBar();
  under();
  drawTable();
  seat();
  if (was)
    barFields()
      .find(e => e.ariaLabel === was)
      ?.focus({ preventScroll: true });
}
