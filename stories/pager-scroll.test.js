import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { env } from 'node:process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SOURCE = path.join(root, 'react/src');
const SIZES = [[390, 844], [844, 390], [820, 1180], [1280, 800], [1920, 1080], [360, 800], [466, 678], [984, 1016], [1536, 864], [2560, 1440]];
const DEVICES = ['Galaxy Z Fold 7', 'Galaxy Z Fold 7 Cover', 'Galaxy Z Flip 7', 'Galaxy Z Flip 7 Cover'];
const DUO = [[466, 678], [890, 626]];
const NEXT = '.ui-pager__step[aria-label="Next page"]';
const STRIP_PREVENT_SCROLL = `{ const focus = HTMLElement.prototype.focus;
  HTMLElement.prototype.focus = function () { return focus.call(this); }; }`;
const LIMITS = [
  'One engine, Chromium, in the light theme and the default accent, with reduced motion: the page jumps, so a smooth scroll is not read.',
  'It reads the stories that set both a held loading and scrollOnPageChange on a pager, and presses Next once in each window.',
  'The focus must be on Next, or on the nearest live step when Next turns disabled on the last page.',
  'It reads the place after one load. A second press with the table start in view is held by the JSDOM test of the focus option.',
  'Off unless PAGER_SCROLL=1, because Playwright is no dependency here. The source half runs in CI.',
];

const storyBlocks = (source) => source.split(/^export const /m).slice(1)
  .map((block) => ({ name: block.match(/^(\w+)/)[1], block }))
  .filter(({ block }) => /^\w+: StoryObj/.test(block));

const loadsAndScrolls = (block) => /\bloading=\{(?!true\b|false\b)/.test(block) && /\bscrollOnPageChange\b(?!=\{false\})/.test(block);

function subjects() {
  return readdirSync(SOURCE).filter((file) => file.endsWith('.stories.tsx')).sort().flatMap((file) =>
    storyBlocks(readFileSync(path.join(SOURCE, file), 'utf8'))
      .filter(({ block }) => loadsAndScrolls(block))
      .map(({ name }) => ({ file, name })));
}

test('the pager scroll gate finds each story whose pager loads and scrolls back to its table', () => {
  assert.deepEqual(subjects(), [
    { file: 'DataTable.stories.tsx', name: 'ServerPaged' },
    { file: 'Pagination.stories.tsx', name: 'LoadingScrollToTable' },
  ]);
});

test('the story search rejects a pager without scrollOnPageChange or with a fixed loading', () => {
  const story = (props) => `export const S: StoryObj = { render: () => <DataTable rows={[]} ${props} /> };\n`;
  const found = (props) => storyBlocks(story(props)).filter(({ block }) => loadsAndScrolls(block)).length;
  assert.equal(found('loading={loading} scrollOnPageChange'), 1);
  assert.equal(found('loading={loading}'), 0);
  assert.equal(found('loading={loading} scrollOnPageChange={false}'), 0);
  assert.equal(found('loading={true} scrollOnPageChange'), 0);
});

const storyIds = (index) => subjects().map(({ file, name }) => {
  const entry = Object.values(index.entries).find((e) => e.type === 'story' && e.importPath.endsWith(`/${file}`) && e.exportName === name);
  assert.ok(entry, `the Storybook build has no story ${name} of ${file}`);
  return entry.id;
});

async function open(browser, port, id, context, init) {
  const ctx = await browser.newContext({ ...context, timezoneId: 'UTC', reducedMotion: 'reduce' });
  if (init) await ctx.addInitScript({ content: init });
  const page = await ctx.newPage();
  await page.clock.install({ time: Date.UTC(2026, 0, 5, 9) });
  await page.goto(`http://127.0.0.1:${port}/iframe.html?id=${id}&viewMode=story&globals=theme:light`);
  await page.waitForFunction((story) => window.__STORYBOOK_PREVIEW__?.currentRender?.phase === 'finished'
    && window.__STORYBOOK_PREVIEW__.currentRender.id === story, id);
  await page.locator(NEXT).waitFor();
  await page.waitForFunction(() => document.fonts.status === 'loaded');
  await page.clock.pauseAt(Date.UTC(2026, 0, 6, 9));
  return { ctx, page };
}

const read = () => {
  const strip = [...document.querySelectorAll('.ui-pager__step')];
  const from = strip.findIndex((step) => step.getAttribute('aria-label') === 'Next page');
  const live = [0, ...strip.keys()].flatMap((d) => [strip[from - d], strip[from + d]]).find((step) => step && !step.disabled);
  const doc = document.scrollingElement;
  return {
    y: scrollY, focus: document.activeElement?.getAttribute('aria-label') ?? null,
    want: live?.getAttribute('aria-label') ?? null, over: doc.scrollWidth - doc.clientWidth,
  };
};

async function pressNext(page, how) {
  await page.locator(NEXT).evaluate((next) => next.scrollIntoView({ block: 'end' }));
  const foot = await page.evaluate(read);
  if (how === 'key') { await page.locator(NEXT).focus(); await page.keyboard.press('Enter'); }
  else if (how === 'tap') await page.locator(NEXT).tap();
  else await page.locator(NEXT).click();
  await page.locator('.ui-pager[aria-busy="true"]').waitFor();
  const held = await page.evaluate(read);
  await page.clock.runFor(2000);
  await page.locator('.ui-pager:not([aria-busy="true"])').waitFor();
  await page.clock.runFor(100);
  return { foot, held, after: await page.evaluate(read) };
}

test('a loading pager keeps the place scrollOnPageChange set and the focus on Next', {
  skip: env.PAGER_SCROLL !== '1' && 'set PAGER_SCROLL=1',
}, async (t) => {
  for (const limit of LIMITS) t.diagnostic(limit);
  const { serve, playwright } = await import('./lib/dropdown-contain.js');
  const pw = await playwright();
  assert.ok(pw, 'PAGER_SCROLL requires UI_PLAYWRIGHT');
  const build = path.join(root, 'storybook-static');
  assert.ok(existsSync(path.join(build, 'index.json')), 'run npm run build-storybook first');
  const ids = storyIds(JSON.parse(readFileSync(path.join(build, 'index.json'), 'utf8')));
  for (const name of DEVICES) assert.ok(pw.devices[name], `this Playwright has no ${name}`);
  const contexts = [
    ...SIZES.map(([width, height]) => [`${width}×${height}`, { viewport: { width, height } }, 'click']),
    ...DEVICES.map((name) => [name, pw.devices[name], 'tap']),
    ...DUO.map(([width, height]) => [`two-screen ${width}×${height}`, { viewport: { width, height }, deviceScaleFactor: 3, hasTouch: true, isMobile: true }, 'tap']),
    ['390×844 keyboard', { viewport: { width: 390, height: 844 } }, 'key'],
    ['1280×800 keyboard', { viewport: { width: 1280, height: 800 } }, 'key'],
  ];
  const browser = await pw.chromium.launch({ executablePath: env.UI_CHROME || undefined });
  const server = await serve(build, path.join(build, 'iframe.html'));
  const found = [];
  let measured = 0;
  try {
    for (const id of ids) for (const [label, context, how] of contexts) {
      const { ctx, page } = await open(browser, server.port, id, context);
      try {
        const { foot, held, after } = await pressNext(page, how);
        const at = `${id} ${label} ${how}`;
        if (!(held.y < foot.y)) found.push(`${at}: the press did not scroll back to the table (${foot.y} to ${held.y})`);
        if (after.y !== held.y) found.push(`${at}: the end of loading moved the page from ${held.y} to ${after.y}`);
        if (after.focus !== after.want) found.push(`${at}: the focus is on ${after.focus}, not on ${after.want}`);
        if (after.over > 0) found.push(`${at}: the page scrolls ${after.over}px sideways`);
        measured += 1;
      } finally { await ctx.close(); }
    }
    assert.equal(measured, ids.length * contexts.length, 'every story was measured in every window');

    const { ctx, page } = await open(browser, server.port, ids[0], { viewport: { width: 390, height: 844 } }, STRIP_PREVENT_SCROLL);
    try {
      const { held, after } = await pressNext(page, 'click');
      assert.notEqual(after.y, held.y, 'a focus return without preventScroll must move the page');
    } finally { await ctx.close(); }
  } finally {
    await browser.close();
    server.proc.kill();
  }
  assert.deepEqual(found, []);
});
