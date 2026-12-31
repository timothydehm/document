// The bar when nothing is in hand: one line that says how to start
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
          ? [Object.assign(w('Type what to draw or do', typeUp), { className: 'ask' })]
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
// what the empty line offers: what can be done to the selection, or the last thing done
const EDITS = ['Move', 'Copy', 'Rotate', 'Offset', 'Trim', 'Match', 'Label', 'Dimension'];
const offered = () =>
  sel.size
    ? EDITS.map(comOf).map(c => ({ s: 0, t: c.n, h: c.a.toUpperCase(), go: () => c.run('') }))
    : last && last.t
      ? [{ ...last, t: last.t.replace(/^(Again: )?/, 'Again: '), h: 'Space' }]
      : [];
