// Setting a picture up: how big it is, which way is straight, where north is, and matching it to the drawing.
// It all happens on the picture's own page. The drawing shows there but can't be changed
const SETUP = {
  scale: ['Scale', 'Click both ends of a length you know.', 'Click the other end.'],
  level: ['Straighten', 'Click along anything that should be straight: a wall, a deck.', 'Click farther along it.'],
  north: ['North', 'Click a point, then another one north of it.', 'Click north of it.']
};
/* two clicks set a length, a straight line or north. first: a new picture goes from one to the next */
const two = (u, first) => {
  setTool('two', { u, first });
  say(
    SETUP[u][1] +
      (u === 'scale' && D.field.per ? ' Or type the scale printed on it, like 1"=20\'.' : '') +
      (first ? ' Esc skips it.' : '')
  );
};
const twoPt = p => {
  dr.push(xy(p));
  over();
  if (dr.length < 2) return say(SETUP[T.u][2]);
  const [a, b] = dr,
    { u, first } = T;
  if (dist(a, b) * Z < 6) {
    dr.pop();
    return;
  }
  setTool('select');
  if (u === 'level') return straighten(a, b, first);
  if (u === 'north') {
    const v = V.sub(b, a);
    setNorth((Math.atan2(v[1], v[0]) * 180) / Math.PI + 90);
    return say('North set.');
  }
  const q = AS.out([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]),
    h = 16 / Z;
  TWO = [a, b];
  over();
  editAt(
    [q[0] - 60 / Z, q[1] - h, q[0] + 60 / Z, q[1] + h],
    '',
    v => {
      const n = parseLen(v);
      TWO = null;
      over();
      if (!(n > 0)) return say(v ? "Type a length, like 42'6." : '');
      scaleTo(n / dist(a, b), a, () => {
        const d = offLine(a, b);
        if (first && Math.abs(d) > 0.3) return two('level', 1);
        say(first ? READY() : 'Scale set.');
      });
    },
    { pt: 1, w: 120, name: 'Length' }
  );
  say("How long is it? Type it, like 42'6.");
};
const setNorth = d =>
    commit(() => {
      D.loc.north = r1(((((d + 180) % 360) + 360) % 360) - 180);
      D.loc.ok = { ...D.loc.ok, north: 1 };
    }),
  READY = () => (dflt() ? 'Ready. Trace the site, or draw on any sheet.' : 'Ready. Draw on any sheet.');
// how far a line is from level or upright, whichever is nearer, in degrees
const offLine = (a, b) => {
  const v = AS.R(V.sub(b, a));
  return norm90((-Math.atan2(v[1], v[0]) * 180) / Math.PI);
};
const scaleTo = (k, at_, then) =>
  turnPhoto([at_, V.add(at_, [100, 0])], [at_, V.add(at_, [100 * k, 0])], { sc: 1 })
    .then(() => {
      fitRef();
      then ? then() : say('Scale set.');
    })
    .catch(e => say('Scale failed. ' + e.message));
// typed while one of these is in hand: the printed scale of a PDF, or an angle
function typedTwo(v) {
  if (T.u === 'level') {
    const a = parseFloat(v);
    return isFinite(a) ? (setTool('select'), turnPic(-a)) : say('Type an angle, like 12.');
  }
  const m = T.u === 'scale' && v.replace(/[”″]/g, '"').match(/^([\d.\s/]+)"?\s*=\s*(.+)$/),
    on_ = m && parseLen(m[1].trim() + '"'),
    real_ = m && parseLen(m[2]);
  if (!(on_ > 0 && real_ > 0)) return say(SETUP[T.u][1]);
  if (!D.field.per) return say('A printed scale only works with a PDF. Click both ends of a known length.');
  const { first } = T,
    o = photoOf();
  setTool('select');
  scaleTo(real_ / on_ / D.field.per, [o.x + o.w / 2, o.y + o.h / 2], first ? () => two('level', 1) : 0);
}

// a picture comes in with north up, so north turns with it, unless you have set north yourself or another picture was here first
const northFor = d => (+D.loc.north || (D.loc.ok && D.loc.ok.north) || unders().length > 1 ? null : d);
/* what turns: the picture alone when there was a drawing before it. The whole job when the drawing was traced from the picture, or nothing is drawn yet */
const turnsAll = f => {
  const l = D.items.filter(o => !o.only);
  if (f.at === undefined || f.fit) return true;
  if (l.some(o => o.id >= f.at) || (f.lot0 && !dflt())) return true;
  return !l.length && dflt() && unders().length < 2;
};
function straighten(a, b, first) {
  const d = offLine(a, b);
  if (Math.abs(d) < 0.05) return say(first ? READY() : 'Already straight.');
  turnPic(d, first);
}
function turnPic(d, first) {
  const f = D.field,
    o = photoOf(),
    c = [o.x + o.w / 2, o.y + o.h / 2],
    e = [1200, 0],
    done = s => say(first ? READY() : s);
  if (turnsAll(f)) {
    turnAll(d);
    return done(D.items.length ? 'Straightened. Your drawing turned with it.' : 'Straightened.');
  }
  turnPhoto([c, V.add(c, e)], [c, V.add(c, V.rot(e, rad(d)))], {}, northFor(d))
    .then(() => {
      fitRef();
      done('Straightened. Your drawing stayed where it was.');
    })
    .catch(x => say('Turning failed. ' + x.message));
}
/* turning is for the whole job: the sheets turn together, and nothing drawn moves on the ground */
function turnAll(d) {
  const N_ = n => r1_((((+n || 0) + d + 540) % 360) - 180),
    r1_ = n => Math.round(n * 100) / 100;
  commit(() => {
    const was = new Map(D.lays.map(l => [l.id, +l.turn || 0]));
    D.lays.forEach(l => {
      if (l.par == null) l.turn = N_(l.turn);
    });
    D.frames
      .filter(f => f.t === 'view' && !f.map && f.src)
      .forEach(f => {
        const p = byId(+f.set),
          l = p && layOf(p);
        if (!l || l.par != null || Math.abs((was.get(l.id) || 0) - (+f.turn || 0)) > 0.01) return;
        const c = [(f.src[0] + f.src[2]) / 2, (f.src[1] + f.src[3]) / 2],
          q = V.rot(c, rad(d)),
          w = (f.src[2] - f.src[0]) / 2,
          h = (f.src[3] - f.src[1]) / 2;
        f.src = [q[0] - w, q[1] - h, q[0] + w, q[1] + h].map(r2);
        f.turn = N_(f.turn);
      });
  });
  if (REFV) fitRef();
  else jump(ap);
  render();
  under_();
}

/* matching: a spot on the picture, then the same spot on the drawing, puts it in place. A second pair turns and sizes it, and shows it as you go */
let MATCH = null; // the picture and what it is matched to, together
const canMatch = () => unders().length > 1 || !dflt() || D.items.some(o => !o.only);
function matchPic() {
  const o_ = unders()[1],
    pts = [
      ...(o_ ? [(f => [f.x, f.y, f.x + f.w, f.y + f.h])(o_.adj || o_)] : []),
      ...(!o_ || !dflt() ? [siteB()] : []),
      ...here()
        .filter(o => !o.only)
        .map(o => bounds(o))
    ].flatMap(b => corners(b).map(AS.out)),
    b = refBox(),
    q = bbox([[b[0], b[1]], [b[2], b[3]], ...pts]);
  MATCH = q;
  setTool('align');
  fitTo(q);
  say('Click a spot on the picture, then the same spot on ' + (o_ ? 'the other picture' : 'your drawing') + '.');
}
function matchPt(p) {
  dr.push(xy(p));
  over();
  const [a, b, c, d] = dr,
    e = [1200, 0];
  if (dr.length === 2)
    return turnPhoto([a, V.add(a, e)], [b, V.add(b, e)], { fit: 1 }).then(() => {
      T = { k: 'align', one: 1 };
      dr = [b, b];
      opts();
      over();
      say('In place. To turn or size it, click a second spot. Or Enter.');
    });
  if (dr.length === 4) {
    if (dist(b, c) * Z < 6 || dist(b, d) * Z < 6) {
      dr.length = 2;
      return say('Too close to the first spot. Click one farther away.');
    }
    setTool('select');
    return turnPhoto([b, c], [b, d], { sc: 1, fit: 1 }, northFor((ang(V.sub(c, b), V.sub(d, b)) * 180) / Math.PI))
      .then(() => {
        fitRef();
        say('Matched.');
      })
      .catch(x => say('Matching failed. ' + x.message));
  }
  say(dr.length === 3 ? 'Click where it belongs.' : 'Click where that spot belongs.');
}
// the picture follows the second pair before it is set down
function matchLook() {
  const g = $('#pic_');
  if (!g) return;
  let m = '';
  if (T.k === 'align' && dr.length === 3 && Math.abs(Z - rZ) < 1e-9) {
    const at_ = q => V.sub(S(q), V.sub(off, rO)),
      [c, a, b] = [dr[1], dr[2], cur].map(at_),
      k = dist(b, c) / dist(a, c);
    if (k > 0.02 && k < 50)
      m = `translate(${c.map(r2)}) rotate(${r2((ang(V.sub(a, c), V.sub(b, c)) * 180) / Math.PI)}) scale(${r3_(k)}) translate(${c.map(n => r2(-n))})`;
  }
  g.setAttribute('transform', m);
}
const r3_ = n => +n.toFixed(5);
function matchGhost() {
  if (!dr.length) return '';
  const dot = q => `<circle cx="${q[0]}" cy="${q[1]}" r="4.5" fill="${RED}" stroke="#fff" stroke-width="1.5"/>`,
    l = (a, b) => `<path d="M${a}L${b}" stroke="${RED}" stroke-width="1.6"/>`,
    q = dr.map(S);
  if (T.one) return dot(q[1]) + (q[2] ? l(q[2], S(cur)) + dot(q[2]) : '');
  return q[1] ? '' : l(q[0], S(cur)) + dot(q[0]);
}

const northNow = () => {
  const n = ((Math.round((+D.loc.north || 0) + (+layOf(page()).turn || 0)) % 360) + 360) % 360;
  const q = Math.round(n / 90) % 4,
    d = Math.abs(((n - q * 90 + 540) % 360) - 180);
  return d <= 15 ? (d > 1 ? 'About ' : '') + ['up', 'right', 'down', 'left'][q] : n + '\u00b0 from up';
};
const scaled = f => !!(f.sc || f.adj || (f.at === undefined && D.items.some(o => !o.only) && !dflt()));
/* a picture's settings, in the same place and the same form as a sheet's */
function under_() {
  refE.hidden = !REFV || !D.field;
  if (refE.hidden) return;
  const f = D.field,
    o = photoOf(),
    btn = (t, g, c = '') => {
      const b = E('button', { type: 'button', className: c, textContent: t });
      b.onclick = () => g(b);
      return b;
    },
    row = (l, t, g, c) => lineS(l, btn(t, g, c)),
    act = (t, g) => btn(t, g, 'ac_'),
    turn = Math.round((((+layOf(page()).turn || 0) + (+f.t || 0)) % 360) * 10) / 10,
    N = pickList(
      [
        ['', cap1(northNow())],
        [0, 'Up'],
        [90, 'Right'],
        [180, 'Down'],
        [270, 'Left'],
        ['p', 'Click it on the picture']
      ],
      '',
      v => (v === 'p' ? two('north') : v !== '' && (setNorth(+v - (+layOf(page()).turn || 0)), under_()))
    ),
    has = f.pts.length,
    ms = f.d.some(d => d.len > 0);
  refE.replaceChildren(
    E('span', { className: 'hd_', textContent: 'Settings' }),
    row('Name', refName(f), b =>
      scrib(b, refName(f), v => {
        if (v.trim()) commit(() => (f.name = v.trim()));
        strip();
      })
    ),
    row(
      'Scale',
      !scaled(f)
        ? 'Set'
        : f.per
          ? '1" = ' + fmt(f.per).replace(/-0"$/, '')
          : fmt(o.w).replace(/-\d.*$/, '') + ' wide',
      () => two('scale'),
      scaled(f) ? '' : 'ask_'
    ),
    row('Straighten', turn + '\u00b0', () => two('level')),
    lineS('North', N),
    ...(dflt() ? [row('Site', 'Trace', () => drawParcel())] : []),
    E(
      'div',
      { className: 'more_' },
      ...(canMatch() ? [act('Match to ' + (unders()[1] && dflt() ? 'the other picture' : 'drawing'), matchPic)] : []),
      act(has ? 'Add measured points' : 'Fit to measurements', () => {
        seeOrig = true;
        setTool('pin');
        say('Click spots you measured between. Enter to finish, then type each distance.');
      }),
      ...(ms && !f.adj
        ? [
            act('Fit', () =>
              adjust().then(() => {
                render();
                under_();
              })
            )
          ]
        : []),
      ...(f.adj
        ? [
            act(seeOrig ? 'Show fitted' : 'Show original', () => {
              seeOrig = !seeOrig;
              render();
              under_();
            })
          ]
        : []),
      act('Add another picture', () => pickFile('image/*,.pdf', g => bring(g))),
      act('Remove', () => {
        const n = refName(f);
        commit(() => {
          const l = unders().filter(x => x !== f);
          D.field = l[0] || null;
          D.more = l.slice(1);
        });
        goPage(page());
        say(n + ' removed.');
      })
    )
  );
}
let TWO = null; // the line just drawn, while its length is typed

// drawing happens on the sheets, with the picture under them
function drawOn() {
  if (!REFV) return;
  LT.add(REFV);
  goPage(page());
}
const ON_PIC = (k, x) => ['select', 'two', 'align', 'pin', 'measure'].includes(k) || (k === 'draw' && x.par);
