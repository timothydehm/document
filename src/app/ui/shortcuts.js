// The shortcuts page: the few worth learning. Every other command is found by typing its name
const SHORTCUTS = [
  [
    'Draw',
    [
      ['Its name', 'Draws it: driveway, fence, red oak'],
      ['W', 'Wall or curb'],
      ['L', 'Line'],
      ['RE', 'Rectangle'],
      ['Z', 'Outline'],
      ['G', 'Guide'],
      ['FS', 'Fill an empty space'],
      ['A', 'Straight or curved, while drawing'],
      ["12'", 'That far, or that long']
    ]
  ],
  [
    'Mark up',
    [
      ['TT', 'Note'],
      ['DI', 'Dimension'],
      ['DS', 'Measure'],
      ['SE', 'Section'],
      ['V', 'Enlarge part of a plan']
    ]
  ],
  [
    'Edit',
    [
      ['MM', 'Move'],
      ['CC', 'Copy'],
      ['OO', 'Offset'],
      ['H', 'Handles on a corner or curve'],
      ['J', 'Join'],
      ['SU', 'Subtract'],
      ['SP', 'Split'],
      ['ST', 'Straighten between two points'],
      ['OV', 'Trim overlaps: click what stays'],
      ['MA', 'Match: click what it should be the same as'],
      ['SH', 'Shadows on or off'],
      ['N', 'While dragging: bring neighbors along'],
      [['}', '{'], 'Bring above, send below'],
      [['Ctrl', 'Z'], 'Undo']
    ]
  ],
  [
    'Say what it is',
    [
      ['Brick path', 'Names the new shape you have selected'],
      ['/', 'Say anything about what is selected'],
      ['//', 'Select what is similar'],
      ['/ $12', 'Its price'],
      ["/ 6' high", 'Its height'],
      [['Shift', 'T'], 'Its row in the table, and back'],
      [['Ctrl', 'U'], 'Make it its own kind']
    ]
  ],
  [
    'Get around',
    [
      ['Space', 'Finish, or repeat the last'],
      ['Esc', 'Cancel'],
      [['[', ']'], 'Open or close the sheets, the table'],
      [['\u2191', '\u2193'], 'Sheet before, sheet after'],
      [['Shift', 'Z'], 'The whole page. Again: what is selected'],
      ['Tab', 'Last sheet, and back again'],
      [['3', 'Space'], 'Go to sheet 3'],
      ['Shift', 'Hold to keep it straight'],
      [['Shift', 'X'], 'Draw square to an angled site, and back'],
      ['AV', 'Adjust view: move the plan on its sheet, or set its scale'],
      ['Drag right', 'Select what is fully inside'],
      ['Drag left', 'Select everything it touches'],
      [['Shift', 'W'], 'Wireframe'],
      [['Shift', 'A'], 'Aerial on or off'],
      ['Magnifier', 'Turns the circle beside the pointer on or off']
    ]
  ]
];
function toggleShortcuts() {
  const open = $('#keys');
  if (open) return open.remove();
  const row = ([keys, what]) =>
      E(
        'div',
        { className: 'kr' },
        E('span', { className: 'ks' }, ...[keys].flat().map(textContent => E('kbd', { textContent }))),
        E('span', { textContent: what })
      ),
    close = () => w.remove(),
    starts = segc(
      [
        ['now', 'As typed'],
        ['line', 'On Space']
      ],
      keyMode,
      v => {
        setKeys(v);
        close();
        toggleShortcuts();
      },
      'When commands start'
    ),
    w = E(
      'div',
      { id: 'keys', role: 'dialog', ariaLabel: 'Shortcuts' },
      E(
        'div',
        { className: 'kc' },
        E('div', { className: 'kh' }, E('b', { textContent: 'Shortcuts' }), starts, B('Done', close)),
        E(
          'div',
          { className: 'kg' },
          ...SHORTCUTS.map(([textContent, l]) => E('section', {}, E('h4', { textContent }), ...l.map(row)))
        ),
        E('p', { className: 'mute', textContent: 'Type any other command by name, such as trim, mirror or array.' })
      )
    );
  w.onclick = e => {
    if (e.target === w) close();
  };
  w.onkeydown = e => {
    if (e.key !== 'Escape' && e.key !== '?') return;
    e.stopPropagation();
    e.preventDefault();
    close();
  };
  document.body.append(w);
  w.querySelector('button').focus();
}
