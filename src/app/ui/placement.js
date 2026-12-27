// Where everything sits, and redrawing it after a change
function seat() {
  if (!AS) return;
  const r = stE.getBoundingClientRect(),
    ph_ = phone(),
    pb = pageBox(),
    held = !!(sel.size || lk || lvOn()),
    tool = T.k !== 'select',
    home_ = !$('#home').hidden;
  mainE.classList.toggle('tool', tool);
  lpE.hidden = home_ || (ph_ && !lpE.classList.contains('open'));
  lpE.style.width = ph_ ? '' : NW + 'px';
  {
    const pin = LPIN(),
      k = D.scale * Z;
    lpE.classList.toggle('pin', !!pin);
    lpE.style.transform = pin
      ? ''
      : `translate(${pb[0] - LIN() * k}px,${pb[1] + (MG - 0.027) * k}px) scale(${LK * k})`;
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

function rowMark() {
  return '';
}
/* the bar and the card, redrawn after every change */
function panel() {
  endLens();
  const held = !!(sel.size || lk || lvOn()),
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
