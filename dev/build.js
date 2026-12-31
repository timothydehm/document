// node dev/build.js : puts src/ together into index.html, the one file the app runs from
// node dev/build.js --check : says whether index.html is up to date, and changes nothing
const fs = require('fs'),
  path = require('path');
const root = path.join(__dirname, '..'),
  read = (f, how = 'utf8') => fs.readFileSync(path.join(root, 'src', f), how);

const LIBRARIES = [
  ['clipper.js', 'Clipper 6.4.2, Angus Johnson, Boost Software License 1.0'],
  ['jspdf.js', 'jsPDF 2.5.1, MIT License'],
  ['jszip.js', 'JSZip 3.10.1, Stuart Knightley, MIT License']
];
const font = weight =>
  `@font-face{font-family:TM;font-weight:${weight};src:url(data:font/woff2;base64,` +
  read(`fonts/jetbrains-mono-${weight}.woff2`, 'base64') +
  ') format("woff2")}\n';

// jsPDF needs the font as TrueType, with only the letters a set uses
const pdfFont = `const MONO = '${read('fonts/jetbrains-mono-pdf.ttf', 'base64')}';\n`;

// the add-ons that come with the tool, and the guide for making one
const addons = fs.readdirSync(path.join(root, 'add-ons')),
  addonFiles =
    'const ADDON_FILES = ' +
    JSON.stringify({
      guide: fs.readFileSync(path.join(root, 'add-ons/GUIDE.md'), 'utf8'),
      with: Object.fromEntries(
        addons
          .filter(f => f.endsWith('.js'))
          .map(f => [f.slice(0, -3), fs.readFileSync(path.join(root, 'add-ons', f), 'utf8')])
      )
    }).replace(/</g, '\\u003c') +
    ';\n';

// the app's files share one scope, in the order files.json gives
const files = JSON.parse(read('app/files.json')),
  app = files.map(f => read(`app/${f}.js`)).join('\n');

function build() {
  const parts = {
    styles: `<style>\n${font(400)}${font(700)}${read('styles.css')}</style>`,
    libraries: LIBRARIES.map(([f, about]) => `<!-- ${about} -->\n<script>${read('vendor/' + f)}</script>`).join('\n'),
    app: `<script>\n${pdfFont}${addonFiles}${app}</script>`
  };
  return read('index.html').replace(/<!-- build: (\w+) -->/g, (_, name) => parts[name]);
}

if (require.main === module) {
  const out = path.join(root, 'index.html'),
    now = build();
  if (!process.argv.includes('--check')) {
    fs.writeFileSync(out, now);
    console.log('index.html, ' + files.length + ' files, ' + Math.round(now.length / 1024) + ' KB');
  } else if (fs.readFileSync(out, 'utf8') !== now) {
    console.log('index.html is not what src/ makes. Run: node dev/build.js');
    process.exitCode = 1;
  } else console.log('index.html is up to date.');
}
module.exports = { build, files, root };
