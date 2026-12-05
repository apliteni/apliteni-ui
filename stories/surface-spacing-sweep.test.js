/* Browser-only: discover every built Storybook story and measure the two Spacing rules.
 * Run after `npm run build-storybook`:
 * UI_PLAYWRIGHT=… UI_CHROME=… STORY_SURFACES=1 node --test stories/surface-spacing-sweep.test.js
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

// The page finds surfaces and subjects from rendered geometry. It names no story or component,
// so a new story is measured when Storybook adds it to index.json.
const PROBE = () => {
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
  const name = (el) => (el.getAttribute('aria-label') || el.textContent || String(el.className)).trim().replace(/\s+/g, ' ').slice(0, 48);
  const place = (el) => {
    const classes = [...el.classList].filter((value) => value.startsWith('ui-'));
    return classes[0] || el.tagName.toLowerCase();
  };
  const nearestSurface = (el) => {
    for (let parent = el.parentElement; parent && parent !== document.body; parent = parent.parentElement) {
      if (shown(parent) && drawn(parent) && parent.matches('.ui-card, .ui-drawer__body, .ui-modal__body, .ui-fieldset')) return parent;
    }
    return null;
  };
  const labels = [];
  for (const label of document.querySelectorAll('.ui-btn--ghost .ui-btn__label, .ui-btn--link .ui-btn__label')) {
    const control = label.closest('.ui-btn');
    if (!control || !shown(control)) continue;
    // A guideline's Don't picture is an intentional counterexample. It remains rendered and
    // discoverable, but it cannot be a passing subject for the rule it demonstrates breaking.
    if (control.closest('[data-specimen="don\'t"]')) continue;
    const controlStyle = getComputedStyle(control);
    if (!clear(controlStyle.backgroundColor) || !clear(controlStyle.borderLeftColor)) continue;
    const toolbar = control.closest('.ui-toolbar');
    if (toolbar?.classList.contains('gl-sp__out')) continue;
    // A quiet trigger that wrapped is the stated exception to the text-edge rule.
    if (toolbar && getComputedStyle(toolbar).flexWrap !== 'nowrap') {
      const controls = [...toolbar.children].filter(shown);
      if (new Set(controls.map((child) => Math.round(child.getBoundingClientRect().top))).size > 1) continue;
    }
    const surface = nearestSurface(control);
    if (!surface) continue;
    if (!toolbar || toolbar.parentElement !== surface) continue;
    if ([...toolbar.children].filter(shown)[0] !== control) continue;
    const actual = label.getBoundingClientRect().left;
    const expected = textEdge(surface);
    labels.push({ kind: 'label', place: `${place(control)} in ${place(surface)}`, actual, expected, pass: Math.abs(actual - expected) <= 1 });
  }
  const rows = [];
  for (const row of document.querySelectorAll('.ui-toolbar')) {
    if (!shown(row)) continue;
    const surface = nearestSurface(row);
    if (!surface || row.parentElement !== surface) continue;
    const before = row.previousElementSibling;
    const after = row.nextElementSibling;
    // A direct sibling is the group content that the row follows or leads. A row that is
    // separated by another wrapper has no measurable relation at this DOM level.
    for (const [direction, content] of [['under', before], ['over', after]]) {
      if (!content || !shown(content) || !/^P$/i.test(content.tagName)) continue;
      const rr = row.getBoundingClientRect(), cr = content.getBoundingClientRect();
      const actual = direction === 'under' ? rr.top - cr.bottom : cr.top - rr.bottom;
      if (actual < -1 || actual > 40) continue;
      rows.push({ kind: 'gap', place: `${place(row)} ${direction} ${place(content)}`, actual, expected: 8, pass: Math.abs(actual - 8) <= 1 });
    }
  }
  return { labels, rows };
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
  t.diagnostic(`${stories.length} stories at ${VIEWS.map((view) => view.join('x')).join(' and ')}; ${measured.length} places measured; ${failed.length} failed`);
  t.diagnostic(measured.map((result) => `${result.id}\t${result.view}\t${result.place}\t${result.actual.toFixed(1)}\t${result.expected}\t${result.pass ? 'pass' : 'fail'}`).join('\n'));
  assert.deepEqual(errors, [], 'a built story did not render');
  assert.ok(measured.length > 0, 'the DOM discovery found no labels or control rows');
  assert.deepEqual(failed, [], 'a text edge or inner gap failed');
});
