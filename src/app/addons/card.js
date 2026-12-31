// The list of add-ons: turn one on or off, bring one in, or get the guide to hand to an AI
function addonCard(bad = '') {
  if ($('#adds')) $('#adds').remove();
  const close = () => w.remove(),
    copyB = (label, t, on) => {
      const b = B(label, async () => (b.textContent = (await copyT(t)) ? 'Copied' : 'Copy blocked by browser'), on);
      return b;
    },
    says = a =>
      a.err ||
      [
        a.def && a.def.about,
        a.def && a.def.commands.length && 'Type: ' + a.def.commands.map(c => c.name.toLowerCase()).join(', ') + '.',
        a.def &&
          a.def.materials.length &&
          'Draws: ' + a.def.materials.map(m => m.name.toLowerCase()).join(', ') + '.',
        !a.def && 'Off.'
      ]
        .filter(Boolean)
        .join(' '),
    row = a => {
      const i = E('input', { type: 'checkbox', checked: a.on, ariaLabel: 'Use ' + a.key });
      i.onchange = () => turnAddon(a, i.checked).then(() => addonCard());
      return E(
        'div',
        { className: 'ar_' },
        E(
          'label',
          {},
          i,
          E('b', { textContent: a.def ? a.def.name : cap1(a.key.replace(/-/g, ' ')) }),
          E('span', {
            className: 'mute',
            textContent:
              { tool: 'comes with the tool', folder: 'in your folder', mine: '' }[a.from] ||
              (a.def && a.def.by ? 'by ' + a.def.by : '')
          })
        ),
        E('p', { className: a.err ? 'bad_' : 'mute', textContent: says(a) }),
        E(
          'div',
          { className: 'ab_' },
          copyB('Copy its file', a.src),
          ...(a.from === 'mine' ? [B('Remove', () => dropAddon(a).then(() => addonCard()))] : [])
        )
      );
    },
    take = async t => {
      const a = await addAddon(t);
      addonCard(a && a.err ? 'It wasn’t added. ' + a.err : '');
      if (a && a.def) say(a.def.name + ' is on.');
    },
    box = E('textarea', { rows: 5, spellcheck: false, placeholder: 'Paste an add-on here', ariaLabel: 'An add-on' });
  box.onpaste = () => setTimeout(() => box.value.trim() && take(box.value));
  const w = E(
    'div',
    { id: 'adds', role: 'dialog', ariaLabel: 'Add-ons' },
    E(
      'div',
      { className: 'kc' },
      E('div', { className: 'kh' }, E('b', { textContent: 'Add-ons' }), B('Done', close)),
      ...ADDS_.map(row),
      E('h4', { textContent: 'Add one' }),
      box,
      ...(bad ? [E('p', { className: 'bad_', role: 'alert', textContent: bad })] : []),
      E(
        'div',
        { className: 'ab_' },
        B('Add what is pasted', () => box.value.trim() && take(box.value)),
        B('Choose a file', () => pickFile('.js,.txt', async f => take(await f.text())))
      ),
      E('h4', { textContent: 'Make one' }),
      E('p', {
        className: 'mute',
        textContent:
          'Copy the guide, paste it to an AI such as Claude, and say what you want, such as “a command that lays out bike racks”. Paste what it writes above.'
      }),
      E('div', { className: 'ab_' }, copyB('Copy the guide', ADDON_FILES.guide, true)),
      E('p', {
        className: 'mute',
        textContent:
          'Add-ons can’t reach the internet, your files or your other projects. They only hand back shapes, and one Undo takes them away. With a folder chosen, files in its “add-ons” folder show here too, off until you turn them on.'
      })
    )
  );
  w.onclick = e => {
    if (e.target === w) close();
  };
  w.onkeydown = e => {
    e.stopPropagation();
    if (e.key === 'Escape') close();
  };
  document.body.append(w);
  w.querySelector('.kh button').focus();
}
