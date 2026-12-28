// What a new project starts with: line weights, text sizes, materials, plants and sheet types
const LOOK = {
  lawn: { dots: 0.2 },
  meadow: { tuft: 0.2 },
  mulch: { h: [[45, 0.14]] },
  soil: { h: [[-45, 0.09]] },
  paving: {
    h: [
      [0, 0.25],
      [90, 0.25]
    ]
  },
  gravel: { dots: 0.07 },
  concrete: { h: [[45, 0.3]] },
  building: { h: [[45, 0.08]] },
  fence: {},
  bollard: {},
  footprint: {},
  wall: {},
  edging: {},
  property: { dash: [0.5, 0.08, 0.08, 0.08, 0.08, 0.08] },
  centerline: { dash: [0.6, 0.08, 0.12, 0.08] },
  sketch: {},
  tree: {},
  evergreen: {},
  shrub: {},
  perennial: {},
  bench: {},
  boulder: {},
  light: {},
  dconc: {},
  dstone: { pebble: 0.085 },
  dgravel: { pebble: 0.07 },
  earth: { earth: 0.17 },
  dfill: { h: [[45, 0.075]] },
  dcomp: {
    h: [
      [45, 0.045],
      [-45, 0.045]
    ]
  },
  dsoil: { dots: 0.05 },
  dmulch: { h: [[20, 0.05]] },
  dwood: { h: [[0, 0.04]] },
  dother: {},
  dline: {},
  dhide: { dash: [0.07, 0.045] },
  block: {},
  grade: { dash: [0.05, 0.05] },
  spot: {},
  contour: { dash: [0.09, 0.05] },
  person: {},
  seated: {},
  treeside: {}
};
const PLANS = {
    ground: 'Surfaces',
    furnish: 'Furnishings',
    plant: 'Planting',
    grade: 'Grading',
    base: 'Base',
    detail: 'Details'
  },
  PLANTS = ['tree', 'evergreen', 'shrub', 'perennial'];
const TC0 = [
    'id',
    'name',
    'plan',
    'group',
    'kind',
    'look',
    'weight',
    'order',
    'color',
    'layers',
    'base_past_edge_in',
    'width_ft',
    'height_ft',
    'spacing_ft',
    'mulch_ring_ft',
    'clear_in',
    'unit_cost',
    'botanical',
    'size',
    'root',
    'notes'
  ],
  TC = [
    ...TC0.filter(k => k !== 'color'),
    'fill',
    'tone',
    'shortcut',
    'project',
    'regular',
    'rise_ft',
    'run',
    'drain_pct',
    'tag',
    'thick_in',
    'piece',
    'finish',
    'made',
    'count',
    'aside',
    'ownkey'
  ];
const FILLS = {
    none: 'None',
    gray: 'Light gray',
    dark: 'Dark gray',
    joints: 'Cut joints',
    pavers: 'Pavers, running bond',
    stack: 'Pavers, grid',
    herring: 'Pavers, herringbone',
    basket: 'Pavers, basketweave',
    flag: 'Flagstone',
    ashlar: 'Cut stone, mixed sizes',
    rock: 'Natural stone',
    boards: 'Boards',
    cobble: 'Cobblestone',
    grid: 'Grass pavers',
    courses: 'Brick on edge',
    timbers: 'Timbers',
    gabion: 'Gabion baskets',
    concrete: 'Concrete',
    gravel: 'Gravel',
    fines: 'Fine gravel',
    pea: 'Pea gravel',
    river: 'River stone',
    riprap: 'Riprap',
    chips: 'Mulch',
    grass: 'Grass',
    drifts: 'Meadow',
    long: 'Long grass',
    fern: 'Ferns',
    cover: 'Groundcover',
    ripple: 'Water',
    stipple: 'Dots',
    tufts: 'Tufts',
    stone: 'Pebbles',
    earth: 'Earth',
    across: 'Fine lines',
    diagonal: 'Diagonal lines',
    cross: 'Crosshatch',
    mulch: 'Slashes',
    lawn: 'Small tufts'
  },
  // how the list of patterns is split up
  FILLG = {
    Built: [
      'joints',
      'pavers',
      'stack',
      'herring',
      'basket',
      'flag',
      'ashlar',
      'rock',
      'cobble',
      'grid',
      'boards',
      'concrete',
      'courses',
      'timbers',
      'gabion'
    ],
    'Natural texture': [
      'gravel',
      'fines',
      'pea',
      'river',
      'riprap',
      'chips',
      'grass',
      'long',
      'fern',
      'cover',
      'drifts',
      'ripple',
      'earth'
    ],
    'Light marks': ['stipple', 'tufts', 'stone'],
    Lines: ['across', 'diagonal', 'cross']
  },
  FILL = {
    meadow: 'tufts',
    mulch: 'mulch',
    lawn: 'lawn',
    gravel: 'gravel',
    paving: 'joints',
    concrete: 'gray',
    building: 'gray',
    footprint: 'gray',
    wall: 'gray',
    curb: 'gray',
    dsub: 'earth',
    dfill: 'diagonal',
    dsoil: 'stipple',
    dcomp: 'cross',
    dmulch: 'diagonal',
    dgravel: 'stone',
    dstone: 'stone',
    dball: 'stipple',
    dwood: 'across',
    dsand: 'stipple',
    dpave: 'gray',
    dasph: 'dark',
    dconc: 'gray',
    dwall: 'dark',
    dsteel: 'dark'
  };
const TN = new Set([
  'order',
  'base_past_edge_in',
  'width_ft',
  'height_ft',
  'spacing_ft',
  'mulch_ring_ft',
  'clear_in',
  'unit_cost',
  'rise_ft',
  'run',
  'drain_pct',
  'thick_in'
]);
const DT = [
  ['dsub', 'Compacted subgrade', 'area', 'earth', 'fine', 0, '#ffffff'],
  ['dfill', 'Clean fill', 'area', 'dfill', 'fine', 1, '#ffffff'],
  ['dsoil', 'Planting soil', 'area', 'dsoil', 'light', 2, '#ffffff'],
  ['dcomp', 'Compost', 'area', 'dcomp', 'light', 3, '#ffffff'],
  ['dmulch', 'Mulch', 'area', 'dmulch', 'light', 3, '#ffffff'],
  ['dgravel', 'Gravel', 'area', 'dgravel', 'light', 4, '#ffffff'],
  ['dstone', 'Crushed stone', 'area', 'dstone', 'light', 4, '#ffffff'],
  ['dsand', 'Sand', 'area', 'dsoil', 'light', 4, '#ffffff'],
  ['dball', 'Root ball', 'area', 'dsoil', 'medium', 5, '#e4e4e4'],
  ['dwood', 'Timber', 'area', 'dwood', 'medium', 6, '#ffffff'],
  ['dconc', 'Concrete', 'area', 'dconc', 'medium', 7, '#dcdcdc'],
  ['dpave', 'Unit pavers', 'area', 'dconc', 'light', 7, '#dcdcdc'],
  ['dasph', 'Asphalt', 'area', 'dconc', 'medium', 7, '#6b6b6b'],
  ['dwall', 'Concrete wall', 'area', 'dconc', 'medium', 7, '#6b6b6b'],
  ['dsteel', 'Steel', 'area', 'dconc', 'medium', 8, '#2b2b2b'],
  ['dother', 'Plain shape', 'area', 'dother', 'medium', 6, '#ffffff'],
  ['dcut', 'Cut line', 'line', 'dline', 'cut', 0, ''],
  ['dobj', 'Object line', 'line', 'dline', 'medium', 0, ''],
  ['dfine', 'Fine line', 'line', 'dline', 'fine', 0, ''],
  ['dhide', 'Hidden line', 'line', 'dhide', 'light', 0, ''],
  ['dgrade', 'Grade line', 'line', 'dline', 'heavy', 0, ''],
  ['dman', 'Person, 5\'-8"', 'point', 'person', 'light', 0, '', 2, 5.67],
  ['dsit', 'Person, seated', 'point', 'seated', 'light', 0, '', 2.6, 4.3],
  ['dtree', 'Tree from the side', 'point', 'treeside', 'light', 0, '', 14, 20]
].map(([id, name, kind, look, weight, order, color, w = 0, h = 0]) => [
  id,
  name,
  'detail',
  kind === 'area' ? 'Detail materials' : kind === 'line' ? 'Detail lines' : 'Detail figures',
  kind,
  look,
  weight,
  order,
  color,
  '',
  0,
  w,
  h,
  w,
  0,
  0,
  0
]);
const TO_ = '1.25" or 2" cal.',
  GO_ = '10 or 15 gal.',
  SPEC0 = {
    AR: ['Acer rubrum', TO_, GO_],
    QB: ['Quercus bicolor', TO_, GO_],
    AC: ['Amelanchier canadensis', TO_, GO_, 'Multi-stem, minimum 3 leaders'],
    PS: ['Pinus strobus', "5-6' ht.", 'B&B'],
    NS: ["Nyssa sylvatica 'Firestarter'", TO_, GO_],
    PO: ['Platanus occidentalis', TO_, GO_],
    AL: ['Amelanchier laevis', TO_, GO_, 'Multi-stem, minimum 3 leaders'],
    JV: ["Juniperus virginiana 'Emerald Sentinel'", "5-8' ht.", GO_],
    LT: ['Liriodendron tulipifera', TO_, GO_],
    CS: ['Cornus sericea', '24-30" ht.', '3 gal.'],
    IG: ['Ilex glabra', '18-24" ht.', '3 gal.'],
    SH: ['Sporobolus heterolepis', '1 gal.', 'Container'],
    meadow: ['Native short meadow mix', 'Seed', '', 'Sow after the last frost or as a dormant seeding']
  };
const T_ = '2" cal.',
  B_B = 'B&B',
  C3 = '#3 container',
  SPEC = {
    AR: ['Acer rubrum', T_, B_B],
    QB: ['Quercus bicolor', T_, B_B],
    AC: ['Amelanchier canadensis', "6-8' ht.", B_B, 'Multi-stem'],
    PS: ['Pinus strobus', "6' ht.", B_B],
    NS: ['Nyssa sylvatica', T_, B_B],
    PO: ['Platanus occidentalis', T_, B_B],
    AL: ['Amelanchier laevis', "6-8' ht.", B_B, 'Multi-stem'],
    JV: ['Juniperus virginiana', "6' ht.", B_B],
    LT: ['Liriodendron tulipifera', T_, B_B],
    CS: ['Cornus sericea', '24" ht.', C3],
    IG: ['Ilex glabra', '18" ht.', C3],
    SH: ['Sporobolus heterolepis', '', '#1 container'],
    meadow: ['Native short meadow mix', 'Seed', '', 'Sow after the last frost or as a dormant seeding']
  };
const defTypes = () =>
  [
    ['lawn', 'Lawn', 'ground', 'Ground', 'area', 'lawn', 'fine', 0, '#ffffff', '', 0, 0, 0, 0, 0, 0, 0.35],
    ['meadow', 'Meadow', 'ground', 'Ground', 'area', 'meadow', 'light', 1, '#f3f3f3', '', 0, 0, 0, 0, 0, 0, 0.6],
    [
      'mulch',
      'Mulch bed',
      'ground',
      'Ground',
      'area',
      'mulch',
      'medium',
      2,
      '#e6e6e6',
      'Mulch:3|Planting soil:12',
      0,
      0,
      0,
      0,
      0,
      0,
      2.4
    ],
    [
      'gravel',
      'Gravel',
      'ground',
      'Hardscape',
      'area',
      'gravel',
      'medium',
      3,
      '#f6f6f6',
      'Gravel:3|Base:4',
      0,
      0,
      0,
      0,
      0,
      0,
      3
    ],
    [
      'paving',
      'Paving',
      'ground',
      'Hardscape',
      'area',
      'paving',
      'medium',
      4,
      '#dedede',
      'Concrete:4|Base:4',
      6,
      0,
      0,
      0,
      0,
      0,
      11
    ],
    [
      'concrete',
      'Old concrete',
      'ground',
      'Hardscape',
      'area',
      'concrete',
      'medium',
      4,
      '#d0d0d0',
      'Concrete:4',
      0,
      0,
      0,
      0,
      0,
      0,
      0
    ],
    ['building', 'Building', 'ground', 'Base', 'area', 'building', 'cut', 6, '#bdbdbd', '', 0, 0, 22, 0, 0, 0, 0],
    ['fence', 'Fence', 'furnish', 'Barriers', 'line', 'fence', 'light', 0, '', '', 0, 0, 4, 8, 0, 0, 28],
    ['wall', 'Low wall', 'furnish', 'Barriers', 'line', 'wall', 'medium', 0, '', '', 0, 0.667, 2, 0, 0, 0, 60],
    ['curb', 'Concrete curb', 'furnish', 'Barriers', 'line', 'wall', 'medium', 0, '', '', 0, 0.5, 0.5, 0, 0, 0, 32],
    ['edging', 'Steel edging', 'furnish', 'Barriers', 'line', 'edging', 'heavy', 0, '', '', 0, 0, 0, 0, 0, 0, 7],
    ['bench', 'Bench', 'furnish', 'Furnishings', 'point', 'bench', 'medium', 0, '', '', 0, 6, 1.5, 8, 0, 0, 900],
    ['boulder', 'Boulder', 'furnish', 'Furnishings', 'point', 'boulder', 'medium', 0, '', '', 0, 3, 2, 4, 0, 30, 150],
    ['footprint', 'Footprint', 'furnish', 'Reference', 'area', 'footprint', 'fine', 0, '', '', 0, 0, 0, 0, 0, 0, 0],
    [
      'bollard',
      'Bollard',
      'furnish',
      'Furnishings',
      'point',
      'bollard',
      'medium',
      0,
      '',
      '',
      0,
      0.5,
      3,
      5,
      0,
      8,
      650
    ],
    ['light', 'Light', 'furnish', 'Furnishings', 'point', 'light', 'medium', 0, '', '', 0, 1.5, 12, 30, 0, 18, 2400],
    ['AR', 'Red maple', 'plant', 'Trees', 'point', 'tree', 'light', 0, '', '', 0, 40, 50, 30, 6, 6, 325],
    ['QB', 'Swamp white oak', 'plant', 'Trees', 'point', 'tree', 'light', 0, '', '', 0, 50, 55, 35, 6, 6, 340],
    ['AC', 'Serviceberry', 'plant', 'Trees', 'point', 'tree', 'light', 0, '', '', 0, 15, 18, 12, 5, 6, 185],
    ['PS', 'White pine', 'plant', 'Trees', 'point', 'evergreen', 'light', 0, '', '', 0, 30, 60, 21, 6, 6, 240],
    ['NS', 'Black gum', 'plant', 'Trees', 'point', 'tree', 'light', 0, '', '', 0, 25, 45, 18, 6, 6, 0],
    ['PO', 'Sycamore', 'plant', 'Trees', 'point', 'tree', 'light', 0, '', '', 0, 60, 75, 42, 6, 6, 0],
    ['AL', 'Allegheny serviceberry', 'plant', 'Trees', 'point', 'tree', 'light', 0, '', '', 0, 18, 22, 14, 5, 6, 0],
    ['JV', 'Eastern red cedar', 'plant', 'Trees', 'point', 'evergreen', 'light', 0, '', '', 0, 15, 40, 12, 5, 6, 0],
    ['LT', 'Tulip tree', 'plant', 'Trees', 'point', 'tree', 'light', 0, '', '', 0, 40, 80, 28, 6, 6, 0],
    ['CS', 'Red osier dogwood', 'plant', 'Shrubs', 'point', 'shrub', 'light', 0, '', '', 0, 8, 7, 5.5, 0, 6, 38],
    ['IG', 'Inkberry', 'plant', 'Shrubs', 'point', 'shrub', 'light', 0, '', '', 0, 5, 5, 3.5, 0, 6, 42],
    [
      'SH',
      'Prairie dropseed',
      'plant',
      'Perennials',
      'point',
      'perennial',
      'fine',
      0,
      '',
      '',
      0,
      2.5,
      2,
      1.5,
      0,
      3,
      9
    ],
    ['property', 'Property line', 'base', 'Base', 'line', 'property', 'heavy', 0, '', '', 0, 0, 0, 0, 0, 0, 0],
    ['centerline', 'Centerline', 'base', 'Base', 'line', 'centerline', 'fine', 0, '', '', 0, 0, 0, 0, 0, 0, 0],
    ['sketch', 'Sketch line', 'base', 'Sketch', 'line', 'sketch', 'light', 0, '', '', 0, 0, 0, 0, 0, 0, 0],
    ...DT
  ].map(r => ({
    ...Object.fromEntries(TC0.map((k, i) => [k, r[i] ?? '']).filter(x => x[0] !== 'color')),
    fill: FILL[r[0]] || 'none',
    ...Object.fromEntries((SPEC[r[0]] || []).map((v, i) => [['botanical', 'size', 'root', 'notes'][i], v]))
  }));
const layersOf = s =>
  String(s || '')
    .split('|')
    .filter(Boolean)
    .map(x => {
      const [n, d] = x.split(':');
      return { name: n.trim(), d: +d || 0 };
    });
const PRESET = [
    ['Existing Conditions', 'before', ['ground', 'furnish', 'plant'], {}],
    ['Demolition Plan', 'remove', [], {}],
    ['Site Plan', 'after', ['ground', 'furnish', 'plant'], { labels: false, side: 0 }],
    ['Layout Plan', 'after', ['ground', 'furnish'], {}],
    ['Materials Plan', 'after', ['ground', 'furnish'], {}],
    ['Grading Plan', 'after', ['grade'], {}],
    ['Planting Plan', 'after', ['plant'], {}],
    ['Furnishing Plan', 'after', ['furnish'], {}]
  ],
  pageFrom = n => {
    const p = PRESET.find(p => p[0] === n);
    return p
      ? { kind: 'plan', title: p[0], when: p[1], focus: [...p[2]], labels: true, side: 1, notes: '', ...p[3] }
      : {
          kind: 'detail',
          title: ['Cover Sheet', 'Sections'].includes(n) ? n : 'Details',
          notes: '',
          ...(n === 'Cover Sheet' ? { cover: 1 } : n === 'Sections' ? { secs: 1 } : {})
        };
  };
SCALES.unshift(['1" = 1\'', 12], ['1/2" = 1\'', 24]);
SCALES.push(
  ['3/4" = 1\'', 16],
  ['3" = 1\'', 4],
  ['1" = 5\'', 60],
  ['1" = 60\'', 720],
  ['1" = 80\'', 960],
  ['1" = 100\'', 1200]
);
SCALES.sort((a, b) => a[1] - b[1]);
Object.assign(PEN, {
  fine: [0.004, 0.4],
  light: [0.006, 0.6],
  medium: [0.01, 0.95],
  heavy: [0.018, 1.5],
  cut: [0.028, 2.1]
});
TXT.Note = 0.075;
TXT.Label = 0.115;
TXT.Title = 0.185;
const S1 = 0.067,
  S2 = 0.075,
  S3 = 0.115,
  S4 = 0.185,
  CH = 0.81,
  lw_ = (t, z) => String(t).length * CH * z;

const today = () => {
    const d = new Date();
    return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-');
  },
  niceDate = s => {
    const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s || '');
    return m
      ? new Date(+m[1], m[2] - 1, +m[3]).toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'long',
          day: 'numeric'
        })
      : s || '';
  };
