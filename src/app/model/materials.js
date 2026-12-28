// Materials and plants: say what a thing is, then what it is made of
// The material is what you pour, cut or buy. The finish is what is done to it after. A material has a usual finish and can have others. One thing can have a finish of its own, and so can any run of panels in a path, and it is still one path
// A new project starts with plain words and nothing else: no species, no prices, nothing from another job.
const SPECIES = new Set(['AR', 'QB', 'AC', 'PS', 'NS', 'PO', 'AL', 'JV', 'LT', 'CS', 'IG', 'SH']),
  DEF_ = defTypes(),
  defOf = id => DEF_.find(t => t.id === id),
  PLAIN_ = { botanical: '', size: '', root: '', notes: '', unit_cost: 0 };
const BASIC = () => [
    ...defTypes()
      .filter(t => !SPECIES.has(t.id) && !['concrete', 'footprint'].includes(t.id))
      .map(t => (t.plan === 'detail' ? t : { ...t, unit_cost: 0 })),
    { ...defOf('AR'), ...PLAIN_, id: 'TR', name: 'Tree', width_ft: 25, height_ft: 30 },
    { ...defOf('CS'), ...PLAIN_, id: 'SB', name: 'Shrub', width_ft: 4, height_ft: 4, spacing_ft: 4 },
    {
      ...defOf('AR'),
      ...PLAIN_,
      id: 'ET',
      name: 'Existing tree',
      width_ft: 25,
      height_ft: 35,
      mulch_ring_ft: 0,
      clear_in: 0
    }
  ],
  BASIC_ = new Map(BASIC().map(t => [t.id, t])),
  plainT = t => BASIC_.has(t.id) && sameF(BASIC_.get(t.id).name, t.name);
const TREE_W =
    'maple|oak|elm|ash|birch|beech|linden|basswood|locust|honeylocust|hackberry|sycamore|tulip|tupelo|black ?gum|cherry|crab ?apple|hawthorn|redbud|dogwood|serviceberry|hickory|walnut|willow|poplar|cottonwood|catalpa|ginkgo|sassafras|sweetgum|magnolia|mulberry|buckeye|hornbeam|ironwood|pawpaw|pear|plum|apple|peach|tree of heaven',
  EVER_W = 'pine|spruce|cedar|hemlock|fir|arborvitae|larch',
  SORTS = [
    ['evergreen', 'PS', RegExp('\\b(' + EVER_W + ')( trees?)?$', 'i')],
    ['tree', 'AR', RegExp('\\b(trees?|' + TREE_W + ')$', 'i')],
    [
      'shrub',
      'CS',
      /\b(shrubs?|bush(es)?|hedge|holly|inkberry|viburnum|hydrangea|spirea|sumac|boxwood|yew|juniper|winterberry|elderberry|ninebark|roses?|azalea|rhododendron)$/i
    ],
    ['meadow', 'meadow', /\b(meadow|prairie)$/i],
    ['lawn', 'lawn', /^(new )?(lawn|grass|turf|sod)$/i],
    [
      'perennial',
      'SH',
      /\b(grass(es)?|sedge|ferns?|perennials?|dropseed|bluestem|switchgrass|coneflower|aster|goldenrod|iris|daylil(y|ies)|hosta|sage|milkweed|groundcover|bulbs?)$/i
    ],
    ['line', 'fence', /\b(fenc(e|ing)|rail(ing)?|guardrail|gate)$/i],
    ['line', 'curb', /\b(curb|curbing|gutter)$/i],
    ['line', 'wall', /\bwall$/i],
    ['line', 'edging', /\b(edging|edge|pipe|conduit|cable|line|swale|trench drain|utility)$/i],
    ['point', 'bench', /\b(bench|tables?|chairs?|seat|couch)$/i],
    ['point', 'light', /\b(lights?|lamps?|light pole|street ?light)$/i],
    ['point', 'boulder', /\b(boulders?|rocks?|stumps?|stepping stones?)$/i],
    [
      'point',
      'bollard',
      /\b(bollards?|posts?|poles?|signs?|bins?|cans?|receptacles?|racks?|hydrant|planters?|manhole|basin|inlet|drain|mailbox|sculpture|grill|fountain|flagpole|kiosk|meter|rain barrel|spigot)$/i
    ],
    ['area', 'building', /\b(house|garage|building|shed|church|store)$/i],
    ['foot', 'footprint', /\b(porch|pergola|pavilion|gazebo|arbor|canopy|shelter|stage|playground)$/i],
    ['area', 'mulch', /\b(beds?|garden|mulch|planting)$/i]
  ],
  sortOf = n => SORTS.find(s => s[2].test(n.trim())) || ['area', 'paving'],
  // a size in front of a tree is its trunk: 10" hackberry
  trunkIn = n => {
    const m = /^\s*(\d+(?:\.\d+)?)\s*(?:"|”|in\b\.?|inch)\s*(.+)$/i.exec(n);
    return m ? { d: +m[1], n: m[2].trim() } : null;
  };
function tidFor(n) {
  let id = slug(n) || 'thing',
    i = 2,
    b = id;
  while (D.types.some(t => t.id === id) || BASIC_.has(id)) id = b + '-' + i++;
  return id;
}
function makeT(name, want) {
  name = cap1(name.trim());
  const q = trunkIn(name),
    s0 = sortOf(q ? q.n : name),
    pl = !knownAs(name, want) && ['tree', 'evergreen', 'shrub', 'perennial'].includes(s0[0]);
  if (q && pl) name = cap1(q.n);
  const has = pl && DEF_.find(t => SPECIES.has(t.id) && sameF(t.name, name));
  const kn = knownAs(name, want);
  const like = kn
      ? kn.like || 'paving'
      : want === 'tree'
        ? pl
          ? s0[1]
          : 'AR'
        : want === 'line'
          ? s0[0] === 'line'
            ? s0[1]
            : 'edging'
          : want === 'point'
            ? s0[0] === 'point'
              ? s0[1]
              : 'bollard'
            : want === 'area'
              ? ['area', 'lawn', 'meadow', 'foot'].includes(s0[0])
                ? s0[1]
                : s0[0] === 'perennial'
                  ? 'mulch'
                  : 'paving'
              : s0[1],
    d = has && (!want || want === 'tree') ? has : defOf(like),
    t = {
      ...clone(d),
      ...(d === has ? { unit_cost: 0 } : PLAIN_),
      name,
      made: '',
      finish: '',
      tag: '',
      layers: '',
      shortcut: '',
      project: 'yes',
      regular: 'yes'
    };
  t.id = PLANTS.includes(t.look) ? codeFor(name) : tidFor(name);
  if (like === 'paving') t.fill = 'none';
  if (like === 'footprint') Object.assign(t, { fill: 'gray', count: 'yes' });
  if (like === 'edging' || like === 'fence') t.width_ft = 0;
  if (d === has) t.id = D.types.some(x => x.id === has.id) ? codeFor(name) : has.id;
  if (PLANTS.includes(t.look) && !t.botanical) t.botanical = latinOf(name);
  const m =
    /^(.*?)\s*(\d+(?:\.\d+)?\s*(?:"|”)\s*(?:crushed\s+)?(?:concrete|asphalt|gravel|limestone|mulch|chips|pavers?|brick|stone))\b/i.exec(
      name
    ) ||
    (t.kind === 'area' &&
      /\b()((?:concrete |stone )?pavers?|(?:decomposed|crushed) (?:granite|limestone|stone)|concrete|asphalt|gravel|granite|bluestone|flagstone|slate|limestone|brick|stone|wood ?chips?|mulch|wood|cedar)\b/i.exec(
        name
      ));
  if (m && !PLANTS.includes(t.look) && like !== 'building') builtOf(t, m[2]);
  if (t.kind === 'area' && t.fill === 'none' && looseOf(name)) t.fill = looseOf(name);
  if (t.look === 'mulch' && plantedOf(name)) t.fill = plantedOf(name);
  if (t.kind === 'area' && t.fill === 'none') t.fill = solidOf(name) || (WATER.test(name) ? 'ripple' : 'none');
  if (t.kind === 'area' && t.fill === 'none' && hardT(t)) t.fill = TEXTURE[guessM(t)] || 'none';
  if (t.look === 'wall' && solidOf(name)) t.fill = solidOf(name);
  return kn ? asKnown(t, kn) : t;
}
const LOOKF = [
    [/paver|brick/i, 'pavers'],
    [/concrete/i, 'joints'],
    [/asphalt|rubber/i, 'gray'],
    [/gravel|limestone|crushed|decomposed|dust|\bsand/i, 'gravel'],
    [/granite|bluestone|sandstone|flagstone|slate/i, 'rock'],
    [/mulch|chip|compost|soil/i, 'mulch'],
    [/wood|deck|timber|cedar|board/i, 'boards'],
    [/stone/i, 'ashlar']
  ],
  // the texture of each material. What is more particular, a kind of stone or gravel, is read from the words above and below
  TEXTURE = {
    Wood: 'boards',
    Brick: 'pavers',
    Concrete: 'joints',
    Asphalt: 'gray',
    Stone: 'ashlar',
    'Soil and mulch': 'mulch'
  },
  // a bed is drawn as the plants its name says
  PLANTED = [
    [/\bferns?\b/i, 'fern'],
    [/grass(es)?\b|\bsedges?\b|bluestem|dropseed/i, 'long'],
    [/ground ?cover|\bivy\b|pachysandra|\bvinca\b|\bsedums?\b|\bthyme\b|wild ginger/i, 'cover']
  ],
  plantedOf = n => (PLANTED.find(([r]) => r.test(n)) || ['', ''])[1],
  // loose stone is drawn as the kind its name says
  LOOSE = [
    [/\brip ?-?rap\b/i, 'riprap'],
    [/\bpea\b/i, 'pea'],
    [/\briver ?(rock|stone|jack)|\bcobbles?\b|\bpebbles?\b/i, 'river'],
    [/\bfines?\b|decomposed|dust|screenings|\bsand\b/i, 'fines']
  ],
  WATER = /\b(pond|pool|stream|creek|lake|rill|water|water feature)$/i,
  // stone in one piece, or cut and laid. Neither ever crosses its line
  solidOf = w => {
    if (/crushed|decomposed|gravel|dust|screenings|paver|concrete|rip ?-?rap|river|\bpea\b/i.test(w)) return '';
    if (/flagstone/i.test(w)) return 'flag';
    if (/\b(boulders?|ledge|outcrop|bedrock)\b/i.test(w)) return 'rock';
    const own = /granite|bluestone|sandstone|slate|natural stone/i.test(w);
    if (!own && !(/stone/i.test(w) && /slab|wall|\bsteps?\b|tread|block|curb|coping/i.test(w))) return '';
    return own && /pav(ed|ing)|patio|walk|terrace|path|plaza|tile|floor|court/i.test(w) ? 'ashlar' : 'rock';
  },
  // set stone is not loose stone
  looseOf = w => {
    const f = !/paver|paving|tile|slab|wall|step|tread|block|curb/i.test(w) && LOOSE.find(([r]) => r.test(w));
    return f ? f[1] : '';
  },
  MADE_W = v => (MADE.find(([, r]) => r.test(v)) || [''])[0],
  catOf = m => (!m || MADEO.includes(m) || m === 'Plants' ? m : MADE_W(m) || m),
  // the plain, standard builds. These are the whole library.
  STD = {
    area: [
      '4" concrete over 4" base',
      '6" concrete over 6" base',
      '3" asphalt over 6" base',
      '3" gravel over 4" base',
      '4" crushed stone',
      '2.375" concrete pavers over 1" sand over 6" base',
      '2.25" brick over 1" sand over 6" base',
      '3" wood chips',
      '3" hardwood mulch',
      '4" topsoil',
      '12" planting soil',
      'Wood boards'
    ],
    line: [
      '6"x6" concrete',
      '12"x24" concrete',
      '8"x24" concrete',
      'Wood',
      'Cedar',
      'Chain link',
      'Steel',
      'Aluminum',
      'Brick',
      'Stone'
    ],
    point: ['Wood', 'Steel', 'Concrete', 'Stone', 'Plastic lumber']
  },
  buildText = t => (t.layers ? layText(t) : t.made || guessM(t));
function builtOf(t, v) {
  v = String(v || '').trim();
  if (!v) {
    t.layers = '';
    t.made = '';
    return;
  }
  if (t.kind === 'area' && t.look !== 'footprint' && (/\d/.test(v) || /\sover\s/i.test(v))) {
    t.layers = readLay(v, t);
    v = layersOf(t.layers)[0].name;
    t.made = MADE_W(v) || cap1(v);
    if (sameF(t.made, 'Soil and mulch') && /^(lawn|meadow)$/.test(t.look)) t.made = '';
  } else {
    const m = t.kind === 'line' && /^\s*([\d.]+)\s*["”]?\s*x\s*([\d.]+)\s*["”]?\s*(.+)$/i.exec(v);
    if (m) {
      t.width_ft = r2(+m[1] / 12);
      t.height_ft = r2(+m[2] / 12);
      if (['edging', 'fence'].includes(t.look)) t.look = 'wall';
      t.fill = 'gray';
      v = m[3];
    }
    t.layers = '';
    t.made = cap1(v);
    if (t.kind === 'line' && t.look === 'wall')
      t.fill = solidOf(t.name + ' ' + v) || (t.fill === 'rock' ? 'gray' : t.fill);
  }
  if (t.kind === 'area' && !['lawn', 'meadow', 'building', 'footprint'].includes(t.look)) {
    const words = t.name + ' ' + v,
      q = LOOKF.find(([r]) => r.test(v)),
      stone = q && (q[1] === 'gravel' || /^stones?$/i.test(v)),
      solid = /stone|granite|slate/i.test(v) && solidOf(words),
      loose =
        (stone || (q && q[1] === 'rock')) &&
        (looseOf(words) || (/gravel|crushed|decomposed/i.test(words) && 'gravel')),
      f = solid || loose ? ['', solid || loose] : q;
    if (f && f[1] !== t.fill && !(t.look === 'mulch' && PLANTED.some(([, f]) => f === t.fill))) {
      t.fill = f[1];
      delete t.piece;
    }
  }
}

let NEWT = '';
function newThing(n, want) {
  if (NEWT) unname();
  // asked for again, it is the same material
  const had = !want && D.types.find(t => t.plan !== 'detail' && sameF(t.name, (trunkIn(n) || { n }).n.trim()));
  if (had) return drawT(had);
  const t = makeT(n, want),
    q = trunkIn(n);
  D.types.push(t);
  ownTone(t);
  memo = new Map();
  NEWT = t.id;
  opt.trunk = q && PLANTS.includes(t.look) ? q.d : 0;
  drawT(t);
  say(
    'New: ' +
      t.name +
      '. ' +
      { area: 'Pick corners or drag a box.', line: 'Pick points. Right-click to finish.', point: 'Pick location.' }[
        t.kind
      ]
  );
}
// a name that was typed and never drawn is not kept
function unname() {
  const id = NEWT,
    i = D.types.findIndex(t => t.id === id);
  NEWT = '';
  if (i < 0 || D.items.some(o => o.type === id || o.starts === id)) return;
  D.types.splice(i, 1);
  memo = new Map();
  Object.keys(LU).forEach(k => LU[k] === id && delete LU[k]);
  if (opt.type === id) opt.type = 'paving';
}
function reKind(k) {
  const o = ty(opt.type),
    i = D.types.indexOf(o);
  if (i < 0) return;
  const t = makeT(o.name, k);
  if (D.types.some(x => x !== o && x.id === t.id)) t.id = tidFor(t.name);
  D.types.splice(i, 1, t);
  memo = new Map();
  NEWT = t.id;
  opt.shape = 'path';
  drawT(t);
}
const kindIs = t => (PLANTS.includes(t.look) ? 'tree' : t.kind);
// naming what you drew. If it is the only one of its kind it is renamed; if not, it becomes a thing of its own
function nameO(l, v) {
  v = v.trim();
  const t = ty(l[0].type);
  if (!v || sameF(v, t.name)) {
    if (v && v !== t.name) commit(() => (t.name = v));
    return;
  }
  const pl = PLANTS.includes(t.look),
    same = D.types.find(
      x =>
        x !== t &&
        sameF(x.name, v) &&
        x.plan !== 'detail' &&
        x.plan !== 'grade' &&
        PLANTS.includes(x.look) === pl &&
        (x.kind === 'point') === (l[0].k === 'point')
    );
  let m = '';
  commit(() => {
    const ids = new Set(l.map(o => o.id)),
      rest = D.items.filter(x => x.type === t.id && !ids.has(x.id)).length;
    l.forEach(o => {
      if (o.note !== '-') delete o.note;
    });
    if (same) {
      l.forEach(o => retype(o, same));
      joinT(same);
      m = 'One of the ' + same.name.toLowerCase() + ' now.';
    } else if (!rest && !plainT(t) && t.plan !== 'base') {
      t.tag = '';
      nameT(t, v);
    } else {
      const n =
        t.plan === 'base' || (t.look === 'lawn' && l[0].k === 'area')
          ? makeT(v, l[0].k === 'line' ? 'line' : l[0].k === 'point' ? 'point' : 'area')
          : {
              ...clone(t),
              id: pl ? codeFor(v) : tidFor(v),
              name: cap1(v),
              tag: '',
              shortcut: '',
              notes: '',
              project: 'yes',
              regular: 'yes',
              ...(pl ? PLAIN_ : {})
            };
      D.types.splice(D.types.indexOf(t) + 1, 0, n);
      memo = new Map();
      l.forEach(o => (o.type = n.id));
      if (rest)
        m =
          cap1(v) +
          ' is its own thing now. ' +
          (rest > 1 ? 'The other ' + rest + ' are' : 'The other one is') +
          ' still ' +
          t.name.toLowerCase() +
          '.';
    }
    if (!D.items.some(x => x.type === t.id)) t.project = 'no';
  });
  if (m) say(m);
}
