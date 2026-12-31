// The tools drawer: everything the program can do, pulled down from the bar at the top. It is a list to read when you
// know what you want and not what it is called, so each tool says what it does, and typing finds it by other names too.
// [command, what it does, other words for it, its key when that is not its letters]
const TOOLS = [
  [
    'Draw',
    [
      ['Line', 'One straight piece'],
      ['Polyline', 'Connected lines', 'path outline'],
      ['Rectangle', 'Two corners, or 10x20', 'box square'],
      ['Angled box', 'One side, then how deep', 'rectangle tilted'],
      ['Circle', 'Center, then radius', 'round'],
      ['Curve', 'A smooth line through points', 'spline bezier arc'],
      ['Freehand', 'Drawn by hand', 'sketch pencil'],
      ['Zone', 'An area by its corners', 'polygon outline surface'],
      ['Wall', 'Walls and curbs', 'curb edge'],
      ['Fill', 'An empty space, to its edges', 'bucket flood hatch']
    ]
  ],
  [
    'Change',
    [
      ['Move', 'From one point to another'],
      ['Copy', 'Another, somewhere else', 'duplicate'],
      ['Rotate', 'Turn it, or type the angle', 'turn spin'],
      ['Mirror', 'Flip it over a line', 'flip reflect'],
      ['Array', 'Several, evenly spaced', 'row repeat multiple pattern'],
      ['Offset', 'The same, set distance away', 'parallel border inset'],
      ['Trim', 'Cut a line where it crosses', 'cut'],
      ['Extend', 'Run a line on to the next', 'lengthen longer'],
      ['Match', 'Make it like another', 'same eyedropper style paint'],
      ['Make unique', 'Its own, not like the rest', 'separate', 'Ctrl U']
    ]
  ],
  [
    'Shape',
    [
      ['Join', 'Several into one', 'union merge combine weld'],
      ['Subtract', 'Cut one shape out of another', 'hole difference cut out'],
      ['Common', 'Only where they overlap', 'intersect'],
      ['Split', 'Cut one into two', 'divide cut slice'],
      ['Trim overlaps', 'Click which one stays', 'overlap'],
      ['Fillet', 'Round off a corner', 'round corner radius'],
      ['Straighten', 'Between two points', 'straight level'],
      ['Smooth', 'Corners into curves', 'curve soften'],
      ['Bend', 'Pull an edge into an arc', 'arc curve'],
      ['Add point', 'A new corner on an edge', 'vertex node corner']
    ]
  ],
  [
    'Mark up',
    [
      ['Label', 'Name a thing, with an arrow', 'tag callout'],
      ['Note', 'Your own words', 'text write'],
      ['Leader', 'A note with an arrow', 'arrow callout'],
      ['Revision cloud', 'A note in a cloud', 'revise markup'],
      ['Dimension', 'A length, on the sheet', 'size length distance'],
      ['Radius', 'Of a curve, on the sheet', 'diameter curve size'],
      ['Dimension everything', 'All that is selected', 'auto size'],
      ['Measure', 'A length, just to know', 'distance ruler length size'],
      ['Drainage', 'Which way it slopes', 'slope fall grade pitch water']
    ]
  ],
  [
    'Line up',
    [
      ['Axis', 'Square to an angled site', 'angle ucs orthogonal rotate', 'Shift X'],
      ['Guide', 'An endless line to follow', 'construction infinite'],
      ['Fill between guides', 'Click a space to fill it'],
      ['Ortho', 'Only level and upright', 'straight square', 'Shift O'],
      ['Snapping', 'To points and edges', 'snap', 'Shift P'],
      ['Grid', 'On or off'],
      ['Magnifier', 'A closer look, on or off', 'zoom loupe'],
      ['Wireframe', 'Outlines only', 'x-ray', 'Shift W'],
      ['Shadows', 'On or off', 'shade sun']
    ]
  ],
  [
    'Sheets',
    [
      ['Section', 'Cut through the plan', 'elevation profile cut'],
      ['Enlarge', 'Part of a plan, larger', 'viewport zoom callout blow up detail'],
      ['New detail', 'Drawn at its own scale', 'construction drawing'],
      ['Add to this sheet', 'Detail, picture or site', 'image photo aerial survey import'],
      ['Add sheet', 'Another page', 'new page'],
      ['Adjust view', 'Move or scale the plan', 'scale position viewport'],
      ['Site boundary', 'The edge of the property', 'parcel lot property'],
      ['Remove', 'Demolition', 'demolish demo'],
      ['Check set', 'What is left to fix', 'issues errors'],
      ['Add-ons', 'More tools, or your own', 'plugins extensions']
    ]
  ]
];
// what the keys do that no tool stands for
const KEYS_ = [
  ['Space', 'finish, or do the last again'],
  ['Esc', 'cancel'],
  ['Shift', 'hold to keep it straight'],
  ["12'", 'that far, or that long'],
  ['A', 'other shapes, or an arc'],
  ['L', 'once, or keep going'],
  ['/', 'say anything about what is selected'],
  ['//', 'select what is similar'],
  ['[ ]', 'sheets, table'],
  ['\u2191 \u2193', 'next sheet'],
  ['Tab', 'last sheet'],
  ['3 Space', 'sheet 3'],
  ['Shift Z', 'whole page'],
  ['Shift T', 'its row in the table'],
  ['Shift A', 'aerial'],
  ['{ }', 'below, above'],
  ['H', 'corner handles'],
  ['N', 'while dragging, bring neighbors'],
  ['Ctrl Z', 'undo'],
  ['Drag right', 'select what is inside'],
  ['Drag left', 'select what it touches']
];
const toolE = E('div', { id: 'tools', hidden: true, role: 'region', ariaLabel: 'Tools' }),
  handE = E('div', { className: 'th', hidden: true }), // the settings of the tool in hand
  toolTab = E('button', { type: 'button', id: 'tabT', className: 'dtab', textContent: 'Tools', title: 'Key ?' });
stE.append(toolE, toolTab);
toolTab.onclick = () => {
  toolTab.blur();
  toolDrawer();
};
// a setting picked there is the last thing before drawing, so the drawer gets out of the way
handE.addEventListener('click', e => e.target.closest('button') && toolDrawer(false));
const toolsOn = () => !toolE.hidden,
  comOf = n => CM.find(c => c.n === n),
  addonTools = () => CM.filter(c => c.add).map(c => [c.n, c.h || 'Add-on']);
let TOOLR = [];
function fillTools() {
  const extra = addonTools(),
    row = ([n, what, words = '', key]) => {
      const c = comOf(n),
        e = E(
          'button',
          { type: 'button', className: 'tr_' },
          E(
            'span',
            { className: 'tn' },
            E('span', { textContent: n }),
            E('kbd', { textContent: key || c.a.toUpperCase() })
          ),
          E('span', { className: 'tw', textContent: what })
        ),
        s = { t: n, h: '', e, words: (n + ' ' + words).toLowerCase(), what: what.toLowerCase(), go: () => c.run('') };
      e.onpointerdown = v => v.preventDefault();
      e.onclick = () => runSug(s);
      TOOLR.push(s);
      return e;
    };
  TOOLR = [];
  toolE.replaceChildren(
    handE,
    E(
      'div',
      { className: 'tg' },
      ...TOOLS.map(([textContent, l]) =>
        E(
          'section',
          {},
          E('h4', { textContent }),
          ...l.map(row),
          // tools from add-ons go under the shortest column
          ...(textContent === 'Line up' && extra.length
            ? [E('h4', { textContent: 'Add-ons' }), ...extra.map(row)]
            : [])
        )
      )
    ),
    E(
      'div',
      { className: 'tk' },
      ...KEYS_.map(([k, what]) => E('span', {}, E('kbd', { textContent: k }), ' ' + what)),
      E(
        'span',
        { className: 'tm' },
        'Commands start',
        segc(
          [
            ['now', 'As typed'],
            ['line', 'On Space']
          ],
          keyMode,
          v => {
            setKeys(v);
            fillTools();
          },
          'When commands start'
        )
      )
    )
  );
}
function toolDrawer(on = !toolsOn()) {
  if (on === toolsOn()) return;
  if (on) {
    printing = false;
    fillTools();
    handOver();
  }
  toolE.hidden = !on;
  mainE.classList.toggle('tools', on);
  toolTab.classList.toggle('on', on);
  toolTab.ariaExpanded = on;
  if (!on) {
    bar.value = '';
    if (document.activeElement === bar) bar.blur();
    listSug(false);
    seatTools();
    return seat();
  }
  seat();
  typeUp();
  if (!calm() && toolE.animate)
    [toolE, toolTab].forEach(e =>
      e.animate([{ transform: `translateY(${-toolE.offsetHeight}px)` }, { transform: 'none' }], {
        duration: 220,
        easing: 'cubic-bezier(.32,.72,0,1)'
      })
    );
}
// its tab hangs from the bar, or from the foot of the drawer
function seatTools() {
  toolTab.hidden = !$('#home').hidden || (!ONTOP() && !toolsOn());
  toolTab.style.top = (toolsOn() ? toolE.offsetTop + toolE.offsetHeight : BAR) - 1 + 'px';
}
// the bar itself becomes the place to type
function typeUp() {
  bar.value = '';
  findE.classList.add('top');
  bar.focus();
}
const atTop = () => findE.classList.contains('top');
// what is typed lights up the tools it could mean. Its name first, then other words for it, then what it does
function findTool(q) {
  const l = q.trim().toLowerCase(),
    at = (s, w) => s.split(/[ ,]+/).some(x => x.startsWith(w)),
    all = w =>
      TOOLR.map(s => {
        const c = comOf(s.t);
        return {
          s,
          n:
            c.a === w
              ? 5
              : s.t.toLowerCase().startsWith(w)
                ? 4
                : w.split(' ').every(x => at(s.words, x))
                  ? 3
                  : w.split(' ').every(x => at(s.words + ' ' + s.what, x))
                    ? 2
                    : 0
        };
      })
        .filter(x => x.n)
        .sort((a, b) => b.n - a.n)
        .map(x => x.s);
  return l ? all(l) : TOOLR;
}
function lightTools(i) {
  const q = !!bar.value.trim();
  TOOLR.forEach(s => {
    s.e.classList.toggle('no', q && !sug.includes(s));
    s.e.classList.toggle('on', s === sug[i]);
  });
  sug[i]?.e?.scrollIntoView({ block: 'nearest' });
}
// anywhere on the drawing puts the drawer away, and the click still counts
stE.addEventListener(
  'pointerdown',
  e => {
    if (toolsOn() && cv.contains(e.target)) toolDrawer(false);
  },
  true
);
