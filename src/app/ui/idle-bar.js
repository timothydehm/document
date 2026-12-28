// What can be drawn, when nothing is selected
const idleE = E('div', { id: 'idle_' });
stE.append(idleE);
let idSig = '';
function idleBar() {
  const p = page(),
    sg = JSON.stringify([p.id, p.title, p.kind, REFV, COARSE, phone()]);
  if (sg !== idSig || (!REFV && !idleE.contains(ADDS))) {
    idSig = sg;
    const w = (t, f) => Object.assign(E('button', { type: 'button', textContent: t }), { onclick: f });
    idleE.replaceChildren(
      ...(REFV
        ? [w('Draw on ' + p.title, drawOn)]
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
              lpE.classList.toggle('open');
              seat();
            })
          ]
        : [])
    );
  }
}
