/* Rule: the card tools and card rows of #987 hold in every story that draws them, in light and dark.
 *  - A round + button beside a group title says its name aloud and on hover, draws a circle,
 *    stands on the title's centre line at the card's text edge, and the keyboard reaches it with
 *    the kit ring.
 *  - A header line draws its line. A toggle in it folds the body away: the band then ends the
 *    card and draws no line. Show brings the body back 24px under the line. The focus stays on
 *    the button, and aria-expanded follows the body.
 *  - A card row keeps its label beside its value while the label has 8rem, and does not wrap it
 *    in less. A value under its label stands 4px under it, and a button, a switch or a choice
 *    stands 20px under it. A row in the app shell takes the shell's gap, so only its wrapping is
 *    held. A row-end glyph stays on its content's line at every width. An open row's end, its
 *    status and glyph, stays on its name's line at the row's end edge, also in the app shell
 *    beside a long name.
 * No step makes the page scroll sideways.
 *
 * The subjects are found, not listed: each story of storybook-static/index.json is opened once,
 * and a story that draws a `.ui-card__row` of a label and one more child, a
 * `.ui-card__head--line` or an Add button in a card head is a subject. A subject that no walk
 * measures fails, so a story the walk cannot read is a failure, not a pass.
 *
 * Off unless CARD_TOOLS=1: Playwright is not a dependency of this package, CI does not run it,
 * and the result is reported by hand in the pull request.
 *
 *   npm run build-storybook
 *   UI_PLAYWRIGHT=… CARD_TOOLS=1 node --test stories/card-tools-matrix.test.js
 *
 * The tools are walked at ten window sizes and on six devices: the Galaxy Z Fold 7 and Flip 7
 * and their cover screens from Playwright's list, and a two-screen phone of 466×678 and 890×626
 * at scale 3 with touch. The rows are measured at 320, 360, 390, 560, 820 and 1280 wide: both
 * sides of the 560px stack, and the narrow cells of a two-column page. After a toggle, the walk
 * reads the header line only once its layout holds for three frames in a row.
 *
 * Its limits: the default accent. Chromium touch is sent through the DevTools protocol, so it is
 * not a finger on glass. The tap zone of the + button is measured by stories/tap-zone.test.js.
 * The source half is in react/src/CardLayouts.test.tsx.
 */
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const build = path.join(root, 'storybook-static');
const SIZES = [[390, 844], [844, 390], [820, 1180], [1280, 800], [1920, 1080], [360, 800], [466, 678], [984, 1016], [1536, 864], [2560, 1440]];
const ROW_SIZES = [[320, 640], [360, 800], [390, 844], [560, 800], [820, 1180], [1280, 800]];
const DEVICES = ['Galaxy Z Fold 7', 'Galaxy Z Fold 7 Cover', 'Galaxy Z Flip 7', 'Galaxy Z Flip 7 Cover'];
const DUO = [[466, 678], [890, 626]];
const THEMES = ['light', 'dark'];
// Stories that must be found, so a discovery that finds nothing cannot pass.
const KNOWN = { tools: ['react-card-layouts--header-line', 'react-card-layouts--flat-group'], rows: ['guidelines-cards--cards-page', 'apps-preferences--default', 'apps-access-agents--default'] };

const frames = () => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(ok, 0))));
const clear = (colour) => colour === 'transparent' || /rgba\(.*,\s*0\)$/.test(colour);

/** The subjects that no walk measured. */
export const unmeasured = (subjects, measured) => subjects.filter((id) => !(measured.get(id) > 0));

// What a story draws that this gate measures.
const KINDS = () => {
  const shown = (el) => el.getClientRects().length > 0;
  return {
    rows: [...document.querySelectorAll('.ui-card__row')].filter((r) => r.children.length === 2 && shown(r)).length,
    tools: [...document.querySelectorAll('.ui-card__head--line, .ui-card__head button[aria-label^="Add"]')].filter(shown).length,
  };
};

// Each + button: its names, its shape, its place against the title and the card's text edge.
const ADDS = () => [...document.querySelectorAll('.ui-card__head button[aria-label^="Add"]')].filter((b) => b.getClientRects().length).map((button) => {
  const card = button.closest('.ui-card');
  const title = card.querySelector('.ui-card__title');
  const b = button.getBoundingClientRect();
  const t = title.getBoundingClientRect();
  const c = card.getBoundingClientRect();
  const s = getComputedStyle(button);
  const inset = parseFloat(getComputedStyle(card).paddingRight) + parseFloat(getComputedStyle(card).borderRightWidth);
  return { name: button.getAttribute('aria-label'), title: button.title,
    round: parseFloat(s.borderTopLeftRadius) >= b.height / 2 - 0.5 && Math.abs(b.width - b.height) <= 0.5,
    centre: (b.top + b.bottom) / 2 - (t.top + t.bottom) / 2, edge: c.right - inset - b.right };
});

// Move the focus to just before the nth + button, so one Tab reaches it from the keyboard.
const BEFORE_ADD = (n) => {
  const button = [...document.querySelectorAll('.ui-card__head button[aria-label^="Add"]')].filter((b) => b.getClientRects().length)[n];
  const stops = [...document.querySelectorAll('a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])')]
    .filter((el) => el.getClientRects().length > 0);
  const before = stops[stops.indexOf(button) - 1];
  if (before) before.focus(); else document.activeElement?.blur();
};
const RING = (n) => {
  const button = [...document.querySelectorAll('.ui-card__head button[aria-label^="Add"]')].filter((b) => b.getClientRects().length)[n];
  return document.activeElement === button && getComputedStyle(button).outlineStyle;
};

// Each header line: the band's line and what stands under it, or where the card ends.
const HEADS = () => [...document.querySelectorAll('.ui-card__head--line')].filter((h) => h.getClientRects().length).map((head) => {
  const card = head.closest('.ui-card');
  const button = head.querySelector('button[aria-controls]');
  const body = button ? document.getElementById(button.getAttribute('aria-controls')) : head.nextElementSibling;
  const h = head.getBoundingClientRect();
  const c = card.getBoundingClientRect();
  const doc = document.scrollingElement;
  return { text: head.textContent.trim(), toggle: Boolean(button), hidden: !body || body.hidden, name: button?.textContent.trim(),
    expanded: button?.getAttribute('aria-expanded'), focused: Boolean(button) && document.activeElement === button,
    line: getComputedStyle(head).borderBottomColor, under: !body || body.hidden ? null : body.getBoundingClientRect().top - h.bottom,
    end: c.bottom - parseFloat(getComputedStyle(card).borderBottomWidth) - h.bottom,
    over: doc.scrollWidth - doc.clientWidth };
});

// Each shown row of a label and one more child.
const ROWS = () => [...document.querySelectorAll('.ui-card__row')]
  .filter((r) => r.children.length === 2 && r.getClientRects().length)
  .map((r) => {
    const l = r.firstElementChild.getBoundingClientRect();
    // The value's top as the row lays it out: a link button hangs into the gap by a negative margin.
    let el = r.lastElementChild;
    while (el && !el.getClientRects().length) el = el.firstElementChild;
    const top = el ? el.getBoundingClientRect().top - parseFloat(getComputedStyle(el).marginTop) : -Infinity;
    const line = parseFloat(getComputedStyle(r.firstElementChild).lineHeight);
    return { text: r.textContent.trim().slice(0, 40), under: top >= l.bottom - 1 ? top - l.bottom : null,
      wraps: l.height > line * 1.5, width: l.width, shell: Boolean(r.closest('.ui-app__main')),
      control: r.matches(':has(.ui-btn, .ui-switch), :has(> .ui-seg)'),
      glyph: r.matches(':has(> .ui-card__glyph:last-child)'),
      // How far an open row's end stands from the row's end edge, inside its padding.
      open: r.matches('.ui-card__row--open') ? r.getBoundingClientRect().right - parseFloat(getComputedStyle(r).paddingRight) - r.lastElementChild.getBoundingClientRect().right : null,
      side: r.matches(':has(> .ui-badge:last-child), :has(> .ui-card__glyph:last-child)') };
  });

async function visit(page, id, theme) {
  await page.goto(`http://127.0.0.1:${page.port}/iframe.html?id=${id}&viewMode=story&globals=theme:${theme}`);
  await page.waitForFunction((want) => window.__STORYBOOK_PREVIEW__?.currentRender?.phase === 'finished'
    && window.__STORYBOOK_PREVIEW__.currentRender.id === want, id, { timeout: 15000 });
  await page.waitForFunction(() => document.fonts.status === 'loaded');
  await page.evaluate(frames);
}

/** Reads the nth header line once its layout holds for three frames in a row, not after a fixed wait. */
async function settled(page, n) {
  let last = '';
  let same = 0;
  for (let tries = 0; tries < 120; tries += 1) {
    await page.evaluate(frames);
    const t = (await page.evaluate(HEADS))[n];
    const now = JSON.stringify(t);
    same = now === last ? same + 1 : 0;
    if (same === 2) return t;
    last = now;
  }
  throw new Error(`header line ${n} did not settle in 120 frames: ${last}`);
}

/** Measures the rows of the open story. Returns how many rows it measured. */
async function rows(page, at, found) {
  const all = await page.evaluate(ROWS);
  for (const r of all) {
    const want = r.control ? 20 : 4;
    // The app shell sets its own row gap (layout.css, tap-zone.css), so its rows are held to the wrap check only.
    if (r.under !== null && !r.shell && !r.glyph && r.open === null && Math.abs(r.under - want) > 1) found.push(`${at} "${r.text}": the value stands ${r.under.toFixed(1)}px under its label, not ${want}px`);
    if (r.under !== null && r.glyph) found.push(`${at} "${r.text}": the glyph drops ${r.under.toFixed(1)}px under its content`);
    if (r.under !== null && r.open !== null) found.push(`${at} "${r.text}": the end drops ${r.under.toFixed(1)}px under its name`);
    if (r.open !== null && Math.abs(r.open) > 1) found.push(`${at} "${r.text}": the end stands ${r.open.toFixed(1)}px from the row's end edge`);
    // An open row keeps its end beside its name, so its name wraps instead.
    if (r.under === null && !r.side && r.open === null && r.wraps && r.width < 127) found.push(`${at} "${r.text}": the label wraps in ${r.width.toFixed(0)}px beside its value`);
  }
  return all.length;
}

/** Walks the tools of the open story: each + by its names and by key, each header line, and each
 *  toggle by click or tap and back by key. Returns how many tools it measured. */
async function walk(page, at, touch, found) {
  let measured = 0;
  const adds = await page.evaluate(ADDS);
  for (const [n, add] of adds.entries()) {
    const it = `${at} + "${add.name}"`;
    if (add.title !== add.name) found.push(`${it}: the hover title is "${add.title}"`);
    if (!add.round) found.push(`${it}: the button is not a circle`);
    if (Math.abs(add.centre) > 1) found.push(`${it}: ${add.centre.toFixed(1)}px off the title's centre line`);
    if (Math.abs(add.edge) > 1) found.push(`${it}: ${add.edge.toFixed(1)}px off the card's text edge`);
    await page.evaluate(BEFORE_ADD, n);
    await page.keyboard.press('Tab');
    const ring = await page.evaluate(RING, n);
    if (ring !== 'solid') found.push(`${it}: Tab did not reach it with the kit ring (${ring})`);
    measured += 1;
  }

  const heads = await page.evaluate(HEADS);
  for (const [n, s] of heads.entries()) {
    const it = `${at} line "${s.text}"`;
    if (clear(s.line)) found.push(`${it}: the band draws no line`);
    if (s.under !== null && Math.abs(s.under - 24) > 1) found.push(`${it}: the body stands ${s.under}px under the line, not 24px`);
    if (s.over > 0) found.push(`${it}: the page scrolls ${s.over}px sideways`);
    measured += 1;
    if (!s.toggle) continue;

    const button = page.locator('.ui-card__head--line').nth(n).locator('button[aria-controls]');
    if (touch) await button.tap({ timeout: 5000 }); else await button.click({ timeout: 5000 });
    await page.waitForFunction((i) => document.querySelectorAll('.ui-card__head--line')[i].querySelector('button[aria-controls]').getAttribute('aria-expanded') === 'false', n);
    let t = await settled(page, n);
    const step = `${it} ${t.name} after ${touch ? 'tap' : 'click'}`;
    if (!t.hidden || t.expanded !== 'false') found.push(`${step}: the body did not fold away ${JSON.stringify(t)}`);
    if (!touch && !t.focused) found.push(`${step}: the focus left the button`);
    if (!clear(t.line)) found.push(`${step}: the band still draws its line, ${t.line}`);
    if (Math.abs(t.end) > 1) found.push(`${step}: the card ends ${t.end.toFixed(1)}px under the band`);
    if (t.over > 0) found.push(`${step}: the page scrolls ${t.over}px sideways`);

    await button.focus();
    await page.keyboard.press('Enter');
    await page.waitForFunction((i) => document.querySelectorAll('.ui-card__head--line')[i].querySelector('button[aria-controls]').getAttribute('aria-expanded') === 'true', n);
    t = await settled(page, n);
    if (t.hidden || t.expanded !== 'true') found.push(`${it} key: the body did not come back ${JSON.stringify(t)}`);
    if (!t.focused) found.push(`${it} key: the focus left the button`);
    if (clear(t.line)) found.push(`${it} key: the band draws no line`);
    if (t.under !== null && Math.abs(t.under - 24) > 1) found.push(`${it} key: the body stands ${t.under}px under the line, not 24px`);
    if (t.over > 0) found.push(`${it} key: the page scrolls ${t.over}px sideways`);
  }
  return measured;
}

// One browser, one server and one discovery for both tests.
let shared;
async function setup() {
  if (shared) return shared;
  const { serve, playwright } = await import('./lib/dropdown-contain.js');
  const pw = await playwright();
  assert.ok(pw, 'CARD_TOOLS=1 was set and no Playwright could be resolved. Point UI_PLAYWRIGHT at one.');
  assert.ok(existsSync(path.join(build, 'index.json')), `no Storybook build at ${build}. Run: npm run build-storybook`);
  const ids = Object.entries(JSON.parse(readFileSync(path.join(build, 'index.json'), 'utf8')).entries)
    .filter(([, e]) => e.type === 'story').map(([id]) => id);
  const browser = await pw.chromium.launch({ executablePath: process.env.UI_CHROME });
  const server = await serve(build, path.join(build, 'iframe.html'));
  const open = async (context, theme, id) => {
    const ctx = await browser.newContext({ ...context, timezoneId: 'UTC', reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    page.port = server.port;
    if (id) await visit(page, id, theme);
    return { ctx, page };
  };

  // Discovery: each story once, at 1280×800 in light.
  const subjects = { rows: [], tools: [] };
  const broken = [];
  const { ctx, page } = await open({ viewport: { width: 1280, height: 800 } }, 'light');
  for (const id of ids) {
    try { await visit(page, id, 'light'); } catch { broken.push(id); continue; }
    const kinds = await page.evaluate(KINDS);
    if (kinds.rows) subjects.rows.push(id);
    if (kinds.tools) subjects.tools.push(id);
  }
  await ctx.close();
  process.stdout.write(`discovered ${subjects.rows.length} row stories and ${subjects.tools.length} tool stories in ${ids.length}; ${broken.length} did not render: ${broken.join(', ')}\n`);
  for (const kind of ['rows', 'tools']) for (const id of KNOWN[kind]) assert.ok(subjects[kind].includes(id), `discovery did not find ${id} among the ${kind} stories`);
  shared = { pw, open, subjects, close: async () => { await browser.close(); server.proc.kill(); } };
  return shared;
}
after(async () => { if (shared) await shared.close(); });

const ON = { skip: process.env.CARD_TOOLS !== '1' && 'set CARD_TOOLS=1' };

test('the + button and the header line hold in each story that draws them, at every size and device', ON, async () => {
  const { pw, open, subjects } = await setup();
  const contexts = [
    ...SIZES.map(([width, height]) => [`${width}×${height}`, { viewport: { width, height } }]),
    ...DEVICES.map((name) => { assert.ok(pw.devices[name], `Playwright has no device "${name}"`); return [name, pw.devices[name]]; }),
    ...DUO.map(([width, height]) => [`two-screen ${width}×${height}`, { viewport: { width, height }, deviceScaleFactor: 3, hasTouch: true, isMobile: true }]),
  ];
  const run = async (context, theme, id, fn) => {
    const { ctx, page } = await open(context, theme, id);
    try { return await fn(page); } finally { await ctx.close(); }
  };
  const findings = [];
  const table = [];
  const measured = new Map();
  for (const id of subjects.tools) {
    for (const [label, context] of contexts) {
      const mine = [];
      for (const theme of THEMES) {
        const n = await run(context, theme, id, (page) => walk(page, `${id} ${label} ${theme}`, Boolean(context.hasTouch), mine));
        measured.set(id, (measured.get(id) ?? 0) + n);
      }
      findings.push(...mine);
      table.push(`| ${id} | ${label} | ${context.viewport.width}×${context.viewport.height} | ${context.hasTouch ? 'touch' : 'mouse'} | ${mine.length ? 'fail' : 'pass'} |`);
    }
  }
  process.stdout.write(`| Story | Size or device | Viewport | Input | Result |\n| --- | --- | --- | --- | --- |\n${table.join('\n')}\n`);
  assert.deepEqual(unmeasured(subjects.tools, measured), [], 'a story with card tools was not measured');
  assert.deepEqual(findings, []);

  // The mutations: each check must see its own failure.
  const caught = [];
  const mutate = (id, css, says) => run({ viewport: { width: 1280, height: 800 } }, 'light', id, async (page) => {
    await page.addStyleTag({ content: css });
    await page.evaluate(frames);
    const found = [];
    const n = await walk(page, 'mutated', false, found);
    caught.push([says, found.some((f) => f.includes(says)) || (says === 'not measured' && unmeasured([id], new Map([[id, n]])).length === 1)]);
  });
  const head = KNOWN.tools[0];
  await mutate(head, '.ui-card__head--line:has(+ [hidden]) { border-bottom-color: var(--border) !important; }', 'still draws its line');
  await mutate(head, '.ui-card__head--line:has(+ [hidden]) { margin-bottom: 0 !important; }', 'under the band');
  await mutate(head, '.ui-card__head--line { margin-bottom: var(--space-3) !important; }', 'not 24px');
  await mutate(head, '.ui-card__head .ui-btn--icon { border-radius: 4px !important; }', 'not a circle');
  await mutate(head, '.ui-card__head .ui-btn--icon { margin-right: 8px !important; }', 'text edge');
  await mutate(head, '.ui-card__head { align-items: flex-start !important; min-height: 80px; }', 'centre line');
  await mutate(head, '.ui-card__head--line, .ui-card__head .ui-btn--icon { display: none !important; }', 'not measured');
  assert.deepEqual(caught.filter(([, ok]) => !ok).map(([says]) => says), [], 'a check did not see its own failure');
});

test('the card rows hold in each story that draws them, in light and dark', ON, async () => {
  const { open, subjects } = await setup();
  const findings = [];
  const measured = new Map();
  for (const [width, height] of ROW_SIZES) for (const theme of THEMES) {
    const { ctx, page } = await open({ viewport: { width, height } }, theme);
    try {
      for (const id of subjects.rows) {
        try { await visit(page, id, theme); } catch { findings.push(`${id} ${width}×${height} ${theme}: the story did not render`); continue; }
        measured.set(id, (measured.get(id) ?? 0) + await rows(page, `${id} ${width}×${height} ${theme}`, findings));
      }
    } finally { await ctx.close(); }
  }
  process.stdout.write(`measured the rows of ${measured.size} stories at ${ROW_SIZES.length} sizes in ${THEMES.length} themes\n`);
  assert.deepEqual(unmeasured(subjects.rows, measured), [], 'a story with card rows was not measured');
  assert.deepEqual(findings, []);

  // The mutations: the label shrinks beside its value, the stacked value takes the 20px gap,
  // the chevron stays at the row's end, and a story whose rows the walk cannot see is reported as not measured.
  const caught = [];
  const [cards, , agents] = KNOWN.rows;
  for (const [id, width, css, says] of [[cards, 1280, '.ui-card__row { flex-wrap: nowrap !important; } .ui-card__row > * { flex: 0 1 auto !important; }', 'wraps in'],
    [cards, 390, '.ui-card__row { row-gap: var(--space-5) !important; }', 'not 4px'],
    [cards, 390, '.ui-card__row:has(.ui-btn, .ui-switch) { row-gap: var(--space-1) !important; }', 'not 20px'],
    [agents, 390, '.ui-card__row:has(> .ui-card__glyph:last-child) { flex-wrap: wrap !important; }', 'glyph drops'],
    [cards, 390, '.ui-card__row { display: none !important; }', 'not measured']]) {
    const { ctx, page } = await open({ viewport: { width, height: 800 } }, 'light', id);
    try {
      await page.addStyleTag({ content: css });
      await page.evaluate(frames);
      const found = [];
      const n = await rows(page, 'mutated', found);
      const missed = unmeasured([id], new Map([[id, n]]));
      caught.push([says, says === 'not measured' ? missed.length === 1 : found.some((f) => f.includes(says))]);
    } finally { await ctx.close(); }
  }
  assert.deepEqual(caught.filter(([, ok]) => !ok).map(([says]) => says), [], 'a check did not see its own failure');
});

// The open rows of the Cards page, moved into an app shell's main column, with a long first name:
// the shell wraps its own card rows at 720px and narrower. Its limit: the shell is the bare
// `.ui-app__main` column, not a whole AppShell story, so the rail and the top bar are not drawn.
const IN_SHELL = (name) => {
  const card = document.querySelector('.ui-card__row--open').closest('.ui-card');
  const main = document.createElement('div');
  main.className = 'ui-app__main';
  card.replaceWith(main);
  main.append(card);
  card.querySelector('.ui-card__row--open .lab').textContent = name;
};

test('an open row in the app shell keeps its end on the row\'s end beside a long name', ON, async () => {
  const { open } = await setup();
  const [cards] = KNOWN.rows;
  const walk = async (width, theme, css) => {
    const { ctx, page } = await open({ viewport: { width, height: 800 } }, theme, cards);
    try {
      await page.evaluate(IN_SHELL, 'Invoice reader for the northern region');
      if (css) await page.addStyleTag({ content: css });
      await page.evaluate(frames);
      const found = [];
      const n = await rows(page, `${width} ${theme}`, found);
      return { found, n };
    } finally { await ctx.close(); }
  };
  const findings = [];
  for (const width of [320, 390, 560, 720]) for (const theme of THEMES) {
    const { found, n } = await walk(width, theme);
    assert.ok(n > 0, `${width} ${theme}: no card row was measured`);
    findings.push(...found);
  }
  assert.deepEqual(findings, []);
  // The mutation: the shell's wrap reaches the open row again, as before #987's fix.
  const { found } = await walk(390, 'light', '.ui-app__main .ui-card__row--open { flex-wrap: wrap !important; gap: var(--space-3) !important; }');
  assert.ok(found.some((f) => f.includes('the end drops')), 'the check did not see an end under a long name');
});
