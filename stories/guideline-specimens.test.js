/* Rule: seven guideline specimens from #877 and the Pagination page from #969 hold their layout
 * at every size, and their controls answer the keys and clicks a reader uses.
 *  - Drawers, Spaced label rows: each value stays beside its label, with 16px between rows.
 *  - File drop, Paint the target only while a file is over it: the target's edge is the
 *    accepting panel's edge, and the notes panel beside it stays out of the target. The
 *    switch above the pair takes the targets away with No file and brings them back.
 *  - Going back: the back link's arrow starts on the page title's edge, and the page's
 *    content stands under the title.
 *  - Account and settings, own navigation: the good window takes 2/3 of a shared row. Each
 *    account window has the kit modal's edge and shadow, and no border.
 *  - Spacing, in the dark theme: a table on a stage has the stage's ground.
 *  - Notifications: Mark all read with Undo, a row that opens its record, Escape, and Retry.
 *  - Microcopy: the good switch renames itself, and Dismiss answers its press.
 *  - Pagination: each Load more part stands under the rows of its feed, inside its width.
 * After each action the focus stays where the reader left it, Escape closes the bell, no fixed
 * element moves by more than 1px, the cumulative layout shift stays under 0.1, and the page
 * does not scroll sideways.
 *
 * Off unless GUIDELINE_SPECIMENS=1: Playwright and web-vitals are not dependencies of this
 * package, CI does not run it, and the result is reported by hand in the pull request.
 *
 *   npm run build-storybook
 *   UI_PLAYWRIGHT=… UI_WEB_VITALS=…/web-vitals/dist/web-vitals.iife.js GUIDELINE_SPECIMENS=1 \
 *     node --test stories/guideline-specimens.test.js
 *
 * It opens each page at ten window sizes and on six devices: the Galaxy Z Fold 7 and Flip 7
 * and their cover screens from Playwright's list, and a two-screen phone of 466×678 and
 * 890×626 at scale 3 with touch.
 *
 * Its limits: one engine, the light theme (the dark theme for Spacing) and the default accent. The layout shift is
 * web-vitals' onCLS, which does not count a shift within 500ms of an input. The focus check
 * reads where the focus is, not whether a ring shows. No mutation removes the pinned bells
 * or the focus moves: react/src/showcases/Notifications.test.tsx holds those in JSDOM.
 * why: #877
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const SIZES = [[390, 844], [844, 390], [820, 1180], [1280, 800], [1920, 1080], [360, 800], [466, 678], [984, 1016], [1536, 864], [2560, 1440]];
const DEVICES = ['Galaxy Z Fold 7', 'Galaxy Z Fold 7 Cover', 'Galaxy Z Flip 7', 'Galaxy Z Flip 7 Cover'];
const DUO = [[466, 678], [890, 626]];

// Each page's layout, read in the page. A finding is a string; none means it holds.
const LAYOUT = {
  drawers: () => {
    const rows = [...document.querySelectorAll('[data-rule="rows"] [data-specimen="do"] .gd-spaced .ui-drawer__row')];
    if (!rows.length) return ['no spaced rows: the check measured nothing'];
    const found = [];
    rows.forEach((row, i) => {
      const dt = row.querySelector('dt').getBoundingClientRect();
      const dd = row.querySelector('dd').getBoundingClientRect();
      if (dd.left < dt.right || Math.abs(dd.top - dt.top) > 1) found.push(`row ${i + 1}: the value is not beside its label`);
      const next = rows[i + 1]?.querySelector('dt').getBoundingClientRect();
      if (next && next.top - dt.bottom < 15.5) found.push(`row ${i + 1}: ${next.top - dt.bottom}px to the next row, not 16px`);
    });
    return found;
  },
  'file-drop': () => {
    const cell = document.querySelector('[data-rule="on-drag"] [data-specimen="do"]');
    const drop = cell?.querySelector('.ui-drop');
    const target = drop?.querySelector('.ui-drop__target');
    const notes = [...(cell?.querySelectorAll('.gf-panel') ?? [])].find((p) => !p.contains(target));
    if (!target || !notes) return ['no target or no notes panel: the check measured nothing'];
    const d = drop.getBoundingClientRect();
    const t = target.getBoundingClientRect();
    const n = notes.getBoundingClientRect();
    const found = [];
    if (['left', 'top', 'right', 'bottom'].some((k) => Math.abs(d[k] - t[k]) > 1)) found.push('the target is not the accepting panel\'s edge');
    if (n.top < t.bottom) found.push('the notes panel is under the target');
    return found;
  },
  'going-back': () => {
    const heads = [...document.querySelectorAll('.gb-head')].filter((h) => h.querySelector(':scope > .ui-back') && h.querySelector('.gb-title'));
    if (!heads.length) return ['no head with a back link: the check measured nothing'];
    const found = [];
    heads.forEach((head, i) => {
      const back = head.querySelector(':scope > .ui-back');
      // The chevron's own line, not its 16px box: the eye reads the stroke's edge.
      const arrow = back.querySelector('svg polyline, svg path').getBoundingClientRect();
      const title = head.querySelector('.gb-title').getBoundingClientRect();
      if (Math.abs(arrow.left - title.left) > 1) found.push(`head ${i + 1}: the arrow starts ${arrow.left - title.left}px from the title`);
      if (back.getBoundingClientRect().height < 32) found.push(`head ${i + 1}: the back link is under 32px high`);
      if (back.getBoundingClientRect().left < 0) found.push(`head ${i + 1}: the chevron is outside the view`);
      const body = head.querySelector(':scope > .ui-app__body')?.getBoundingClientRect();
      if (!body) found.push(`head ${i + 1}: no page content`);
      else if (body.top < title.bottom) found.push(`head ${i + 1}: the content is not under the title`);
    });
    return found;
  },
  account: () => {
    // The kit modal's own edge, read from a modal shell that no picture sheet touches.
    const probe = document.body.appendChild(Object.assign(document.createElement('div'), { className: 'rx-modal' }));
    const edge = getComputedStyle(probe).boxShadow;
    probe.remove();
    const panels = [...document.querySelectorAll('.gas-modal__panel')];
    if (!panels.length) return ['no account window: the check measured nothing'];
    const found = [];
    panels.forEach((panel, i) => {
      const css = getComputedStyle(panel);
      if (css.borderTopWidth !== '0px' || css.boxShadow !== edge) found.push(`window ${i + 1}: the window edge is not the kit modal's`);
    });
    const cell = (k) => document.querySelector(`[data-rule="nav"] .gc-cell[data-specimen="${k}"]`)?.getBoundingClientRect();
    const good = cell('do');
    const bad = cell('dont');
    if (!good || !bad) return ['no nav pair: the check measured nothing'];
    // Wrapped, each takes the row. On one row, the good one takes 2/3 of it.
    if (Math.abs(good.top - bad.top) > 1) return found.concat(Math.abs(good.width - bad.width) > 1 ? ['the wrapped pair differs in width'] : []);
    const share = good.width / (good.width + bad.width);
    return found.concat(Math.abs(share - 2 / 3) > 0.02 ? [`the good window takes ${share.toFixed(3)} of the row`] : []);
  },
  spacing: () => {
    const scrolls = [...document.querySelectorAll('.gl-stage .ui-table-scroll')];
    if (!scrolls.length) return ['no table on a stage: the check measured nothing'];
    const found = scrolls.flatMap((frame, i) => {
      const ground = getComputedStyle(frame.closest('.gl-stage')).backgroundColor;
      const table = getComputedStyle(frame).backgroundColor;
      return table === ground ? [] : [`table ${i + 1}: the table ground ${table} is not the stage's ${ground}`];
    });
    // #1027: in the text-edge Do, the Attach label starts where the editor's text starts. In the
    // Don't, it starts on the editor's border.
    const left = (el) => { const range = document.createRange(); range.selectNodeContents(el); return range.getBoundingClientRect().left; };
    const editor = (k) => document.querySelector(`[data-rule="text-edge"] .gc-cell[data-specimen="${k}"] .ui-card`);
    const [good, bad] = [editor('do'), editor('dont')];
    if (!good || !bad) return found.concat(['no text-edge pair: the check measured nothing']);
    const label = (card) => left(card.querySelector('.ui-btn--ghost .ui-btn__label'));
    if (Math.abs(label(good) - left(good.querySelector('p'))) > 1) found.push(`text-edge do: the Attach label starts at ${label(good)}, the text at ${left(good.querySelector('p'))}`);
    if (Math.abs(label(bad) - bad.getBoundingClientRect().left) > 2) found.push(`text-edge don't: the Attach label is not on the border`);
    // In both editors the toolbar sits one inner gap, 8px, under the text. It once touched it.
    for (const [k, card] of [['do', good], ['don\'t', bad]]) {
      const gap = card.querySelector('.ui-toolbar').getBoundingClientRect().top - card.querySelector('p').getBoundingClientRect().bottom;
      if (Math.abs(gap - 8) > 1) found.push(`text-edge ${k}: the toolbar sits ${gap}px under the text, not 8px`);
    }
    return found;
  },
  pagination: () => {
    const feeds = [...document.querySelectorAll('.gp-feed')];
    if (!feeds.length) return ['no feed: the check measured nothing'];
    return feeds.flatMap((feed, i) => {
      const rows = feed.firstElementChild.getBoundingClientRect();
      const part = feed.querySelector('.ui-pager').getBoundingClientRect();
      const box = feed.getBoundingClientRect();
      if (part.top < rows.bottom - 1) return [`feed ${i + 1}: the part is not under the rows`];
      return part.left < box.left - 1 || part.right > box.right + 1 ? [`feed ${i + 1}: the part leaves the feed`] : [];
    });
  },
};

const BELL = '[data-rule="bell-toast-callout"] [data-specimen="do"] .ui-dropdown';
const RETRY = '[data-rule="failed-load"] [data-specimen="do"] .ui-dropdown';
const bellName = (page) => page.locator(`${BELL} > button`);
const named = (locator, name) => locator.and(locator.page().getByRole('button', { name })).waitFor();
const SWITCH = '[data-rule="state-not-destination"] [data-specimen="do"] input';
const DISMISS = '[data-rule="never-nameless"] [data-specimen="do"] button';
const DROP = '[data-rule="on-drag"] .gc-above [role="radiogroup"]';
const TARGET = '[data-rule="on-drag"] .ui-drop__target';

// Each page, its actions in order, and where the focus must be after each one. Each action
// names the state it waits for, so no step waits on time.
const PAGES = [
  { key: 'drawers', id: 'guidelines-drawers--drawers', actions: [] },
  { key: 'file-drop', id: 'guidelines-file-drop--file-drop', actions: [
    ['click: No file', DROP, async (page) => {
      await page.locator(DROP).getByRole('radio', { name: 'No file' }).click();
      await page.locator(TARGET).first().waitFor({ state: 'detached' });
    }],
    ['key: ArrowLeft', DROP, async (page) => {
      await page.keyboard.press('ArrowLeft');
      await page.locator(TARGET, { hasText: 'Drop statement here' }).waitFor();
    }],
  ] },
  { key: 'going-back', id: 'guidelines-going-back--going-back', actions: [] },
  { key: 'account', id: 'guidelines-account-and-settings--account-and-settings', actions: [] },
  { key: 'spacing', id: 'guidelines-spacing--spacing', theme: 'dark', actions: [] },
  { key: 'notifications', id: 'guidelines-notifications--notifications', actions: [
    ['click: Mark all read', BELL, async (page) => {
      await page.locator(BELL).getByRole('menuitem', { name: 'Mark all read' }).click();
      await page.locator('.ui-toast-stack .ui-toast__title', { hasText: '3 notifications marked read' }).waitFor();
    }],
    ['click: Undo', null, async (page) => {
      await page.locator('.ui-toast-stack').getByRole('button', { name: 'Undo' }).click();
      await named(bellName(page), 'Notifications, 3 unread');
    }],
    ['key: Enter on the bell', BELL, async (page) => {
      await bellName(page).focus();
      await page.keyboard.press('Enter');
      await page.locator(`${BELL}.open`).waitFor();
    }],
    ['key: Escape', `${BELL} > button`, async (page) => {
      await page.keyboard.press('Escape');
      await page.locator(`${BELL}.open`).waitFor({ state: 'detached' });
    }],
    ['click: a row', null, async (page) => {
      await bellName(page).click();
      await page.locator(BELL).getByRole('menuitem', { name: /Payout run PR-204 failed/ }).click();
      await page.getByRole('region', { name: 'Payout run PR-204' }).waitFor();
    }],
    ['click: Retry', RETRY, async (page) => {
      await page.locator(RETRY).getByRole('menuitem', { name: 'Retry' }).click();
      await page.locator(RETRY).getByRole('menuitem', { name: /Payout run PR-204 failed/ }).waitFor();
    }],
  ] },
  { key: 'pagination', id: 'guidelines-pagination--pagination', actions: [] },
  { key: 'microcopy', id: 'guidelines-microcopy-and-tone--microcopy', actions: [
    ['click: the switch', SWITCH, async (page) => {
      // The input is a 0x0 box, so the reader presses the switch's label.
      await page.locator('[data-rule="state-not-destination"] [data-specimen="do"] .ui-switch').click();
      await page.locator(`${SWITCH}[aria-label="In-app notifications, off"]`).waitFor({ state: 'attached' });
    }],
    ['key: Space', SWITCH, async (page) => {
      await page.keyboard.press('Space');
      await page.locator(`${SWITCH}[aria-label="In-app notifications, on"]`).waitFor({ state: 'attached' });
    }],
    ['click: Dismiss', DISMISS, async (page) => {
      await page.locator(DISMISS).click();
      await page.getByText('Notice dismissed').waitFor();
    }],
  ] },
];

// The state after one action: the fixed elements' places, the free bell, the focus, the layout
// shift so far and the page's sideways overflow.
// A toast stack is fixed by its bottom right and grows upwards, so each fixed element is read
// at that corner. Each page bell has its own stack, so the index tells them apart.
const READ = ({ bell, focus }) => {
  const fixed = [...document.querySelectorAll('body *')].filter((e) => getComputedStyle(e).position === 'fixed')
    .map((e, i) => { const r = e.getBoundingClientRect(); return { name: `${i} ${e.tagName.toLowerCase()}.${[...e.classList].join('.')}`, x: r.right, y: r.bottom }; });
  const doc = document.scrollingElement;
  return {
    fixed, cls: window.__cls, over: doc.scrollWidth - doc.clientWidth,
    open: Boolean(document.querySelector(`${bell}.open`)),
    focused: focus ? Boolean(document.querySelector(focus)?.contains(document.activeElement)) : true,
  };
};
const frames = () => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(ok, 0))));

async function open(browser, port, vitals, context, id, theme = 'light') {
  const ctx = await browser.newContext({ ...context, timezoneId: 'UTC' });
  await ctx.addInitScript({ content: `${vitals}\nwindow.__cls = 0; webVitals.onCLS((m) => { window.__cls = m.value; }, { reportAllChanges: true });` });
  const page = await ctx.newPage();
  await page.goto(`http://127.0.0.1:${port}/iframe.html?id=${id}&viewMode=story&globals=theme:${theme}`);
  await page.waitForFunction((want) => window.__STORYBOOK_PREVIEW__?.currentRender?.phase === 'finished'
    && window.__STORYBOOK_PREVIEW__.currentRender.id === want, id);
  await page.locator('[data-rule]').first().waitFor();
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  await page.evaluate(frames);
  return { ctx, page };
}

async function walk(page, label, subject) {
  const found = (LAYOUT[subject.key] ? await page.evaluate(LAYOUT[subject.key]) : []).map((f) => `${label}: ${f}`);
  let before = await page.evaluate(READ, { bell: BELL });
  let ran = 0;
  for (const [name, focus, run] of subject.actions) {
    await run(page);
    await page.evaluate(frames);
    const after = await page.evaluate(READ, { bell: BELL, focus });
    ran += 1;
    for (const c of after.fixed) {
      const was = before.fixed.find((b) => b.name === c.name);
      if (was && Math.max(Math.abs(c.x - was.x), Math.abs(c.y - was.y)) > 1) found.push(`${label} ${name}: ${c.name} moved ${c.x - was.x},${c.y - was.y}px`);
    }
    if (!after.focused) found.push(`${label} ${name}: the focus left ${focus}`);
    if (name === 'key: Escape' && after.open) found.push(`${label} ${name}: Escape left the bell open`);
    if (!(after.cls < 0.1)) found.push(`${label} ${name}: the layout shift is ${after.cls}`);
    if (after.over > 0) found.push(`${label} ${name}: the page scrolls ${after.over}px sideways`);
    before = after;
  }
  const end = await page.evaluate(READ, { bell: BELL });
  if (end.over > 0 && !subject.actions.length) found.push(`${label}: the page scrolls ${end.over}px sideways`);
  return { found, ran };
}

test('eight guideline specimens hold their layout and answer each key and click', {
  skip: process.env.GUIDELINE_SPECIMENS !== '1' && 'set GUIDELINE_SPECIMENS=1',
}, async () => {
  const { serve, playwright } = await import('./lib/dropdown-contain.js');
  const pw = await playwright();
  assert.ok(pw, 'GUIDELINE_SPECIMENS=1 was set and no Playwright could be resolved. Point UI_PLAYWRIGHT at one.');
  const vitalsPath = process.env.UI_WEB_VITALS;
  assert.ok(vitalsPath && existsSync(vitalsPath), 'point UI_WEB_VITALS at web-vitals/dist/web-vitals.iife.js');
  const vitals = readFileSync(vitalsPath, 'utf8');
  const build = path.join(root, 'storybook-static');
  assert.ok(existsSync(path.join(build, 'index.json')), `no Storybook build at ${build}. Run: npm run build-storybook`);
  const built = Object.keys(JSON.parse(readFileSync(path.join(build, 'index.json'), 'utf8')).entries);
  for (const { id } of PAGES) assert.ok(built.includes(id), `the Storybook build has no ${id}`);

  const subjects = [
    ...SIZES.map(([width, height]) => [`${width}×${height}`, { viewport: { width, height } }]),
    ...DEVICES.map((name) => { assert.ok(pw.devices[name], `Playwright has no device "${name}"`); return [name, pw.devices[name]]; }),
    ...DUO.map(([width, height]) => [`two-screen ${width}×${height}`, { viewport: { width, height }, deviceScaleFactor: 3, hasTouch: true, isMobile: true }]),
  ];
  const browser = await pw.chromium.launch({ executablePath: process.env.UI_CHROME });
  const server = await serve(build, path.join(build, 'iframe.html'));
  try {
    const findings = [];
    const table = [];
    for (const subject of PAGES) for (const [label, context] of subjects) {
      const { ctx, page } = await open(browser, server.port, vitals, context, subject.id, subject.theme);
      const { found, ran } = await walk(page, `${subject.key} ${label}`, subject);
      findings.push(...found);
      assert.equal(ran, subject.actions.length, `${label}: ${ran} of ${subject.actions.length} actions ran`);
      table.push(`${subject.key} ${label}: ${ran} actions, ${found.length ? 'fail' : 'pass'}`);
      await ctx.close();
    }
    process.stdout.write(`${table.join('\n')}\n`);
    assert.equal(table.length, PAGES.length * (SIZES.length + DEVICES.length + DUO.length), 'a size or a device was not measured');
    assert.deepEqual(findings, []);

    // Each mutation takes back one change, and the walk has to see it.
    const caught = [];
    const mutate = async (key, css, says) => {
      const subject = PAGES.find((p) => p.key === key);
      const { ctx, page } = await open(browser, server.port, vitals, { viewport: { width: 1280, height: 800 } }, subject.id, subject.theme);
      await page.addStyleTag({ content: css });
      await page.evaluate(frames);
      const { found } = await walk(page, 'mutated', { key, actions: [] });
      caught.push([says, found.some((f) => f.includes(says))]);
      await ctx.close();
    };
    await mutate('drawers', '.gd-spaced { row-gap: 0 !important; }', 'to the next row');
    await mutate('drawers', '.gd-spaced { grid-template-columns: minmax(0, 1fr) !important; }', 'not beside its label');
    await mutate('file-drop', '[data-rule="on-drag"] .ui-drop { position: static !important; }', 'accepting panel');
    await mutate('spacing', '.gl-sp__box > .ui-btn--ghost:first-child { margin-inline-start: 0 !important; }', 'the Attach label starts');
    await mutate('spacing', '.ui-card > * + .ui-toolbar { margin-top: 0 !important; }', 'the toolbar sits');
    await mutate('going-back', '.gb-head > .ui-back { margin-inline-start: 0 !important; }', 'the arrow starts');
    await mutate('account', '.gc-rule[data-rule="nav"] .gc-cell { flex: 1 1 0 !important; }', 'the good window takes');
    await mutate('account', 'body { min-width: 3000px; }', 'sideways');
    await mutate('going-back', '.gb-head > .ui-app__body { margin-top: -400px !important; }', 'not under the title');
    await mutate('account', '.gas-modal__panel { border: 1px solid !important; }', 'the window edge');
    await mutate('spacing', '.gl-stage { --table-bg: var(--bg) !important; }', 'the table ground');
    assert.deepEqual(caught.filter(([, seen]) => !seen).map(([says]) => says), [], 'a mutation passed: this walk cannot see it');
  } finally {
    await browser.close();
    server.proc.kill();
  }
});
