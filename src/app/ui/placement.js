// Where everything sits, and redrawing it after a change
const barUp = () => (REFV ? sel.size > 0 : !!(sel.size || lk || lvOn() || gsOn()));
function seat() {
  if (!AS) return;
  const r = stE.getBoundingClientRect(),
    ph_ = phone(),
    pb = REFV && D.field ? refPx() : pageBox(),
    held = barUp(),
    tool = T.k !== 'select',
    home_ = !$('#home').hidden;
  mainE.classList.toggle('tool', tool);
  mainE.classList.toggle('up', ONTOP());
  roomFor();
  seatMore(r, pb);
  lpE.hidden = home_ || (ph_ && !lpE.classList.contains('open'));
  lpE.style.width = ph_ ? '' : NW + 'px';
  {
    const pin = LPIN(),
      k = REFV ? REFK * Z : D.scale * Z;
    lpE.classList.toggle('pin', !!pin);
    lpE.style.transform = pin
      ? ''
      : `translate(${pb[0] - LIN() * k}px,${pb[1] + (REFV ? -0.03 : MG - 0.027) * k}px) scale(${LK * k})`;
  }
  $('#lead').innerHTML = home_ ? '' : otable(r, pb);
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
// a word of help goes in the empty part of the bar, or just under it when the bar is full
function seatHint() {
  const h = $('#hint');
  if (!ONTOP() || !h.classList.contains('on')) return;
  const b = [idleE, selE, $('#dock')].find(e => e.offsetParent),
    r = stE.getBoundingClientRect(),
    kids = b ? [...(b.id === 'dock' ? $('#opts') : b).children].filter(e => e.offsetWidth) : [],
    last_ = kids[kids.length - 1],
    rows_ = last_ && last_.getBoundingClientRect().top >= kids[0].getBoundingClientRect().bottom, // the bar took two lines
    x = last_ ? last_.getBoundingClientRect().right - r.left + 22 : 0,
    end = r.width - parseFloat(stE.style.getPropertyValue('--tr') || 0) - 12;
  h.classList.remove('under');
  h.style.top = '';
  h.style.left = x + 'px';
  h.style.right = r.width - end + 'px';
  if (rows_ || h.scrollWidth > h.clientWidth || x > end - 60) {
    h.classList.add('under');
    h.style.left = '0px';
    h.style.right = '';
    h.style.top = b.offsetHeight + 'px';
  }
}

function rowMark() {
  return '';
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
  seat();
  if (was)
    barFields()
      .find(e => e.ariaLabel === was)
      ?.focus({ preventScroll: true });
}
