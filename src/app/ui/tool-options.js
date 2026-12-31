// The bar for the tool in hand
function opts() {
  if (T.k !== 'draw' || SZT !== opt.type) opt.w = 0;
  SZT = T.k === 'draw' ? opt.type : '';
  optsTool();
  optsSize();
  optsGuide();
  handOver();
}
// the bar says what is in hand and what to do next, and nothing else. Its settings are at the top of the tools drawer.
// What has to be answered or closed stays in the bar
const quiet = () =>
  ONTOP() &&
  !['select', 'adjust', 'overlaps', 'two', 'align', 'pin'].includes(T.k) &&
  !(T.k === 'draw' && NEWT === opt.type);
function handOver() {
  const b = $('#opts'),
    on = quiet();
  mainE.classList.toggle('quiet', on);
  if (!on) {
    handE.replaceChildren();
    handE.hidden = true;
    return;
  }
  if (!b.children.length || b.querySelector('.inhand')) return;
  const kids = [...b.childNodes].filter(e => !(e.matches && e.matches('b'))),
    name =
      T.k === 'draw' && !T.par
        ? ty(opt.type).name
        : T.k === 'text'
          ? opt.cloud
            ? 'Cloud'
            : opt.arrow
              ? 'Leader'
              : 'Note'
          : { dim: 'Dimension', radius: 'Radius' }[T.k] || b.querySelector('b')?.textContent || '',
    t = B(name, () => toolDrawer(), false, 'Its settings are in Tools');
  t.classList.add('inhand');
  b.replaceChildren(t);
  handE.replaceChildren(E('b', { textContent: name }), ...kids);
  handE.hidden = !kids.length;
  if (toolsOn()) seatTools();
}
function optsTool() {
  const b = $('#opts');
  b.replaceChildren();
  const again = () => (loopOf() ? [loopBtn()] : []),
    re = () => {
      dr = [];
      setTool('draw', T.par ? { par: 1 } : {});
    },
    done = B(BACK && byId(BACK) ? 'Back to ' + byId(BACK).title : 'Done', () => setTool('select'));
  if (T.k === 'draw') {
    const t = ty(opt.type),
      k = T.par ? 'area' : t.kind;
    if (T.par) b.append(E('b', { textContent: 'Site boundary' }));
    else if (NEWT === t.id && !usedT().has(t.id))
      b.append(
        E('b', { textContent: t.name }),
        segc(
          [
            ['area', 'Area'],
            ['line', 'Line'],
            ['point', 'Object'],
            ['tree', 'Plant']
          ],
          kindIs(t),
          v => reKind(v),
          'What kind of thing'
        )
      );
    else
      b.append(
        swatch(t),
        typePick(
          opt.type,
          v => {
            const t_ = ty(v);
            LU[(t_.plan === 'detail') + (t_.kind === 'area' ? 'area' : t_.width_ft ? 'wall' : 'line')] = v;
            if (ty(v).kind !== ty(opt.type).kind) opt.shape = 'path';
            opt.type = v;
            opt.fill = false;
            re();
          },
          fitsT
        )
      );
    if (k === 'point' && !onDetail())
      b.append(
        segc(
          [
            [false, 'One'],
            ['row', 'In a row'],
            [true, 'Fill']
          ],
          opt.fill,
          v => {
            opt.fill = v;
            re();
          },
          'How to place'
        )
      );
    if (k === 'area' || k === 'line')
      b.append(
        segc(
          [
            ['path', k === 'line' ? 'Line' : 'Outline'],
            ['curve', 'Curve'],
            ['free', 'Freehand'],
            ['box', 'Box'],
            ...(T.par ? [] : [['tilt', 'Angled box']]),
            ['circle', 'Circle'],
            ...(!T.par && ((D.guides || []).length || opt.shape === 'cell') ? [['cell', 'Between guides']] : [])
          ].filter(x => !T.par || !['curve', 'free'].includes(x[0])),
          opt.shape,
          v => {
            opt.shape = v;
            SH.set(opt.type, v);
            re();
          },
          'Shape'
        )
      );
    if (k === 'line' && t.width_ft)
      b.append(
        segc(
          [
            [-1, 'Left'],
            [0, 'Center'],
            [1, 'Right']
          ],
          opt.al || 0,
          v => {
            opt.al = v;
            opts();
            say('Wall ' + (v ? 'to the ' + (v > 0 ? 'right' : 'left') + ' of' : 'centered on') + ' line.');
          },
          'Side'
        )
      );
    if (kindNow() === 'fill' || ((k === 'line' || k === 'area') && opt.shape === 'path'))
      b.append(
        B(
          'Arc',
          () => {
            arcOn = !arcOn;
            opts();
            over();
          },
          arcOn,
          'Key: A'
        )
      );
    if (dr.length > 1 && !['tilt', 'cell'].includes(opt.shape) && !(k === 'area' && !pathy()))
      b.append(
        ...(k === 'line' || rowNow() ? [B('Close', () => finish(true))] : []),
        B('Finish', () => finish(k === 'area'), true)
      );
    else b.append(...again(), done);
  } else if (T.k === 'text')
    b.append(
      segc(
        [
          ['t', 'Text'],
          ['a', 'Arrow'],
          ['c', 'Cloud']
        ],
        opt.cloud ? 'c' : opt.arrow ? 'a' : 't',
        m => {
          const v = m === 'a';
          opt.cloud = m === 'c';
          opt.arrow = v;
          dr = [];
          opts();
          over();
          say(v ? 'Pick arrow point, then text location.' : HINT.text);
        },
        'Note style'
      ),
      pickList(
        Object.keys(TXT).map(k => [k, k]),
        opt.size,
        v => (opt.size = v),
        'Text size'
      ),
      ...again(),
      done
    );
  else if (T.k === 'dim' || T.k === 'radius')
    b.append(
      segc(
        [
          ['dim', 'Distance'],
          ['radius', 'Radius']
        ],
        T.k,
        v => setTool(v),
        'Kind'
      ),
      ...again(),
      done
    );
  else if (D.edit && T.k === 'select')
    b.append(
      E('b', { textContent: 'Editing ' + ty(D.edit.type).name }),
      B('Done', () => doneEdit(), true),
      B('Cancel', () => doneEdit(true))
    );
  else if (bend)
    b.append(
      E('b', { textContent: 'Bend edges' }),
      B(
        'Done',
        () => {
          bend = false;
          opts();
          over();
          panel();
          say('');
        },
        true
      )
    );
  else if (T.k === 'select' && ds)
    b.append(E('b', { textContent: 'Working in ' + byId(ds).title }), B('Done', goOut, true));
  else if (T.k === 'select' && LENS.size)
    b.append(
      E('b', { textContent: cap_(lensN()) + ' laid over' }),
      B(
        'Lift off',
        () => {
          sel.clear();
          opts();
          panel();
          over();
          strip();
        },
        true
      )
    );
  else if (T.k === 'section' && BACK) b.append(E('b', { textContent: 'Section' }), done);
  else if (!['select', 'section'].includes(T.k))
    b.append(
      E('b', {
        textContent:
          {
            addon: T.c?.name,
            adjust: 'Adjust view',
            movepar: 'Move the site',
            rotate: { sheet: 'Rotate the drawing', site: 'Rotate the site' }[T.w || whatFor()],
            view: 'Enlarge',
            fall: 'Drainage',
            two: SETUP[T.u]?.[0],
            pin: 'Fit to measurements',
            align: 'Match',
            knit: { join: 'Join', take: 'Subtract', common: 'Common' }[T.op],
            addpt: 'Add point',
            straight: 'Straighten',
            overlaps: 'Trim overlaps',
            space: T.grow ? 'Grow' : 'Fill: ' + ty(opt.type).name
          }[T.k] || T.k[0].toUpperCase() + T.k.slice(1)
      }),
      ...(T.k === 'rotate'
        ? [
            B('90° left', () => spinAll(-90, dr[0] && xy(dr[0]))),
            B('90° right', () => spinAll(90, dr[0] && xy(dr[0]))),
            ...((T.w || whatFor()) === 'sheet'
              ? [
                  B(
                    'Level to an edge',
                    () => {
                      T.level = !T.level;
                      dr = [];
                      opts();
                      over();
                      say(T.level ? 'Pick an edge to level.' : 'Pick rotation point.');
                    },
                    T.level
                  )
                ]
              : [])
          ]
        : []),
      ...(T.k === 'two' && T.u === 'level'
        ? [-90, 90].map(d =>
            B(d < 0 ? '90° left' : '90° right', () => {
              const { first } = T;
              setTool('select');
              turnPic(d, first);
            })
          )
        : []),
      ...(T.k === 'adjust' ? adjBar(B) : []),
      ...(T.k === 'overlaps' && overlapsNow().length ? [B('Trim all', cutRest)] : []),
      ...again(),
      done
    );
  if (ptOn()) b.append(B('Delete this point', cutPt));
  if (T.k !== 'select' || bend) b.scrollLeft = 0;
}

/* a size while you draw */
let SZT = '';
const sizeOf = t =>
  t.kind === 'point'
    ? PLANTS.includes(t.look) || /round|bollard|boulder|pot/i.test(t.look + t.name)
      ? 'Diameter'
      : 'Width'
    : t.kind === 'line' && !thin_(t) && (t.width_ft || !D.items.some(o => o.type === t.id))
      ? 'Width'
      : '';
const canSize = () =>
    T.k === 'draw' &&
    !T.par &&
    !onDetail() &&
    !ds &&
    !!ty(opt.type) &&
    !isG({ type: opt.type }) &&
    sizeOf(ty(opt.type)),
  setSz = n => {
    const t = ty(opt.type),
      used = D.items.some(o => o.type === t.id && !o.only);
    if (!(n > 0)) return;
    if (used) {
      opt.w = Math.abs(n / 12 - t.width_ft) < 0.02 ? 0 : r2(n / 12);
      say(opt.w ? 'Next: ' + fmt(n) + '.' : 'Back to ' + fmt(n) + '.');
    } else {
      opt.w = 0;
      t.width_ft = r2(n / 12);
      memo = new Map();
      say(t.kind === 'point' ? fmt(n) + '. Pick location.' : fmt(n) + ' wide. Pick points.');
    }
    opts();
    over();
  };

function optsSize() {
  const n = canSize();
  if (!n) return;
  const t = ty(opt.type),
    v = opt.w || t.width_ft,
    i = E('input', { value: v ? fmt(v * 12) : '', placeholder: "like 5'", ariaLabel: n });
  i.size = 7;
  i.onfocus = () => i.select();
  i.onkeydown = k => {
    k.stopPropagation();
    if (k.key === 'Enter' || k.key === 'Escape') {
      k.preventDefault();
      i.blur();
    }
  };
  i.onchange = () => setSz(parseLen(i.value));
  const b = $('#opts'),
    l = E('label', { className: 'sz' }, n, i),
    at = b.children[1];
  at ? at.after(l) : b.append(l);
}
