// The bar when nothing is in hand: one line that says how to start. Everything that can be drawn is in the list it opens
const idleE = E('div', { id: 'idle_' });
stE.append(idleE);
let idSig = '';
function idleBar() {
  const p = page(),
    sg = JSON.stringify([p.id, p.title, p.kind, REFV, COARSE, phone()]);
  if (sg !== idSig || (!ONTOP() && !REFV && !idleE.contains(ADDS))) {
    idSig = sg;
    const w = (t, f) => Object.assign(E('button', { type: 'button', textContent: t }), { onclick: f });
    idleE.replaceChildren(
      ...(REFV
        ? [w('Draw on ' + p.title, drawOn)]
        : ONTOP()
          ? [Object.assign(w('Type what to draw, or click for tools', openTools), { className: 'ask' })]
          : [
              w('Draw', () => (onDetail() ? setTool('draw') : shape('line', 'path', 'sketch', 'dobj'))),
              w('Label', () => setTool('label')),
              w('Note', () => setTool('text')),
              w('Dimension', () => setTool('dim')),
              w('Section', () => setTool('section')),
              w('Enlarge', () => needPlan('view')),
              w('Guide', () => setTool('guide')),
              ...(ADDS ? [ADDS] : [])
            ]),
      ...(phone()
        ? [
            w('Sheet', () => {
              drawer('L');
            })
          ]
        : [])
    );
  }
}
// the list opens where the line is, as if the bar itself had become the place to type
function openTools() {
  bar.value = '';
  bar.focus();
  const r = stE.getBoundingClientRect(),
    b = idleE.getBoundingClientRect();
  findE.classList.remove('up');
  findE.style.left = b.left - r.left + 'px';
  findE.style.top = '1px';
}
// what the empty line offers: the last thing done, then the tools in the order of a drawing
const TOOLS = [
    ['Draw', 'L', () => (onDetail() ? setTool('draw') : shape('line', 'path', 'sketch', 'dobj'))],
    ['Label', 'LA', () => setTool('label')],
    ['Note', 'TT', () => setTool('text')],
    ['Dimension', 'DI', () => setTool('dim')],
    ['Section', 'SE', () => setTool('section')],
    ['Enlarge', 'V', () => needPlan('view')],
    ['Guide', 'G', () => setTool('guide')],
    ['Axis', 'Shift X', () => askAxis()],
    ['Add to this sheet', '', () => addTo()],
    ['All shortcuts', '?', () => toggleShortcuts()]
  ],
  // with something selected, what can be done to it
  EDITS = ['Move', 'Copy', 'Rotate', 'Offset', 'Trim', 'Match', 'Label', 'Dimension'];
const offered = () =>
  sel.size
    ? EDITS.map(n => CM.find(c => c.n === n)).map(c => ({ s: 0, t: c.n, h: c.a.toUpperCase(), go: () => c.run('') }))
    : [
        ...(last && last.t ? [{ ...last, t: last.t.replace(/^(Again: )?/, 'Again: '), h: 'Space' }] : []),
        ...TOOLS.map(([t, h, go]) => ({ s: 0, t, h, go }))
      ];
