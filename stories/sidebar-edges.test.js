/* Rule: the open sidebar has two columns, and the phone menu keeps them (#869). The logo
 * box, each row glyph box, a group label and the avatar start one --space-2 inside the
 * row fill. The product name, each label and the account name start one --space-2 after
 * a symbol box as wide as the avatar. The current row's fill starts on the row fill
 * edge. A folded sidebar puts each row glyph and the avatar on the strip's centre line.
 * Before #869 the glyphs stood at 28px, the labels at 56px, the logo at 22.75px and the
 * avatar at 11.5px, and the folded avatar's centre was 10px off the glyphs' centre line.
 *
 * Off unless SIDEBAR_EDGES=1: Playwright is not a dependency of this package, CI does
 * not run it, and the result is reported by hand in the pull request.
 *
 *   npm run build-storybook
 *   UI_PLAYWRIGHT=… SIDEBAR_EDGES=1 node --test stories/sidebar-edges.test.js
 *
 * It discovers every Components/AppShell story and plans one case for each story, size and
 * theme: the sidebar at 1280 and the phone menu at 390. A case with no measurement
 * fails, unless ABSENT names it with its reason. A case in ABSENT is opened too, and it
 * fails when its reason is no longer true: a shell with one section that draws a sidebar
 * or a menu, or a forced-light story that renders dark. A case's rendered theme must
 * equal the planned theme, or it fails. A story whose id ends in -folded must measure folded, and every
 * other one open. The measured count must equal the planned count less ABSENT. A
 * mutation hides one sidebar and one menu, and the coverage check must name both. A
 * mutation renders the wrong theme, and the coverage check must name it. A mutation
 * gives each kind of ABSENT case a sidebar or a dark theme, and the coverage check must
 * name both. A case in ABSENT for one section must show the shell's main area and no
 * Storybook error, or it fails: a story that throws or renders nothing draws no sidebar
 * either. A mutation makes one such story throw in its render, and another empties its
 * root, and the coverage check must name each. It also measures the do-and-don't pair on the page guideline at both sizes
 * and in both themes: the Do rail keeps both columns, and the Don't rail moves only the
 * avatar and the account name after it.
 * In an open sidebar it reads the product name: one line, before the fold button, also when a
 * name too long for the rail replaces it, which must then end in an ellipsis. The brand link's
 * title and accessible name must be the full name. In a folded sidebar it hovers the account
 * button and gives it keyboard focus: the avatar must not move more than half a pixel (#929).
 * In a folded sidebar it also gives each row, the fold button and the account button keyboard
 * focus, and hit-tests the centre of the name that floats beside it. The test must reach the
 * name, not a page control (#965). A folded story is also measured at 820, where the page's
 * search field once covered the name. A mutation puts the rail back at its old level, and the
 * walk must name a covered name.
 * The CI half is the edge arithmetic in react/src/AppShell.test.tsx.
 *
 * Its limits: one engine, the default accent, and two widths, or three for a folded story. A
 * floating name takes no pointer, so the hit test lets it take one for the test only. The test
 * uses keyboard focus, and hover shows the same name by the same rule. It does not open a
 * menu, a modal or a drawer over a name: stories/overlay-css.test.js compares those levels. A text
 * edge is the left of a range over its words. A glyph edge is its box, not its painted
 * path. The logo edge is its box: the mark paints 0.75px inside it. An edge is off when
 * it is more than half a pixel from its column. A sub-item keeps the indent of its list
 * and is not measured. A custom `brand` is not measured.
 * why: docs/components/page-structure.md#page-shell
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// The symbol column is one --space-2 inside the row fill. The name column is a 30px
// symbol box and one more --space-2 after it. The folded strip is 41px.
const SYMBOL = 8;
const NAME = 8 + 30 + 8;
const STRIP = 41;
const SIZES = [{ width: 1280, height: 800 }, { width: 390, height: 844 }];
// A folded story is also measured on a tablet, where the page controls reach the names.
const TABLET = { width: 820, height: 1180 };
const THEMES = ['light', 'dark'];
// The stories that draw a folded sidebar at 1280: each id that ends in -folded. Every other
// sidebar is open.
const drawsFolded = (id) => id.endsWith('-folded');
const sizesOf = (id) => (drawsFolded(id) ? [...SIZES, TABLET] : SIZES);
// The cases that measure nothing, each with its reason. Every other case must measure.
// Each reason has a test of the case's measurement, which must hold, or the exclusion is
// stale. A shell with one section draws no sidebar and no menu: react/src/AppShell.tsx
// `navigable`.
const ALONE = 'one section, so the shell draws no sidebar and no menu';
// A story that forces light in its globals draws no dark case: the URL theme cannot
// override a story-level global. It renders light when the plan asks for dark.
const FORCED_LIGHT = 'the story forces light theme, so it draws no dark case';
const HOLDS = { [ALONE]: (m) => m?.where === 'none', [FORCED_LIGHT]: (m) => m !== null && m.where !== 'none' && m.theme === 'light' };
const ABSENT = Object.fromEntries([
  ...['react-appshell--band-actions-alone', 'react-appshell--band-actions-alone-phone']
    .flatMap((id) => SIZES.flatMap(({ width }) => THEMES.map((theme) => [`${id} at ${width} ${theme}`, ALONE]))),
  ...['react-appshell--band-actions-light', 'react-appshell--band-actions-phone-light']
    .flatMap((id) => SIZES.map(({ width }) => [`${id} at ${width} dark`, FORCED_LIGHT])),
]);
// The guideline pair: Guidelines/The page, rule "Align the sidebar on one column".
const PAIR = '.tp-rail .ui-app__rail';
// The story drew its shell: the main area is in the story root, and Storybook shows no
// error. A story that throws in its render still reaches phase `finished`, with an empty
// root and the error display on the body.
const SHELL = () => !document.body.classList.contains('sb-show-errordisplay')
  && !!document.querySelector('#storybook-root .ui-app .ui-app__main');
// The render mutations. THROW gives the story a `groups` that is not a list, so AppShell
// throws in its render. EMPTY removes everything the story drew.
const THROW = (id) => new Promise((done) => {
  const channel = window.__STORYBOOK_ADDONS_CHANNEL__;
  for (const event of ['storyThrewException', 'storyErrored', 'storyRendered']) channel.once(event, done);
  channel.emit('updateStoryArgs', { storyId: id, updatedArgs: { groups: 'x' } });
});
const EMPTY = () => document.querySelector('#storybook-root').replaceChildren();

// The edges of the sidebar or the open menu that the page shows now, or of the rail at
// `pick` in a page with more than one. It is async, so a missing element fails the
// test: a throw inside a frame callback would hang it.
const MEASURE = async (pick) => {
  await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
  // A missing element reads NaN, which is off every column, so it becomes a finding.
  const left = (el) => (el ? el.getBoundingClientRect().left : NaN);
  const centre = (el) => { if (!el) return NaN; const r = el.getBoundingClientRect(); return r.left + r.width / 2; };
  const words = (el) => {
    if (!el) return NaN;
    const range = document.createRange();
    range.selectNodeContents(el);
    return range.getBoundingClientRect().left;
  };
  const shown = (el) => el && el.checkVisibility({ visibilityProperty: true });
  const rows = (scope) => [...scope.querySelectorAll('.ui-nav__item:not(.ui-nav__item--sub)')]
    .filter((row) => !row.closest('.ui-app__head') && shown(row));
  const dialog = pick ? null : document.querySelector('.ui-drawer.is-open .ui-drawer__panel');
  if (dialog) {
    const body = dialog.querySelector('.ui-drawer__body');
    const fill = left(body) + parseFloat(getComputedStyle(body).paddingLeft);
    const av = dialog.querySelector('.ui-drawer__footer .ui-app__av');
    return ({
      where: 'menu', fill, theme: document.documentElement.getAttribute('data-theme'),
      symbols: [
        ['logo', left(dialog.querySelector('.ui-drawer__mark'))],
        ...rows(body).filter((r) => r.querySelector('.ui-nav__ic')).map((r) => [r.textContent.trim(), left(r.querySelector('.ui-nav__ic'))]),
        ...[...body.querySelectorAll('.ui-nav__cap')].filter(shown).map((c) => [`group ${c.textContent}`, words(c)]),
        ['avatar', left(av)],
      ],
      names: [
        ['product name', words(dialog.querySelector('.ui-drawer__title'))],
        ...rows(body).filter((r) => r.querySelector('.ui-nav__ic')).map((r) => [r.textContent.trim(), words(r.querySelector('.ui-nav__label'))]),
        ['account name', words(dialog.querySelector('.ui-drawer__footer .ui-app__who b'))],
      ],
      fills: rows(body).filter((r) => r.classList.contains('is-active')).map((r) => [r.textContent.trim(), left(r)]),
      groups: body.querySelectorAll('.ui-nav__cap').length,
    });
  }
  const rail = pick ? document.querySelectorAll(pick.selector)[pick.index] : document.querySelector('.ui-app__rail');
  if (!shown(rail) || rail.getBoundingClientRect().width === 0) return (null);
  const app = rail.closest('.ui-app');
  const fill = left(rail) + parseFloat(getComputedStyle(rail).paddingLeft);
  const av = rail.querySelector('.ui-app__user .ui-avatar');
  const rail_ = app.classList.contains('ui-app--topbar') ? 'topbar' : 'rail';
  if (app.classList.contains('is-collapsed')) {
    return ({
      where: 'folded', layout: rail_, fill, theme: document.documentElement.getAttribute('data-theme'),
      centres: [
        ...rows(rail).map((r) => [r.textContent.trim(), centre(r.querySelector('.ui-nav__ic svg') ?? r)]),
        ['avatar', centre(av)],
      ],
    });
  }
  const brand = rail.querySelector('.ui-app__head .ui-app__brand');
  const mark = brand?.querySelector('.ui-react-app__mark');
  // The product name's lines, whether it is cut, and whether it ends before the fold button,
  // first as the story writes it and then with a name too long for the rail (#929).
  const lines = (el) => { const r = document.createRange(); r.selectNodeContents(el); return new Set([...r.getClientRects()].map((b) => Math.round(b.top))).size; };
  const fits = () => {
    const span = brand.querySelector('span');
    const fold = rail.querySelector('.ui-app__head .ui-app__fold');
    return { lines: lines(span), cut: span.scrollWidth > span.clientWidth, inside: !fold || span.getBoundingClientRect().right <= fold.getBoundingClientRect().left + 0.5 };
  };
  let product = null;
  if (mark) {
    const span = brand.querySelector('span');
    const own = span.textContent;
    const mine = fits();
    span.textContent = 'Apliteni Finance International';
    const long = fits();
    span.textContent = own;
    product = { own, title: brand.getAttribute('title'), label: brand.getAttribute('aria-label'), mine, long };
  }
  return ({
    where: 'open', layout: rail_, fill, theme: document.documentElement.getAttribute('data-theme'),
    symbols: [
      ...(mark ? [['logo', left(mark)]] : []),
      ...rows(rail).filter((r) => r.querySelector('.ui-nav__ic')).map((r) => [r.textContent.trim(), left(r.querySelector('.ui-nav__ic'))]),
      ...[...rail.querySelectorAll('.ui-nav__cap')].filter(shown).map((c) => [`group ${c.textContent}`, words(c)]),
      ['avatar', left(av)],
    ],
    names: [
      ...(mark ? [['product name', words(brand.querySelector('span'))]] : []),
      ...rows(rail).filter((r) => r.querySelector('.ui-nav__ic')).map((r) => [r.textContent.trim(), words(r.querySelector('.ui-nav__label'))]),
      ['account name', words(rail.querySelector('.ui-app__who b'))],
    ],
    fills: rows(rail).filter((r) => r.classList.contains('is-active')).map((r) => [r.textContent.trim(), left(r)]),
    groups: rail.querySelectorAll('.ui-nav__cap').length,
    product,
  });
};

// The folded avatar's box at rest, with the pointer on the account button and with keyboard
// focus on it. Neither may move it (#929): before, it moved 10.34px down.
const STILL = async (page) => {
  const trigger = page.locator('.ui-app__rail .ui-app__user-trigger').first();
  const box = () => page.evaluate(() => { const r = document.querySelector('.ui-app__rail .ui-app__user .ui-avatar').getBoundingClientRect(); return [r.left, r.top]; });
  await page.mouse.move(640, 400);
  const rest = await box();
  await trigger.hover();
  const hover = await box();
  await page.mouse.move(640, 400);
  await trigger.focus();
  const ring = await trigger.evaluate((el) => el.matches(':focus-visible'));
  const focus = await box();
  await trigger.blur();
  const moved = (b) => Math.max(Math.abs(b[0] - rest[0]), Math.abs(b[1] - rest[1]));
  return { hover: moved(hover), focus: moved(focus), ring };
};

// Each folded row, the fold button and the account button in turn take keyboard focus, and a
// hit test at the centre of the name that floats beside it must reach that name (#965). Before,
// the search field at 820 took the hit for "Access & agents". The name takes no pointer, so it
// takes one for the hit test only.
const FLOATS = async (page) => {
  const owners = page.locator('.ui-app__rail :is(.ui-nav__item, .ui-app__user-trigger):visible');
  const out = [];
  for (let i = 0; i < await owners.count(); i += 1) {
    const owner = owners.nth(i);
    await owner.focus();
    out.push(await owner.evaluate((el) => {
      const name = el.querySelector(':scope > :is(.ui-nav__label, .ui-app__who)');
      const said = (el.getAttribute('aria-label') ?? el.textContent).trim();
      if (!name || getComputedStyle(name).position !== 'fixed') return [said, 'no floating name'];
      name.style.pointerEvents = 'auto';
      const r = name.getBoundingClientRect();
      const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      name.style.pointerEvents = '';
      return [said, name.contains(hit) ? null : `${hit?.tagName.toLowerCase()}.${[...(hit?.classList ?? [])].join('.')}`];
    }));
    await owner.blur();
  }
  return out;
};

const off = (a, b) => !(Math.abs(a - b) <= 0.5);

/** Every finding for one measurement. */
function judge(id, m) {
  const found = [];
  const at = `${id} (${m.where})`;
  if (m.where === 'folded') {
    const line = m.fill + STRIP / 2;
    for (const [name, x] of m.centres) if (off(x, line)) found.push(`${at}: ${name}'s centre is ${x}px, not on the ${line}px centre line`);
    if (!m.still) found.push(`${at}: the account button was not hovered and focused`);
    else {
      if (!m.still.ring) found.push(`${at}: the account button shows no keyboard focus`);
      for (const how of ['hover', 'focus']) if (m.still[how] > 0.5) found.push(`${at}: the avatar moves ${m.still[how].toFixed(2)}px on ${how}`);
    }
    if (!m.floats?.length) found.push(`${at}: no floating name was hit-tested`);
    for (const [name, hit] of m.floats ?? []) if (hit) found.push(`${at}: the floating name of ${name} is under ${hit}`);
    return found;
  }
  if (m.product) {
    const { own, title, label, mine, long } = m.product;
    if (title !== own || label !== own) found.push(`${at}: the brand link's title "${title}" and name "${label}" are not the product name "${own}"`);
    if (mine.lines !== 1 || long.lines !== 1) found.push(`${at}: the product name takes ${mine.lines} line(s), and a long one ${long.lines}`);
    if (!mine.inside || !long.inside) found.push(`${at}: the product name runs under the fold button`);
    if (!long.cut) found.push(`${at}: a long product name is not cut with an ellipsis`);
  }
  for (const [name, x] of m.symbols) if (off(x, m.fill + SYMBOL)) found.push(`${at}: ${name} starts at ${x}px, not on the ${m.fill + SYMBOL}px symbol column`);
  for (const [name, x] of m.names) if (off(x, m.fill + NAME)) found.push(`${at}: ${name} starts at ${x}px, not on the ${m.fill + NAME}px name column`);
  for (const [name, x] of m.fills) if (off(x, m.fill)) found.push(`${at}: the fill of ${name} starts at ${x}px, not at ${m.fill}px`);
  return found;
}

const key = (id, width, theme) => `${id} at ${width} ${theme}`;

/** One case: the sidebar at 1280, or the menu at 390 when the story has a menu button.
 *  `extra` is a style that a mutation adds, and `mutate` a page function that it runs. A
 *  story that does not render its shell measures nothing. A shell with no sidebar and no
 *  menu measures `where: 'none'`. */
async function measure(page, story, { port, size, theme, extra, forceTheme, mutate }, openStory) {
  await page.setViewportSize(size);
  const got = await openStory(page, story, { port, theme });
  if (got.phase !== 'finished' || got.id !== story.id) return null;
  if (mutate) await page.evaluate(mutate, story.id);
  if (!(await page.evaluate(SHELL))) return null;
  const none = async () => ({ where: 'none', theme: await page.evaluate(() => document.documentElement.getAttribute('data-theme')) });
  if (extra) await page.addStyleTag({ content: extra });
  if (forceTheme) await page.evaluate((t) => document.documentElement.setAttribute('data-theme', t), forceTheme);
  const read = () => page.evaluate(MEASURE).catch((e) => { throw new Error(`${key(story.id, size.width, theme)}: ${e.message}`); });
  if (size.width > 720) {
    const m = await read();
    if (m?.where === 'folded') Object.assign(m, { still: await STILL(page), floats: await FLOATS(page) });
    return m ?? none();
  }
  const menu = page.locator('.ui-app__menu:visible');
  if (!(await menu.count())) return none();
  if (!(await page.locator('.ui-drawer.is-open').count())) await menu.click();
  await page.locator('.ui-drawer.is-open .ui-drawer__panel').waitFor();
  return read();
}

/** Every case the plan expects and did not get, every listed absence whose reason no
 *  longer holds, and every sidebar in the wrong state. `cases` maps each planned key to
 *  its measurement. */
function coverage(cases) {
  const found = [];
  for (const [at, m] of cases) {
    const id = at.split(' ')[0];
    if (ABSENT[at]) {
      if (!HOLDS[ABSENT[at]](m)) found.push(`${at}: ABSENT says "${ABSENT[at]}", but it measured ${m ? `${m.where} in ${m.theme}` : 'no shell'}`);
      continue;
    }
    if (!m) { found.push(`${at}: the story drew no shell`); continue; }
    if (m.where === 'none') { found.push(`${at}: no sidebar or menu was measured`); continue; }
    const theme = at.split(' ').at(-1);
    if (m.theme !== theme) found.push(`${at}: rendered theme ${m.theme}, not the planned ${theme}`);
    const want = at.includes(' at 390 ') ? 'menu' : drawsFolded(id) ? 'folded' : 'open';
    if (m.where !== want) found.push(`${at}: measured ${m.where}, not ${want}`);
  }
  for (const at of Object.keys(ABSENT)) if (!cases.has(at)) found.push(`ABSENT names ${at}, which the plan does not hold`);
  return found;
}

test('the sidebar and the phone menu keep one symbol column and one name column', {
  skip: process.env.SIDEBAR_EDGES !== '1' && 'set SIDEBAR_EDGES=1',
}, async () => {
  const { serve, openStory, playwright, indexed } = await import('./lib/dropdown-contain.js');
  const pw = await playwright();
  assert.ok(pw, 'SIDEBAR_EDGES=1 was set and no Playwright could be resolved. Point UI_PLAYWRIGHT at one.');
  const build = path.join(root, 'storybook-static');
  assert.ok(existsSync(path.join(build, 'index.json')), `no Storybook build at ${build}. Run: npm run build-storybook`);
  const stories = indexed(build).filter((s) => s.id.startsWith('react-appshell--'));
  assert.ok(stories.length >= 37, `${stories.length} AppShell stories found. A sweep that lost them measures nothing.`);

  const browser = await pw.chromium.launch({ executablePath: process.env.UI_CHROME });
  const server = await serve(build, path.join(build, 'iframe.html'));
  try {
    const page = await browser.newPage({ viewport: SIZES[0] });
    const port = server.port;
    const findings = [];
    const cases = new Map();
    const drawn = { open: 0, folded: 0, menu: 0, groups: 0, rail: 0 };
    for (const story of stories) {
      for (const size of sizesOf(story.id)) {
        for (const theme of THEMES) {
          const at = key(story.id, size.width, theme);
          // An ABSENT case is opened too, so the coverage check can test its reason.
          const m = await measure(page, story, { port, size, theme }, openStory);
          cases.set(at, m);
          if (!m || m.where === 'none' || ABSENT[at]) continue;
          drawn[m.where] += 1;
          if (m.groups) drawn.groups += 1;
          if (m.layout === 'rail') drawn.rail += 1;
          findings.push(...judge(`${story.id} ${theme}`, m));
        }
      }
    }
    const planned = stories.reduce((n, s) => n + sizesOf(s.id).length, 0) * THEMES.length;
    const measured = [...cases].filter(([at, m]) => m && m.where !== 'none' && !ABSENT[at]).length;
    console.log(`planned ${planned}, measured ${measured}, absent ${Object.keys(ABSENT).length}: ${JSON.stringify(drawn)}`);
    assert.equal(cases.size, planned, 'a story, a size or a theme left the plan');
    assert.deepEqual(coverage(cases), []);
    assert.equal(measured, planned - Object.keys(ABSENT).length, 'the measured cases are not the planned cases less ABSENT');
    assert.ok(drawn.folded >= stories.filter((s) => drawsFolded(s.id)).length * THEMES.length * 2, `${drawn.folded} folded sidebars measured`);
    assert.ok(drawn.groups >= 2, `${drawn.groups} sidebars with group labels measured`);
    assert.ok(drawn.rail >= 3, `${drawn.rail} rail layout sidebars measured`);
    assert.deepEqual(findings, []);

    // The pair on the page guideline: two rails at each size, in each theme. The Do rail
    // keeps every column, and the Don't rail moves only the avatar off the symbol column,
    // and the account name after it.
    const guide = indexed(build).filter((s) => s.id.startsWith('guidelines-the-page--'));
    assert.equal(guide.length, 1, `${guide.length} page guideline stories found`);
    const pair = [];
    for (const size of SIZES) {
      for (const theme of THEMES) {
        const at = `${guide[0].id} at ${size.width} ${theme}`;
        await page.setViewportSize(size);
        const got = await openStory(page, guide[0], { port, theme });
        assert.equal(got.phase, 'finished', `${at} did not render`);
        const [yes, no] = [await page.evaluate(MEASURE, { selector: PAIR, index: 0 }), await page.evaluate(MEASURE, { selector: PAIR, index: 1 })];
        if (!yes || !no) { pair.push(`${at}: the pair shows ${[yes, no].filter(Boolean).length} of its 2 rails`); continue; }
        pair.push(...judge(`${at} Do`, yes));
        const wrong = judge(`${at} Don't`, no);
        if (wrong.length !== 2 || !wrong[0].includes('avatar starts at') || !wrong[1].includes('account name starts at')) {
          pair.push(`${at} Don't: ${wrong.length} findings, not the avatar's and the account name's: ${wrong.join('; ')}`);
        }
      }
    }
    assert.deepEqual(pair, []);

    // The coverage mutation: one sidebar and one menu that draw nothing. The check must
    // name both cases, or a lost case would pass as it did before.
    const centred = stories.find((s) => s.id === 'react-appshell--centered');
    assert.ok(centred, 'the coverage mutation needs react-appshell--centered');
    const HIDE = '.ui-app__rail, .ui-app__menu { display: none !important; }';
    const lost = new Map(cases);
    for (const size of SIZES) lost.set(key(centred.id, size.width, 'light'), await measure(page, centred, { port, size, theme: 'light', extra: HIDE }, openStory));
    const named = coverage(lost);
    for (const size of SIZES) {
      const at = key(centred.id, size.width, 'light');
      assert.ok(named.some((f) => f.startsWith(`${at}:`)), `a hidden case passed: the coverage check cannot see ${at}`);
    }

    // The #929 mutations: the folded account name back in the row, and a product name that
    // wraps. The judge must name each.
    const railFolded = stories.find((s) => s.id === 'react-appshell--rail-folded');
    assert.ok(railFolded, 'the #929 mutation needs react-appshell--rail-folded');
    const inRow = await measure(page, railFolded, { port, size: SIZES[0], theme: 'light', extra: '.ui-app__rail .ui-app__who { position: static; }' }, openStory);
    assert.ok(judge(railFolded.id, inRow).some((f) => f.includes('the avatar moves')), 'an avatar that moves on hover passed');
    const wrapped = await measure(page, centred, { port, size: SIZES[0], theme: 'light', extra: '.ui-app__rail .ui-app__brand > span { white-space: normal !important; }' }, openStory);
    assert.ok(judge(centred.id, wrapped).some((f) => f.includes('line(s)')), 'a product name on two lines passed');

    // The theme mutation: a case that renders a theme other than the one the plan
    // asked for. The check must name it, or a light case would pass as dark coverage.
    const band = stories.find((s) => s.id === 'react-appshell--band-actions');
    assert.ok(band, 'the theme mutation needs react-appshell--band-actions');
    const themed = new Map(cases);
    const at = key(band.id, 1280, 'light');
    themed.set(at, await measure(page, band, { port, size: SIZES[0], theme: 'light', forceTheme: 'dark' }, openStory));
    const namedTheme = coverage(themed);
    assert.ok(namedTheme.some((f) => f === `${at}: rendered theme dark, not the planned light`),
      `a wrong-theme case passed: the coverage check cannot see ${at}`);

    // The stale-exclusion mutation: each kind of ABSENT case gets what its reason says it
    // lacks. A one-section case takes a measured sidebar and menu, and a forced-light case
    // takes a dark render. The check must name each, or a stale exclusion would pass.
    const stale = new Map(cases);
    const alone = 'react-appshell--band-actions-alone';
    for (const size of SIZES) stale.set(key(alone, size.width, 'light'), cases.get(key(centred.id, size.width, 'light')));
    const forced = key('react-appshell--band-actions-light', 1280, 'dark');
    stale.set(forced, await measure(page, band, { port, size: SIZES[0], theme: 'dark' }, openStory));
    const namedStale = coverage(stale);
    for (const at of [...SIZES.map((size) => key(alone, size.width, 'light')), forced]) {
      assert.ok(ABSENT[at], `the stale-exclusion mutation needs ${at} in ABSENT`);
      assert.ok(namedStale.some((f) => f.startsWith(`${at}: ABSENT says`)), `a stale exclusion passed: the coverage check cannot see ${at}`);
    }

    // The render mutations: a one-section story that throws in its render, and one that
    // renders nothing. Each draws no sidebar, as the exclusion expects, so the check
    // must name each by its missing shell, or a broken story would pass as an absence.
    const lone = stories.find((s) => s.id === alone);
    assert.ok(lone, `the render mutations need ${alone}`);
    for (const mutate of [THROW, EMPTY]) {
      const broken = new Map(cases);
      for (const size of SIZES) broken.set(key(alone, size.width, 'light'), await measure(page, lone, { port, size, theme: 'light', mutate }, openStory));
      const namedBroken = coverage(broken);
      for (const size of SIZES) {
        const at = key(alone, size.width, 'light');
        assert.ok(namedBroken.includes(`${at}: ABSENT says "${ALONE}", but it measured no shell`),
          `a ${mutate === THROW ? 'thrown' : 'empty'} render passed: the coverage check cannot see ${at}`);
      }
    }

    // The mutation: the rows and the avatar as they were before #869. The walk must see
    // the glyphs, the labels and the avatar leave their columns.
    const folded = stories.find((s) => s.id === 'react-appshell--folded');
    assert.ok(folded, 'the mutation needs react-appshell--folded');
    const OLD = '.ui-app__rail .ui-nav--side .ui-nav__item, .ui-react-app__menu .ui-nav__item { padding-inline: 12px !important; gap: 11px !important; }'
      + ' .ui-nav__ic { width: auto !important; } .ui-app__av { margin-inline-start: 5.5px !important; }'
      + ' .ui-app__user-trigger .ui-avatar { margin-inline-start: -10px !important; }';
    const mutated = [];
    for (const story of [centred, folded]) {
      mutated.push(...judge(story.id, await measure(page, story, { port, size: SIZES[0], theme: 'light', extra: OLD }, openStory)));
    }
    for (const says of ['Overview starts at', 'avatar starts at', "avatar's centre"]) {
      assert.ok(mutated.some((f) => f.includes(says)), `the old rules passed: this walk cannot see "${says}"`);
    }

    // The #965 mutation: the rail back at the page's own level. At 820 the search field must
    // take the hit at the centre of a floating name, and the walk must name it.
    const sunk = judge(folded.id, await measure(page, folded, { port, size: TABLET, theme: 'light', extra: '.ui-app__rail { z-index: auto !important; }' }, openStory));
    assert.ok(sunk.some((f) => f.includes('floating name of') && f.includes('input.ui-input')), `a covered floating name passed: ${sunk.join('; ')}`);
  } finally {
    server.proc.kill();
    await browser.close();
  }
});
