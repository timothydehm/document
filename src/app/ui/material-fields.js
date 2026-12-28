// The settings of a material itself. A change here changes every one of them
const jointName = t => (t.fill === 'joints' ? 'Joints' : JNAME[t.fill]);
// how the material itself is drawn. A change here changes every one of them; what prints is edited in the table
function materialFields(k, t) {
  if (t.look === 'footprint') k.box('Counted in the bid', counts(t), v => commit(() => (t.count = v ? 'yes' : '')));
  if (thin_(t) || (t.look === 'building' && t.kind === 'area'))
    k.text('Thickness', inch(thickOf(t)), v =>
      commit(() => {
        const n = inches(v);
        t.thick_in = n > 0 ? n : 0;
      })
    );
  if (PLANTS.includes(t.look)) {
    if (t.mulch_ring_ft)
      k.text('Mulch gap', t.clear_in || '', v => commit(() => (t.clear_in = Math.max(0, inches(v) || 0))));
    k.pick(
      'Symbol',
      PLANTS.map(k => [k, cap1(k)]),
      t.look,
      v => commit(() => (t.look = v))
    );
  }
  if (isJ(t))
    k.text(jointName(t), sayJ(jSize(t), t.fill), v =>
      commit(() => {
        const l = sizeJ(v, t.fill);
        t.piece = l ? sayJ(l, t.fill) : '';
      })
    );
  if ((t.kind === 'area' && t.look !== 'building') || (t.kind === 'line' && t.width_ft)) tonedFields(k, t);
}
const patternList = (ok = () => true) => [
  ['none', FILLS.none],
  ...Object.entries(FILLG)
    .map(([g, l]) => [g, ...l.filter(ok).map(f => [f, FILLS[f]])])
    .filter(l => l.length > 1)
];
// anything that stands up can cast a shadow. The sun is the same for the whole project
function shadowFields(k, l) {
  const c = l.filter(canShade);
  if (!c.length || ds) return;
  const on = c.every(o => o.shade),
    [x] = c,
    same = c.every(o => o.type === x.type);
  k.box('Shadow', on, v => setShade(c, v));
  if (!on) return;
  // what grows in a bed has heights of its own
  if (same && !c.some(o => isBed(o) && growsIn(o).length))
    k.feet('Height', c.every(o => shadeH(o) === shadeH(x)) ? shadeH(x) : 0, v => {
      if (!v) return say('Type a height, like 18".');
      commit(() => {
        const t = ty(x.type);
        // paving, beds and old trees differ one by one. Anything else is as tall as the rest of its kind
        if (isET(x) || (x.k === 'area' && t.look !== 'building')) c.forEach(o => (o.h = v));
        else {
          c.forEach(o => delete o.h);
          t.height_ft = v;
        }
      });
    });
  sunFields((name, ...a) => k.pick(name, ...a));
}
const sunFields = pick => {
  const s = sunOf(),
    set = x => commit(() => (D.sun = { ...s, ...x }));
  pick(
    'Sun at',
    HOURS.map(h => [h, hourName(h)]),
    s.hour,
    v => set({ hour: +v })
  );
  pick(
    'Season',
    Object.entries(SEASONS).map(([k, [n]]) => [k, n]),
    s.season,
    v => set({ season: v })
  );
};
// a flat gray, and marks over it if any
function tonedFields(k, t) {
  if (toned(t) && !hatched(t))
    k.field(
      'Tone',
      E(
        'span',
        { className: 'tones', role: 'group' },
        ...TONES.map((c, i) => {
          const on = i === toneN(t),
            name = TONE_NAMES[i];
          const b = E('button', {
            type: 'button',
            className: on ? 'on' : '',
            title: name,
            ariaLabel: name,
            ariaPressed: on
          });
          b.style.background = c;
          b.onclick = () => commit(() => (t.tone = i === usualTone(t) ? '' : String(i)));
          return b;
        })
      )
    );
  k.pick('Pattern', patternList(), patternOf(t), v => commit(() => setPattern(t, v)));
}
const patternOf = t => (Object.values(FILLG).flat().includes(t.fill) || !toned(t) ? t.fill : 'none');
function setPattern(t, v) {
  if (v !== t.fill) delete t.piece;
  // the gray stays as it was
  if (toned(t) && !hatched(t) && !hatched({ ...t, fill: v }) && toneN({ ...t, fill: v }) !== toneN(t))
    t.tone = String(toneN(t));
  t.fill = v;
}
