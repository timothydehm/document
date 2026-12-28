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
// where the sun is for the whole project. A time from an older project stays on the list
const sunField = pick => {
  const { hour, season } = sunOf(),
    i = SUNS.findIndex(s => s[1] === hour && s[2] === season);
  pick('Sun', [...(i < 0 ? [['', 'As it was']] : []), ...SUNS.map(([n], i) => [i, n])], i < 0 ? '' : i, v => {
    const s = SUNS[+v];
    if (v !== '' && s) commit(() => (D.sun = { hour: s[1], season: s[2] }));
  });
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
