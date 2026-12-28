// What the bar is made with: its fields and actions, and the keys that walk through them
// every setting and action, whether or not the bar shows it. Commands find theirs here
let ALLK = false;
const slim = () => !ALLK && !phone() && !ds && !onDetail(),
  // a finger has no keyboard, so there the actions stay in the bar
  thumbs = () => ALLK || COARSE || phone(),
  barAct = (name, else_) => {
    ALLK = true;
    const k = barKit();
    try {
      fillBar(k);
    } finally {
      ALLK = false;
    }
    const a = k.acts.find(e => e.textContent === name);
    a ? a.onclick() : say(else_ || 'Nothing selected for that.');
  };
const runCmd = (n, a = '') => CM.find(c => c.n === n).run(a),
  // the thing a selected label belongs to
  labelOwner = () => {
    const q = curLabels().find(l => l.key === lk),
      o = q && !q.tag && !ds && byId(q.id);
    return o && o.type !== undefined && !isG(o) ? o : null;
  },
  // a text field that suggests, and still takes anything
  withChoices = (i, l) => {
    const d = E('datalist', { id: 'choices' + ++withChoices.n }, ...l.map(x => E('option', { value: x })));
    i.setAttribute('list', d.id);
    return d;
  };
// one click takes the whole value, so what is typed replaces it. A second click puts the cursor in it
const wholeIn = i => {
  i.onfocus = () => i.select();
  i.onpointerdown = e => {
    if (document.activeElement === i) return;
    e.preventDefault();
    i.focus({ preventScroll: true });
  };
};
// what a bar is made with: settings, then actions. A setting's name is used once, so the first to claim it stays
function barKit() {
  const fields = [],
    acts = [],
    names = new Set(),
    field = (name, e, ...more) => {
      if (names.has(name)) return;
      names.add(name);
      if (!e.matches('button')) e.ariaLabel = name;
      fields.push(E('label', { className: 'fb' }, E('span', { textContent: name }), e, ...more));
    },
    text = (name, v, set, choices) => {
      const i = E('input', { value: v, size: Math.max(4, Math.min(26, String(v).length + 1)) });
      wholeIn(i);
      i.onchange = () => set(i.value);
      field(name, i, ...(choices ? [withChoices(i, choices)] : []));
    };
  return {
    fields,
    acts,
    field,
    text,
    feet: (name, v, set) => text(name, v ? fmt(v * 12) : '', v => set(r2(Math.max(0, parseLen(v) || 0) / 12))),
    pick: (name, options, v, set) => field(name, pickList(options, v, set)),
    box: (name, on, set) => field(name, boxE(!!on, name, set)),
    act: (textContent, onclick, o = {}) =>
      acts.push(
        E('button', {
          type: 'button',
          className: 'ab' + (o.on ? ' on' : ''),
          textContent,
          onclick,
          title: o.title || (o.key ? 'Key: ' + o.key : '')
        })
      )
  };
}
/* keys in the bar */
// Tab walks the settings in the bar and keeps your place while the drawing updates behind it
const barFields = () => [...selE.querySelectorAll('input,select')].filter(e => e.offsetParent),
  toField = e => {
    if (!e) return;
    e.focus({ preventScroll: true });
    e.scrollIntoView({ block: 'nearest' });
    if (e.select) e.select();
  };

/* the bar for one edge, or one point */
const barIn = (t, v, f) => {
  const i = E('input', { value: v, ariaLabel: t });
  i.size = Math.max(6, v.length + 1);
  wholeIn(i);
  i.onkeydown = e => {
    e.stopPropagation();
    if (e.key === 'Enter') {
      e.preventDefault();
      i.blur();
    }
    if (e.key === 'Escape') {
      i.value = v;
      i.blur();
    }
  };
  i.onchange = () => {
    const n = parseLen(i.value);
    n > 0 ? f(n) : say('Invalid length.');
    panel();
  };
  return E('label', { className: 'fb' }, E('span', { textContent: t }), i);
};
