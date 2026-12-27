// node dev/check.js [other.html] : opens the app in a browser and tries the things that must not break.
// With a second file, such as an older index.html, it also compares every sheet of the sample pixel for pixel:
//   git show main:index.html > /tmp/before.html && node dev/check.js /tmp/before.html
// Needs: playwright with Chromium
const { chromium } = require('playwright'),
  fs = require('fs'),
  http = require('http'),
  path = require('path');
const here = path.join(__dirname, '..', 'index.html'),
  other = process.argv[2];
let bad = 0;
const ok = (what, pass, more = '') => {
  if (!pass) bad++;
  console.log((pass ? 'ok    ' : 'FAIL  ') + what + (pass ? '' : '  ' + more));
};
const serve = file =>
  new Promise(done => {
    const s = http.createServer((q, r) => {
      r.setHeader('content-type', 'text/html');
      r.end(fs.readFileSync(file));
    });
    s.listen(0, () => done([s, 'http://localhost:' + s.address().port]));
  });
async function open(ctx, url) {
  const p = await ctx.newPage();
  p.on('pageerror', e => ok('no errors on the page', false, e.message));
  await p.goto(url);
  await p.waitForFunction(() => PID);
  return p;
}
const sampleLot = p =>
  p.evaluate(async () => {
    await openUp(newId(), { ...sample(), tilt: 0, name: 'Lot' }, {}, {});
    $('#home').hidden = true;
    document.querySelectorAll('.ed').forEach(e => e.remove());
    document.activeElement.blur();
  });
const note = (p, type, v) =>
  p.evaluate(([type, v]) => commit(() => (D.items.find(o => o.type === type).note = v)), [type, v]);

async function sheetsOf(browser, file) {
  const [s, url] = await serve(file),
    p = await open(await browser.newContext({ viewport: { width: 1400, height: 900 } }), url),
    shots = [];
  await sampleLot(p);
  for (const i of await p.evaluate(() => sheets().map((_, i) => i))) {
    await p.evaluate(i => flip(sheets()[i]), i);
    await p.waitForTimeout(900);
    shots.push([await p.evaluate(() => page().title), await p.screenshot()]);
  }
  s.close();
  return shots;
}
async function edits(browser, url) {
  const p = await open(await browser.newContext(), url);
  await sampleLot(p);
  const r = await p.evaluate(() => {
    const m = () => D.items.find(o => o.type === 'meadow'),
      r = {};
    undo = [];
    commit(() => (m().note = 'x'));
    commit(() => {});
    r.steps = undo.length;
    hist(undo, redo);
    r.undone = m().note;
    hist(redo, undo);
    r.redone = m().note;
    const was = JSON.stringify(D);
    try {
      commit(() => {
        D.items.length = 5;
        null.x;
      });
    } catch (e) {}
    r.whole = JSON.stringify(D) === was;
    return r;
  });
  ok('an edit that changes nothing leaves no undo step', r.steps === 1, r.steps);
  ok('undo and redo', !r.undone && r.redone === 'x', JSON.stringify(r));
  ok('an edit that fails halfway is put back', r.whole);
  await p.evaluate(() => stow());
  await note(p, 'meadow', 'last');
  await p.reload();
  await p.waitForFunction(() => PID);
  ok(
    'an edit made just before closing is kept',
    (await p.evaluate(() => D.items.find(o => o.type === 'meadow')?.note)) === 'last'
  );
}
async function tabs(browser, url) {
  const ctx = await browser.newContext(),
    a = await open(ctx, url);
  await sampleLot(a);
  await note(a, 'meadow', 'start');
  await a.evaluate(() => stow());
  const b = await open(ctx, url),
    at = (p, t) => p.evaluate(t => D.items.find(o => o.type === t).note, t);
  await note(a, 'meadow', 'A');
  await a.waitForTimeout(1500);
  ok('the other tab picks up a change', (await at(b, 'meadow')) === 'A');
  await Promise.all([note(a, 'meadow', 'mine'), note(b, 'gravel', 'yours')]);
  await a.waitForTimeout(3000);
  const c = await open(ctx, url),
    all = await c.evaluate(async () => {
      const out = [];
      for (const k of IX.keys()) out.push(JSON.stringify((await db_('pr:' + k))?.D.items || ''));
      return [out.some(x => x.includes('"mine"')), out.some(x => x.includes('"yours"')), out.length];
    });
  ok('two tabs that both change it lose nothing', all[0] && all[1], JSON.stringify(all));
}
(async () => {
  const browser = await chromium.launch(),
    [s, url] = await serve(here);
  await edits(browser, url);
  await tabs(browser, url);
  if (other) {
    const [now, was] = [await sheetsOf(browser, here), await sheetsOf(browser, path.resolve(other))];
    ok('same number of sheets', now.length === was.length, now.length + ' and ' + was.length);
    now.forEach(([t, x], i) => ok('same picture: ' + t, !!was[i] && x.equals(was[i][1])));
  }
  s.close();
  await browser.close();
  console.log(bad ? bad + ' failed.' : 'All good.');
  process.exit(bad ? 1 : 0);
})().catch(e => {
  console.error(e.message);
  process.exit(1);
});
