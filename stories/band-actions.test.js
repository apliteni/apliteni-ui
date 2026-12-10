/* Rule: the band's actions never stand on search, and with no sidebar they never cut its
 * words. The actions are one size, and each glyph is in the centre of its square. A count
 * stands above its bell's top edge, inside the band and clear of the next control. It is
 * the danger solid with no ring (#970 round 4), its digits measure 4.5:1 on it and it
 * measures 3:1 on the band, in dark and light. The phone band's title keeps its words on one line from 561px to
 * 720px, and the band causes no sideways scroll on a phone.
 * Before the fix the bell drew over search from 721px to 783px, because the actions'
 * column shrank below them (#847). Before fix round 2, a Button action drew 36px beside a
 * 40px bell, a 99+ count stood on the glyph's corner and reached the next glyph, and with
 * no sidebar search cut its words at 561px. Before fix round 3, the trigger's 8px gap moved
 * a counted bell 4px off centre, and the count was a neutral tint with no ring.
 *
 * Off unless BAND_ACTIONS=1: Playwright is not a dependency of this package, CI does
 * not run it, and the result is reported by hand in the pull request.
 *
 *   npm run build-storybook
 *   UI_PLAYWRIGHT=… BAND_ACTIONS=1 node --test stories/band-actions.test.js
 *
 * It discovers every Components/AppShell story whose name starts with Band Actions. It counts
 * the ones with two actions, with a bell that shows no count and with a 99+ count. The tap
 * zone of each action is measured by stories/tap-zone.test.js, which sweeps these stories at 390.
 *
 * Its limits: one engine, the dark theme, and widths from 721px to 800px in 1px steps,
 * plus 1280, 561, 640, 720, 390 and 320. An overlap is two drawn boxes that cross by
 * more than half a pixel. A count stands above the bell when its top is 2px or more over
 * the bell's top edge: the band leaves 6px over the bell, and the corner rule of fix round
 * 1 left the count's top under 1px over it. Two actions are one size when their boxes
 * differ by half a pixel or less. The next control is the next action, or else the band's next child. The title
 * check reads one title, "Overview" or "Payouts". A glyph is off centre when its box's centre is
 * more than half a pixel from its square's centre. The paint is read from computed styles at
 * 1280 and 390 in each theme, under the default accent only, and it does not prove which
 * layer is drawn on top: the focus ring under the count is seen in the PR's pictures. Search's words are read only in a band
 * with no sidebar: with one, search shrinks first by design, and below 560px it is a glyph.
 * why: docs/components/page-structure.md#page-shell
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { AA_LARGE, AA_TEXT, parseColour, ratio } from './lib/contrast.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WIDE = [...Array.from({ length: 80 }, (_, i) => 721 + i), 1280];
const TITLED = [561, 640, 720];
const PHONE = [390, 320];

// What one story draws at the current width: the search and action boxes, the title's
// fit and the page's sideways overflow.
const MEASURE = () => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(() => {
  const box = (el) => { const r = el.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom }; };
  const ends = document.querySelector('.ui-react-app__band-actions');
  const controls = ends ? [...ends.querySelectorAll(':scope > .ui-btn, :scope > .ui-dropdown > .ui-dropdown__trigger')] : [];
  const bar = document.querySelector('.ui-app__bar');
  const solid = getComputedStyle(bar).getPropertyValue('--signal-solid-danger').trim();
  const counts = controls.flatMap((el, i) => {
    const badge = el.querySelector('.ui-badge');
    const next = controls[i + 1] ?? ends.nextElementSibling;
    if (!badge) return [];
    const style = getComputedStyle(badge);
    // The token resolved to a colour by a probe, so it compares with computed paint.
    const probe = document.createElement('i');
    probe.style.color = solid;
    bar.append(probe);
    const danger = getComputedStyle(probe).color;
    probe.remove();
    return [{ text: badge.textContent, badge: box(badge), bell: box(el), next: next && box(next),
      fill: style.backgroundColor, ink: style.color, ringWidth: parseFloat(style.borderTopWidth), danger }];
  });
  const offCentre = controls.map((el) => {
    const glyph = el.querySelector('svg');
    if (!glyph) return 0;
    const [g, c] = [glyph.getBoundingClientRect(), el.getBoundingClientRect()];
    return Math.max(Math.abs(g.left + g.width / 2 - (c.left + c.width / 2)), Math.abs(g.top + g.height / 2 - (c.top + c.height / 2)));
  });
  const search = document.querySelector('.ui-app__bar > .ui-app__search');
  const title = document.querySelector('.ui-react-app__title');
  const words = search && search.querySelector('.ui-app__search-txt');
  const shown = title && title.checkVisibility();
  ok({
    search: search && box(search),
    actions: controls.map(box),
    counts,
    offCentre,
    band: box(bar),
    ground: getComputedStyle(bar).backgroundColor,
    title: shown ? { text: title.textContent, cut: title.scrollWidth > title.clientWidth } : null,
    words: words && words.checkVisibility() && !document.querySelector('.ui-app__bar > .ui-app__menu')
      ? { text: words.textContent, cut: words.scrollWidth > words.clientWidth } : null,
    overflow: document.scrollingElement.scrollWidth - window.innerWidth,
  });
})));

const crosses = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0.5
  && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0.5;

/** The count's paint against its band, in the theme that is open. */
function paint(id, width, m) {
  const found = [];
  for (const c of m.counts) {
    const at = `${id} at ${width}px: the count ${c.text}`;
    if (c.fill !== c.danger) found.push(`${at} is ${c.fill}, not the danger solid ${c.danger}`);
    if (c.ringWidth > 0) found.push(`${at} has a ${c.ringWidth}px ring`);
    const digits = ratio(parseColour(c.ink), parseColour(c.fill));
    if (digits < AA_TEXT) found.push(`${at}: its digits measure ${digits.toFixed(2)}:1 on it`);
    const edge = ratio(parseColour(c.fill), parseColour(m.ground));
    if (edge < AA_LARGE) found.push(`${at} measures ${edge.toFixed(2)}:1 on the band`);
  }
  return found;
}

/** Every finding for one story at the given widths. */
async function walk(page, id, widths) {
  const found = [];
  for (const width of widths) {
    await page.setViewportSize({ width, height: 800 });
    const m = await page.evaluate(MEASURE);
    if (m.search && m.actions.some((a) => crosses(a, m.search))) found.push(`${id} at ${width}px: an action stands on search`);
    const size = (a) => [a.right - a.left, a.bottom - a.top];
    if (m.actions.some((a) => size(a).some((v, k) => Math.abs(v - size(m.actions[0])[k]) > 0.5))) found.push(`${id} at ${width}px: the actions are not one size`);
    if (m.offCentre.some((d) => d > 0.5)) found.push(`${id} at ${width}px: a glyph is ${Math.max(...m.offCentre)}px off the centre of its square`);
    if (width === 1280 || width === 390) found.push(...paint(id, width, m));
    for (const c of m.counts) {
      if (c.badge.top < m.band.top) found.push(`${id} at ${width}px: the count ${c.text} leaves the band's top edge`);
      if (c.bell.top - c.badge.top < 2) found.push(`${id} at ${width}px: the count ${c.text} does not stand 2px above the bell's top edge`);
      if (c.next && crosses(c.badge, c.next)) found.push(`${id} at ${width}px: the count ${c.text} reaches the next control`);
    }
    if (m.title?.cut) found.push(`${id} at ${width}px: the title "${m.title.text}" is cut`);
    if (width > 560 && m.words?.cut) found.push(`${id} at ${width}px: search cuts "${m.words.text}"`);
    if (m.overflow > 0) found.push(`${id} at ${width}px: the page scrolls ${m.overflow}px sideways`);
  }
  return found;
}

test('the band actions stand clear of search, keep the title and cause no sideways scroll', {
  skip: process.env.BAND_ACTIONS !== '1' && 'set BAND_ACTIONS=1',
}, async () => {
  const { serve, openStory, playwright, indexed, STORY_DONE } = await import('./lib/dropdown-contain.js');
  const pw = await playwright();
  assert.ok(pw, 'BAND_ACTIONS=1 was set and no Playwright could be resolved. Point UI_PLAYWRIGHT at one.');
  const build = path.join(root, 'storybook-static');
  assert.ok(existsSync(path.join(build, 'index.json')), `no Storybook build at ${build} — run: npm run build-storybook`);
  const stories = indexed(build).filter((s) => s.id.startsWith('react-appshell--band-actions'));
  assert.ok(stories.length >= 13, `${stories.length} Band Actions stories found. A sweep that lost them measures nothing.`);

  const browser = await pw.chromium.launch({ executablePath: process.env.UI_CHROME });
  const server = await serve(build, path.join(build, 'iframe.html'));
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    const findings = [];
    const drawn = { pair: 0, quiet: 0, many: 0, measured: 0, light: 0 };
    for (const story of stories) {
      const done = await openStory(page, story, { port: server.port, theme: 'dark' });
      assert.equal(done.phase, STORY_DONE, `${story.id} did not render: ${done.phase}`);
      await page.setViewportSize({ width: 390, height: 800 });
      const at = await page.evaluate(MEASURE);
      assert.ok(at.actions.length > 0, `${story.id} draws no band actions`);
      if (at.actions.length === 2) drawn.pair += 1;
      if (at.counts.length === 0) drawn.quiet += 1;
      if (at.counts.some((c) => c.text === '99+')) drawn.many += 1;
      findings.push(...await walk(page, story.id, [...WIDE, ...TITLED, ...PHONE]));
      drawn.measured += 1;
      // Light: the paint and the edges at the two widths, not the whole walk.
      await openStory(page, story, { port: server.port, theme: 'light' });
      findings.push(...(await walk(page, `${story.id} (light)`, [1280, 390])));
      drawn.light += 1;
    }
    assert.equal(drawn.measured, stories.length, 'a story was not measured');
    assert.equal(drawn.light, stories.length, 'a story was not measured in light');
    assert.ok(drawn.pair >= 2, `${drawn.pair} stories draw two actions. The pair needs a wide and a phone case.`);
    assert.ok(drawn.quiet >= 1, `${drawn.quiet} stories draw a bell with no count.`);
    assert.ok(drawn.many >= 2, `${drawn.many} stories draw a 99+ count. It needs a wide and a phone case.`);
    assert.deepEqual(findings, []);

    // The mutation: the actions' column as it was before the fix lets the bell stand on
    // search, and this walk must say so.
    const pair = stories.find((s) => s.id === 'react-appshell--band-actions-pair');
    assert.ok(pair, 'the mutation needs react-appshell--band-actions-pair');
    await openStory(page, pair, { port: server.port, theme: 'dark' });
    await page.addStyleTag({ content: '.ui-app__bar { grid-template-columns: minmax(0, 1fr) minmax(0, var(--panel-sm)) minmax(0, 1fr) !important; }' });
    const mutated = await walk(page, pair.id, WIDE);
    assert.ok(mutated.some((f) => f.includes('stands on search')), 'the old column passed: this walk cannot see an overlap');

    // The mutations of fix round 2: the count back on the glyph's corner, and a Button
    // back at its own 36px. The walk must see each one.
    const many = stories.find((s) => s.id === 'react-appshell--band-actions-many');
    assert.ok(many, 'the mutations need react-appshell--band-actions-many');
    await openStory(page, many, { port: server.port, theme: 'dark' });
    await page.addStyleTag({ content: '.ui-react-app__band-actions .ui-badge { inset: auto auto 50% 50% !important; }'
      + ' .ui-react-app__band-actions > .ui-btn { min-width: 0 !important; min-height: 0 !important; }' });
    const old = await walk(page, many.id, [1280, 721]);
    // The empty gap back in the band with no sidebar: search must cut its words at 561px.
    // The gap alone now leaves the small words exactly whole, so the words go back to the
    // band's base size to prove this walk sees the cut.
    const alone = stories.find((s) => s.id === 'react-appshell--band-actions-alone');
    assert.ok(alone, 'the mutations need react-appshell--band-actions-alone');
    await openStory(page, alone, { port: server.port, theme: 'dark' });
    await page.addStyleTag({ content: '.ui-app__bar > .ui-app__bar-gap { display: block !important; } .ui-app__bar > .ui-app__search { margin-inline-end: 0 !important; font-size: var(--text-base) !important; }' });
    old.push(...await walk(page, alone.id, [561]));
    for (const says of ["above the bell's top edge", 'reaches the next control', 'not one size', 'search cuts']) {
      assert.ok(old.some((f) => f.includes(says)), `the old rule passed: this walk cannot see "${says}"`);
    }

    // The mutations of fix round 3: the trigger's gap back, the count's neutral tint, the ring
    // that #970 round 4 took off, and the count a pixel over the band's top edge. The walk
    // must see each one.
    await openStory(page, many, { port: server.port, theme: 'dark' });
    await page.addStyleTag({ content: '.ui-react-app__band-actions .ui-dropdown__trigger { gap: 8px !important; }'
      + ' .ui-react-app__band-actions .ui-badge { background: var(--chip-neutral-fill) !important; border: 2px solid var(--bg) !important;'
      + ' inset-block-start: -8px !important; }' });
    const round2 = await walk(page, many.id, [1280, 390]);
    for (const says of ['off the centre', 'not the danger solid', 'px ring', "leaves the band's top edge"]) {
      assert.ok(round2.some((f) => f.includes(says)), `the round 2 count passed: this walk cannot see "${says}"`);
    }
    // Digits in the count's own colour, and a count in the band's colour: both contrasts fail.
    await openStory(page, many, { port: server.port, theme: 'dark' });
    await page.addStyleTag({ content: '.ui-react-app__band-actions .ui-badge { color: var(--signal-solid-danger) !important; }' });
    const faint = await walk(page, many.id, [1280]);
    await page.addStyleTag({ content: '.ui-react-app__band-actions .ui-badge { background: var(--bg) !important; }' });
    faint.push(...await walk(page, many.id, [1280]));
    for (const says of ['its digits measure', 'on the band']) {
      assert.ok(faint.some((f) => f.includes(says)), `a faint count passed: this walk cannot see "${says}"`);
    }
  } finally {
    server.proc.kill();
    await browser.close();
  }
});

/* Rule: the bell of the Notifications showcase and of its guideline draws the band action's
 * count (#970): the danger solid with no ring on the trigger's top end corner, 3:1 or more on the
 * ground under the trigger, inside that ground and 2px or more over the trigger's top edge. A
 * 99+ count keeps the corner and stays clear of the controls beside the bell. Before the fix the
 * count was a neutral tint at the glyph's centre.
 *
 * Its limits: the places below, at one width each, in dark and light. The ground is the
 * nearest box with a painted background. The 99+ count is the showcase's own count with its
 * text set to 99+, because no story holds more than 99 notifications.
 */
const { env } = process;
const BELLS = [['apps-notifications--side-nav-page', 1280], ['apps-notifications--top-bar-page', 1280],
  ['apps-notifications--phone-page', 390], ['apps-notifications--phone-side-nav', 390, 'Menu'],
  ['guidelines-notifications--notifications', 1280]];

// The bell's count, its trigger, its ground and the controls beside it, with the count's text
// set to `text` when one is given.
const BELL = (text) => {
  const box = (el) => { const r = el.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom }; };
  const bell = [...document.querySelectorAll('[data-dropdown-trigger]')]
    .find((el) => el.getAttribute('aria-label')?.startsWith('Notifications') && el.getClientRects().length);
  const badge = bell?.querySelector('.ui-badge');
  if (!badge) return null;
  if (text) badge.textContent = text;
  let ground = bell.parentElement;
  while (getComputedStyle(ground).backgroundColor.match(/^rgba\(.*, 0\)$|^transparent$/)) ground = ground.parentElement;
  // The controls beside the bell are the drawn siblings of its nearest wrapper that has any.
  const seen = (el) => el?.getClientRects().length > 0;
  let side = bell.closest('.ui-dropdown');
  while (side.parentElement !== ground && !seen(side.previousElementSibling) && !seen(side.nextElementSibling)) side = side.parentElement;
  const near = [side.previousElementSibling, side.nextElementSibling].filter(seen).map(box);
  const probe = document.createElement('i');
  probe.style.color = 'var(--signal-solid-danger)';
  bell.append(probe);
  const danger = getComputedStyle(probe).color;
  probe.remove();
  const style = getComputedStyle(badge);
  return { text: badge.textContent, badge: box(badge), bell: box(bell), end: box(bell).right - parseFloat(getComputedStyle(bell).borderRightWidth),
    ground: box(ground), groundFill: getComputedStyle(ground).backgroundColor, near, danger,
    fill: style.backgroundColor, ink: style.color, ringWidth: parseFloat(style.borderTopWidth) };
};

/** Every finding for one bell, at 1, 3 and 99+ unread. */
async function bellWalk(page, at) {
  const found = [];
  for (const text of [null, '99+']) {
    const c = await page.evaluate(BELL, text);
    if (!c) { found.push(`${at}: the bell shows no count`); break; }
    const say = `${at}: the count ${c.text}`;
    if (c.fill !== c.danger) found.push(`${say} is ${c.fill}, not the danger solid ${c.danger}`);
    if (c.ringWidth > 0) found.push(`${say} has a ${c.ringWidth}px ring`);
    const digits = ratio(parseColour(c.ink), parseColour(c.fill));
    if (digits < AA_TEXT) found.push(`${say}: its digits measure ${digits.toFixed(2)}:1 on it`);
    const edge = ratio(parseColour(c.fill), parseColour(c.groundFill));
    if (edge < AA_LARGE) found.push(`${say} measures ${edge.toFixed(2)}:1 on its ground`);
    if (Math.abs(c.badge.right - c.end) > 0.5 || c.bell.top - c.badge.top < 2) found.push(`${say} is not on the trigger's top end corner`);
    if (c.badge.top < c.ground.top) found.push(`${say} leaves its ground's top edge`);
    if (c.near.some((n) => crosses(c.badge, n))) found.push(`${say} reaches a control beside the bell`);
  }
  return found;
}

test('the Notifications bell draws the band action count on its own ground', {
  skip: env.BAND_ACTIONS !== '1' && 'set BAND_ACTIONS=1',
}, async () => {
  const { serve, openStory, playwright, indexed, STORY_DONE } = await import('./lib/dropdown-contain.js');
  const pw = await playwright();
  assert.ok(pw, 'BAND_ACTIONS=1 was set and no Playwright could be resolved. Point UI_PLAYWRIGHT at one.');
  const build = path.join(root, 'storybook-static');
  assert.ok(existsSync(path.join(build, 'index.json')), `no Storybook build at ${build} — run: npm run build-storybook`);
  const stories = indexed(build);
  const browser = await pw.chromium.launch({ executablePath: env.UI_CHROME });
  const server = await serve(build, path.join(build, 'iframe.html'));
  const open = async (page, id, width, menu, theme) => {
    const story = stories.find((s) => s.id === id);
    assert.ok(story, `${id} is not in the build`);
    await page.setViewportSize({ width, height: 800 });
    const done = await openStory(page, story, { port: server.port, theme });
    assert.equal(done.phase, STORY_DONE, `${id} did not render: ${done.phase}`);
    if (menu) await page.getByRole('button', { name: menu }).click();
    await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running'));
  };
  try {
    const page = await browser.newPage();
    const findings = [];
    for (const theme of ['dark', 'light']) for (const [id, width, menu] of BELLS) {
      await open(page, id, width, menu, theme);
      findings.push(...await bellWalk(page, `${id} at ${width}px (${theme})`));
    }
    assert.deepEqual(findings, []);

    // The mutations: the count as it was before the fix, and the ring of round 3. The walk
    // must see each one.
    await open(page, BELLS[0][0], 1280, null, 'dark');
    await page.addStyleTag({ content: '.ui-dropdown__count > .ui-badge { border: 2px solid var(--surface) !important; }' });
    const old = await bellWalk(page, 'mutated');
    await page.addStyleTag({ content: '.ui-dropdown__count > .ui-badge { position: static !important; background: var(--chip-neutral-fill) !important; border-width: 0 !important; }' });
    old.push(...await bellWalk(page, 'mutated'));
    for (const says of ['px ring', 'not the danger solid', "not on the trigger's top end corner"]) {
      assert.ok(old.some((f) => f.includes(says)), `the old count passed: this walk cannot see "${says}"`);
    }
  } finally {
    server.proc.kill();
    await browser.close();
  }
});
