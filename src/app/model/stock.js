// Every material the tool knows, one level deep: each looks different on a plan, or is built differently. Colors, finishes, brands and sizes are not here
// n: its name in the list, left out when it is only known by typing it. id: one a new project starts with. w: the words it answers to
// k: area or line. like: what it is otherwise the same as. f: its texture. m: what it is made of
const STOCK = [
    { id: 'paving' },
    { n: 'Concrete pavers' },
    { n: 'Permeable pavers', w: /\b(permeable|porous|pervious) pavers?\b/i, f: 'pavers', m: 'Concrete' },
    { n: 'Grass pavers', w: /\b(grass|turf) (pavers?|paving|blocks?|grid)\b/i, f: 'grid', m: 'Concrete' },
    { id: 'wall' },
    { id: 'curb' },
    { n: 'Asphalt' },
    { n: 'Brick paving', w: /\bbricks?\b/i, f: 'pavers', x: { piece: '4x8' } },
    { n: 'Brick wall', w: /\bbrick\b.*\bwall$/i, k: 'line', like: 'wall', f: 'courses' },
    { n: 'Bluestone paving' },
    {
      n: 'Limestone paving',
      w: /^limestone( (paving|patio|terrace|walk|walkway|path|plaza|court|slabs?))?$/i,
      f: 'ashlar',
      m: 'Limestone'
    },
    { n: 'Flagstone' },
    { n: 'Cobblestone', w: /\bcobble ?stones?\b|\bsetts?\b|\bbelgian blocks?\b/i, f: 'cobble', m: 'Stone' },
    { w: /\b(granite|bluestone|sandstone|slate|limestone|stone) pavers?\b/i, f: 'ashlar', m: 'Stone' },
    { id: 'gravel' },
    { n: 'Decomposed granite' },
    { n: 'Pea gravel' },
    { n: 'River stone', w: /\b(river|lava) (rocks?|stones?)$/i, f: 'river', m: 'Stone' },
    { n: 'Riprap' },
    { n: 'Stone wall' },
    { n: 'Gabion wall', w: /\bgabions?\b/i, k: 'line', like: 'wall', f: 'gabion', m: 'Stone', x: { width_ft: 3 } },
    { id: 'boulder' },
    { n: 'Deck' },
    { n: 'Timber wall', w: /\b(timber|wood|wooden|sleeper)\b.*\bwall$/i, k: 'line', like: 'wall', f: 'timbers' },
    { id: 'fence' },
    { id: 'bench' },
    { id: 'edging' },
    { n: 'Metal fence' },
    { n: 'Chain link fence', w: /^chain ?-?link$/i, k: 'line', like: 'fence' },
    { id: 'bollard' },
    { id: 'light' },
    { id: 'mulch' },
    { n: 'Wood chips', w: /\bwood ?chips?$/i, f: 'chips' },
    { n: 'Planting soil', w: /^(top ?soil|planting soil|soil)$/i, f: 'earth' },
    { n: 'Sand' },
    { id: 'lawn' },
    { id: 'meadow' },
    { n: 'Long grass bed' },
    { n: 'Fern bed' },
    { n: 'Groundcover', w: /^ground ?covers?$|^moss$/i, like: 'mulch', f: 'cover', m: 'Plants' },
    { n: 'Green roof', w: /\bgreen roof\b|^sedums?$/i, like: 'mulch', f: 'cover', m: 'Plants' },
    { n: 'Rain garden', w: /\brain garden\b|\bbio-?(swale|retention)\b/i, like: 'mulch', f: 'long', m: 'Plants' },
    { w: /\b(woodland|woods|forest)( floor| understory| planting)?$/i, like: 'mulch', f: 'fern', m: 'Plants' },
    { id: 'TR' },
    { id: 'SB' },
    { n: 'Tile paving', w: /\btiles?\b/i, not: /\b(drain|roof)/i, f: 'stack', m: 'Tile' },
    { n: 'Rubber surfacing', w: /\brubber\b(?!.*\bmulch)/i, f: 'stipple', m: 'Rubber' },
    {
      n: 'Artificial turf',
      w: /\b(artificial|synthetic|fake) (turf|grass|lawn)\b|\bastro ?turf\b/i,
      f: 'grass',
      m: 'Synthetic turf'
    },
    { n: 'Pond' },
    { id: 'building' }
  ],
  // what a name says it is, if it is one of these. A brick house is a house, and a stone bench is a bench
  knownAs = (name, want) => {
    const [k, like] = sortOf(name),
      other =
        ['foot', 'tree', 'evergreen', 'shrub'].includes(k) ||
        like === 'building' ||
        (k === 'point' && like !== 'boulder');
    if (other) return undefined;
    return STOCK.find(
      s =>
        s.w &&
        (!want || want === (s.k || 'area')) &&
        s.w.test(name) &&
        !(s.not && s.not.test(name)) &&
        (s.k === 'line' || k !== 'line')
    );
  },
  asKnown = (t, s) => {
    if (s.f) t.fill = s.f;
    if (s.m) t.made = s.m;
    return Object.assign(t, s.x || {});
  };
/* what could be drawn and isn't yet, in groups, each with the material it goes under */
const spareOf = plants => {
  const on = new Set(D.items.map(o => o.type)),
    named = n => D.types.find(t => t.plan !== 'detail' && sameF(t.name, n)),
    seen = new Set(),
    L = [];
  const add = (name, t) => {
    if (seen.has(name.toLowerCase()) || (t && on.has(t.id))) return;
    seen.add(name.toLowerCase());
    const q = t || spareT(name),
      c = PLANTS.includes(q.look) ? 'Plants' : catOf(madeOf(q)),
      g = c === 'Plants' || MADEO.includes(c) ? c : OTHER;
    if (!plants || g === 'Plants' || q.look === 'mulch') L.push({ name, t: q, g, have: !!t });
  };
  STOCK.forEach(s => {
    if (s.id) {
      const t = D.types.find(t => t.id === s.id);
      if (t) add(t.name, t);
    } else if (s.n) add(s.n, named(s.n));
  });
  // and what this project made for itself and no longer uses
  D.types
    .filter(t => inProj(t) && !plainT(t) && !['detail', 'grade'].includes(t.plan) && !isET({ type: t.id }))
    .forEach(t => add(t.name, t));
  return [...MADEO, 'Plants', OTHER].map(g => [g, L.filter(q => q.g === g)]).filter(([, l]) => l.length);
};
// a material nobody has asked for yet, only to show what it looks like
const SPARE = new Map(),
  spareT = n => {
    if (!SPARE.has(n)) SPARE.set(n, makeT(n));
    return SPARE.get(n);
  };
