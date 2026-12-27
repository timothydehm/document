// node dev/format.js : lays out the app's own code in index.html, one statement to a line.
// Libraries and markup are left alone, and nothing is written if the program would change.
// Needs: npm install --no-save prettier@3 acorn
const fs = require('fs'),
  prettier = require('prettier'),
  acorn = require('acorn');
const file = process.argv[2] || __dirname + '/../index.html',
  look = {
    parser: 'babel',
    printWidth: 118,
    singleQuote: true,
    arrowParens: 'avoid',
    trailingComma: 'none',
    objectWrap: 'collapse'
  };
// the program without its layout: a && (b && c) is a && b && c, and a lone ; is nothing
function bare(n) {
  if (Array.isArray(n)) return n.filter(x => !(x && x.type === 'EmptyStatement')).map(bare);
  if (n instanceof RegExp) return String(n);
  if (!n || typeof n !== 'object') return n;
  if (n.type === 'LogicalExpression') {
    const list = [],
      walk = x =>
        x.type === n.type && x.operator === n.operator ? (walk(x.left), walk(x.right)) : list.push(bare(x));
    walk(n);
    return [n.operator, list];
  }
  const o = {};
  for (const k in n) if (!['start', 'end', 'raw'].includes(k)) o[k] = bare(n[k]);
  if (n.type === 'Property' && !n.computed) o.key = String(n.key.name ?? n.key.value);
  return o;
}
const same = (a, b) => {
  const [x, y] = [a, b].map(c => JSON.stringify(bare(acorn.parse(c, { ecmaVersion: 2024 }))));
  return x === y;
};
(async () => {
  const s = fs.readFileSync(file, 'utf8'),
    from = s.indexOf('const $ = s =>'),
    to = s.lastIndexOf('</script>');
  if (from < 0) throw Error('Could not find where the app code starts.');
  const code = s.slice(from, to),
    out = await prettier.format(code, look);
  if (!same(code, out)) throw Error('The layout would change the program. Nothing written.');
  fs.writeFileSync(file, s.slice(0, from) + out + s.slice(to));
  console.log(code === out ? 'Already laid out.' : 'Laid out.');
})().catch(e => {
  console.error(e.message);
  process.exit(1);
});
