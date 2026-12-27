// The bottom bar when nothing is selected
const idleE = E('div', { id: 'idle_' });
stE.append(idleE);
let idSig = '';
function idleBar() {
  const p = page(),
    sg = JSON.stringify([p.id, p.kind, REFV, COARSE, phone()]);
  if (sg !== idSig || !idleE.contains(ADDS)) {
    idSig = sg;
    const w = (t, f) => Object.assign(E('button', { type: 'button', textContent: t }), { onclick: f });
    idleE.replaceChildren(
      w('Draw', () => setTool('draw')),
      w('Label', () => setTool('label')),
      w('Note', () => setTool('text')),
      w('Dimension', () => setTool('dim')),
      w('Section', () => setTool('section')),
      w('Guide', () => setTool('guide')),
      ...(ADDS && !REFV ? [ADDS] : []),
      ...(phone()
        ? [
            w('Sheet', () => {
              lpE.classList.toggle('open');
              seat();
            })
          ]
        : []),
      E('i'),
      ...(COARSE ? [] : [E('span', { textContent: 'Type a command' }), w('?', toggleShortcuts)])
    );
  }
}
