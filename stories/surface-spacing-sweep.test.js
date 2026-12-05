/* Browser-only: discover every built Storybook story and measure the two Spacing rules.
 * Run after `npm run build-storybook`:
 * UI_PLAYWRIGHT=… UI_CHROME=… STORY_SURFACES=1 node --test stories/surface-spacing-sweep.test.js
 *
 * The rules (guidelines/spacing.md#start-text-on-the-surfaces-text-edge, guidelines/spacing.md#use-two-gaps):
 * - A quiet button's label starts on the text edge of the nearest drawn surface.
 * - A control row sits one inner gap (--space-2, 8px) from the content it follows.
 *
 * The page finds surfaces and subjects from rendered geometry. It names no story or component,
 * so a new story is measured when Storybook adds it to index.json.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { env } from 'node:process';
import { playwright } from './lib/tap-zone.js';
import { serve, indexed, openStory } from './lib/dropdown-contain.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const RUN = env.STORY_SURFACES === '1';
const VIEWS = [[1280, 800], [390, 844]];

const PROBE = () => {
  const SLACK = 1;
  const INNER_GAP = 8;
  // A drawn surface: the page ground, a card, or a box such as an editor, a drawer or modal
  // body, or a floating panel. The list names the kit's own containers; a drawn ancestor with a
  // background or a border that is not a control also counts, and the story root is the page.
  const SURFACE_CLASSES = ['.ui-card', '.ui-drawer__panel', '.ui-drawer__body', '.rx-modal__body',
    '.ui-modal__body', '.ui-dropdown__panel', '.ui-cmdk__panel', '.gl-page', '.gl-stage'];
  const CONTROL_CLASSES = ['ui-btn', 'ui-input', 'ui-select', 'ui-textarea', 'ui-check', 'ui-switch',
    'ui-dropdown__trigger', 'ui-seg', 'ui-tabs', 'ui-pager', 'ui-filter-bar__chip', 'ui-chip'];
  const GROUP_CLASSES = ['.ui-card', '.ui-app__body', '.ui-card-stack', '.ui-stack'];
  const clear = (colour) => colour === 'transparent' || /,\s*0\)$/.test(colour);
  const shown = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden'; };
  const drawn = (el) => {
    const s = getComputedStyle(el);
    return !clear(s.backgroundColor) || [...['Top', 'Right', 'Bottom', 'Left']]
      .some((side) => parseFloat(s[`border${side}Width`]) > 0 && !clear(s[`border${side}Color`]));
  };
  const textEdge = (surface) => {
    const r = surface.getBoundingClientRect();
    const s = getComputedStyle(surface);
    return r.left + parseFloat(s.borderLeftWidth) + parseFloat(s.paddingLeft);
  };
  const contentLeft = (el) => {
    const r = el.getBoundingClientRect();
    const s = getComputedStyle(el);
    return r.left + parseFloat(s.borderLeftWidth) + parseFloat(s.paddingLeft);
  };
  const place = (el) => {
    const classes = [...el.classList].filter((value) => /^(ui|rx|gl)-/.test(value));
    return classes[0] || el.tagName.toLowerCase();
  };
  const isControl = (el) => {
    const tag = el.tagName;
    if (tag === 'BUTTON' || tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA' || tag === 'A' || tag === 'FIELDSET') return true;
    return CONTROL_CLASSES.some((value) => el.classList.contains(value));
  };
  // The nearest drawn surface: the closest ancestor that is a named surface class, a drawn
  // non-control ancestor, or the story root (the page ground).
  const nearestSurface = (el) => {
    for (let p = el.parentElement; p; p = p.parentElement) {
      if (p.id === 'storybook-root') return p;
      if (!shown(p)) continue;
      if (SURFACE_CLASSES.some((value) => p.matches(value))) return p;
      if (drawn(p) && !isControl(p)) return p;
    }
    return document.body;
  };

  const counts = { buttons: 0, rows: 0 };
  const exclusions = {};
  const exclude = (why) => { exclusions[why] = (exclusions[why] || 0) + 1; };

  const labels = [];
  for (const control of document.querySelectorAll('.ui-btn--ghost, .ui-btn--link')) {
    if (!shown(control)) continue;
    counts.buttons += 1;
    const label = control.querySelector('.ui-btn__label');
    if (!label) { exclude('icon-only: no text label'); continue; }
    // A guideline's Don't picture is an intentional counterexample. It stays rendered and
    // discoverable, but it cannot be a passing subject for the rule it shows breaking.
    if (control.closest('[data-specimen="dont"]')) { exclude("don't specimen"); continue; }
    // A table cell keeps its own padding; the text-edge rule does not reach into it.
    if (control.closest('td, th')) { exclude('table cell'); continue; }
    const surface = nearestSurface(control);
    if (!surface) { exclude('no surface'); continue; }
    const rowEl = control.parentElement;
    const kids = [...rowEl.children].filter(shown);
    // Only the first control of a row starts the surface's text edge; a control that follows
    // another in the same row keeps its place and the rule does not measure it.
    if (kids[0] !== control) { exclude('not first in row'); continue; }
    const edge = textEdge(surface);
    // The row must sit on the surface's text edge, not be indented, centred or pushed right.
    if (Math.abs(contentLeft(rowEl) - edge) > SLACK) { exclude('row not flush to surface'); continue; }
    // A quiet control hangs its box outside the text edge, so its box may start before the
    // row's left. It is excluded only when it starts after it: centred or pushed right.
    if (control.getBoundingClientRect().left - contentLeft(rowEl) > SLACK) { exclude('row not left-aligned'); continue; }
    // A wrapped toolbar's quiet trigger keeps its padding: the stated exception. A trigger
    // that opens the first line still hangs; one that lands on a later line does not.
    const wrapped = () => {
      for (let group = rowEl; group && group !== surface; group = group.parentElement) {
        const wrap = getComputedStyle(group).flexWrap;
        if (wrap !== 'wrap' && wrap !== 'wrap-reverse') continue;
        const tops = [...group.children].filter(shown).map((child) => Math.round(child.getBoundingClientRect().top));
        if (tops.length < 2) continue;
        return Math.round(control.getBoundingClientRect().top) > Math.min(...tops) + SLACK;
      }
      return false;
    };
    if (wrapped()) { exclude('wrapped row'); continue; }
    const actual = label.getBoundingClientRect().left;
    const expected = edge;
    labels.push({ kind: 'label', place: `${place(control)} in ${place(surface)}`, actual, expected, pass: Math.abs(actual - expected) <= SLACK });
  }

  const rows = [];
  for (const rowEl of document.querySelectorAll('.ui-toolbar')) {
    if (!shown(rowEl)) continue;
    counts.rows += 1;
    // The row and its content must share a group: the surface itself or a page stack.
    const group = rowEl.parentElement;
    if (!group || !GROUP_CLASSES.some((value) => group.matches(value))) { exclude('row not in a group'); continue; }
    if (!nearestSurface(rowEl)) { exclude('row: no surface'); continue; }
    const before = rowEl.previousElementSibling;
    const after = rowEl.nextElementSibling;
    let measured = false;
    for (const [direction, content] of [['under', before], ['over', after]]) {
      if (!content || !shown(content)) continue;
      const rr = rowEl.getBoundingClientRect();
      const cr = content.getBoundingClientRect();
      const actual = direction === 'under' ? rr.top - cr.bottom : cr.top - rr.bottom;
      // A sibling beyond this range is another block, not the content this row narrows.
      if (actual < -SLACK || actual > 40) { exclude(`row: ${direction} out of group`); continue; }
      // The inner gap is a floor: a title's own margin may push the row further, which passes.
      rows.push({ kind: 'gap', place: `${place(rowEl)} ${direction} ${place(content)}`, actual, expected: INNER_GAP, pass: actual >= INNER_GAP - SLACK });
      measured = true;
    }
    if (!measured) exclude('row: no content sibling');
  }

  return { labels, rows, counts, exclusions };
};

const row = (id, view, result) => ({ id, view: `${view[0]}x${view[1]}`, ...result });

test('every built story holds a quiet label to its surface edge and a control row one inner gap from its content', { skip: !RUN && 'set STORY_SURFACES=1' }, async (t) => {
  const build = path.join(root, 'storybook-static');
  assert.ok(existsSync(path.join(build, 'index.json')), 'storybook-static is not built: run npm run build-storybook');
  const pw = await playwright();
  assert.ok(pw, 'STORY_SURFACES=1 needs UI_PLAYWRIGHT');
  const indexedStories = indexed(build).sort((a, b) => a.id.localeCompare(b.id));
  assert.ok(indexedStories.length >= 500, `only ${indexedStories.length} built stories: the discovery collapsed`);
  const only = new Set((env.STORY_SURFACE_IDS || '').split(',').filter(Boolean));
  const stories = only.size ? indexedStories.filter((story) => only.has(story.id)) : indexedStories;
  assert.ok(stories.length, 'the selected stories are absent from Storybook');
  const browser = await pw.chromium.launch({ executablePath: env.UI_CHROME });
  const server = await serve(build, path.join(build, 'iframe.html'));
  const measured = [];
  const errors = [];
  const counts = { buttons: 0, rows: 0 };
  const exclusions = {};
  try {
    for (const view of VIEWS) {
      let next = 0;
      await Promise.all(Array.from({ length: 4 }, async () => {
        const context = await browser.newContext({ viewport: { width: view[0], height: view[1] } });
        const page = await context.newPage();
        try {
          while (next < stories.length) {
            const story = stories[next++];
            // This is a coverage walk. A story that cannot settle inside five seconds is a
            // named failure, rather than a minute of retries that hides the later stories.
            const settled = await openStory(page, story, { port: server.port, theme: 'light', tries: 1, ms: 5000 });
            if (settled.phase !== 'finished' || settled.id !== story.id) {
              const hasRenderedDom = await page.evaluate(() => {
                const root = document.getElementById('storybook-root');
                return !!(root && root.childElementCount);
              });
              if (!hasRenderedDom) {
                errors.push(`${story.id} at ${view.join('x')}: ${settled.phase}`);
                continue;
              }
            }
            await page.evaluate(() => document.fonts.ready.then(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))));
            const found = await page.evaluate(PROBE);
            counts.buttons += found.counts.buttons;
            counts.rows += found.counts.rows;
            for (const [why, n] of Object.entries(found.exclusions)) exclusions[why] = (exclusions[why] || 0) + n;
            measured.push(...found.labels.map((result) => row(story.id, view, result)), ...found.rows.map((result) => row(story.id, view, result)));
          }
        } finally {
          await context.close();
        }
      }));
    }

    const spacing = stories.find((story) => story.id === 'guidelines-spacing--spacing');
    assert.ok(spacing, 'the built Spacing story is missing');
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await context.newPage();
    const settled = await openStory(page, spacing, { port: server.port, theme: 'light' });
    assert.equal(settled.phase, 'finished', 'the mutation story did not render');
    await page.addStyleTag({ content: '.ui-card > * + .ui-toolbar { margin-top: 0 !important; }' });
    const broken = await page.evaluate(PROBE);
    await context.close();
    assert.ok(broken.rows.some((result) => !result.pass), 'the sweep accepted a toolbar that touched its content');
  } finally {
    await browser.close();
    server.proc.kill();
  }
  const failed = measured.filter((result) => !result.pass);
  const passed = measured.length - failed.length;
  t.diagnostic(`stories ${stories.length} at ${VIEWS.map((view) => view.join('x')).join(' and ')}; found ${counts.buttons} buttons and ${counts.rows} rows; excluded ${Object.entries(exclusions).map(([why, n]) => `${why}:${n}`).join(' ')}; measured ${measured.length} (${measured.filter((r) => r.kind === 'label').length} labels, ${measured.filter((r) => r.kind === 'gap').length} gaps); passed ${passed}; failed ${failed.length}`);
  t.diagnostic(measured.map((result) => `${result.id}\t${result.view}\t${result.place}\t${result.actual.toFixed(1)}\t${result.expected}\t${result.pass ? 'pass' : 'fail'}`).join('\n'));
  assert.deepEqual(errors, [], 'a built story did not render');
  assert.ok(measured.length > 0, 'the DOM discovery found no labels or control rows');
  assert.deepEqual(failed, [], 'a text edge or inner gap failed');
});
