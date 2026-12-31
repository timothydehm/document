// The Print card: files out, and where the work is saved
const openPrint = on => {
  toolDrawer(false);
  sel.clear();
  lk = LV = null;
  printing = on;
  over();
  panel();
};
function printCard() {
  const p = page(),
    head = textContent => E('h4', { textContent }),
    note = textContent => E('p', { className: 'mute', textContent }),
    row = (...x) => E('div', { className: 'row' }, ...x.filter(Boolean));
  return [
    E(
      'header',
      {},
      E('b', { textContent: 'Print' }),
      B('Close', () => openPrint(false))
    ),
    ...(nCk && ONTOP()
      ? [
          row(
            B('Check ' + nCk + (nCk > 1 ? ' issues' : ' issue') + ' first', () => {
              openPrint(false);
              nextCheck();
            })
          )
        ]
      : []),
    ...(clash
      ? [
          note('A file in the folder changed while you were drawing. Which version do you want?'),
          row(
            B('Keep mine', () => sync(true).then(panel)),
            B('Use the folder’s', takeFolder)
          )
        ]
      : []),
    row(
      B('PDF, all sheets', () => givePdf(sheets(), D.name), true),
      B('This sheet', () => givePdf(p, sheetNo(p) + ' ' + p.title)),
      B('DXF', () => give('drawing.dxf', dxf()))
    ),
    head('Save'),
    note(saveNote()),
    row(
      B('Export project (.zip)', async () => give(slug(D.name) + '.zip', await zip())),
      folderB()
    )
  ];
}
async function givePdf(what, name) {
  const x = await pdf(what);
  if (x) give(slug(name) + '.pdf', x);
}
async function takeFolder() {
  const m = await readDir(dir);
  try {
    const d = load(m);
    known = m;
    clash = false;
    dirty = false;
    adopt(d);
  } catch (e) {
    say(e.message);
  }
}
