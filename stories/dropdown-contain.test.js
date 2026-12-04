/* Rule: a dropdown panel stays inside the view it is laid out in, shut and open, and
 * a label longer than the screen is wrapped rather than clipped. #572 is what that
 * looked like with nothing measuring the view.
 *
 * The browser half of the rule, for the React Dropdown. The source and JSDOM halves
 * are in src/logic/dropdown-placement.test.js. Off unless DROPDOWN_EDGES=1:
 * Playwright is deliberately not a dependency of this package, CI does not run it,
 * and the result is reported by hand in the pull request.
 *
 *   npm run build-storybook
 *   UI_PLAYWRIGHT=… DROPDOWN_EDGES=1 node --test stories/dropdown-contain.test.js
 *
 * Its limits: one engine, Chrome for Testing through whichever Playwright the host
 * supplies; no right-to-left row, the kit claiming no RTL support; not the block
 * axis, which is #255's; and not a filter row's panels, which
 * stories/filter-bar-fit.test.js measures.
 * why: docs/components.md#dropdown
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const RUN = process.env.DROPDOWN_EDGES === '1';

/* A face that loads between two reads changes a trigger's width, so a read waits until every
   face that the story's triggers draw their lines in has loaded (#1018). It runs in the page,
   and it throws when a face does not load, so a missing font fails and does not pass. */
async function triggerFacesLoaded() {
  const triggers = [...document.querySelectorAll('[data-dropdown-trigger]')];
  if (!triggers.length) throw new Error('the story has no dropdown trigger');
  const faces = new Set(triggers.flatMap((trigger) => [trigger, ...trigger.querySelectorAll('*')]).map((el) => {
    const css = getComputedStyle(el);
    return `${css.fontStyle} ${css.fontWeight} ${css.fontSize} ${css.fontFamily}`;
  }));
  await Promise.all([...faces].map((face) => document.fonts.load(face)));
  await document.fonts.ready;
  const unloaded = [...faces].filter((face) => !document.fonts.check(face));
  if (unloaded.length) throw new Error(`the triggers' faces did not load: ${unloaded.join(', ')}`);
  return [...faces];
}

test('measured in a browser, four widths and both themes', {
  skip: !RUN && 'set DROPDOWN_EDGES=1',
}, async (t) => {
  const lib = await import('./lib/dropdown-contain.js');
  const {
    WIDTHS, THEMES, serve, reactPass, indexed, openStory, panels, outside, where, SHIFT_OFF,
    reactEdgeCases, broken, whereCase, WRAP_OFF, NO_MUTATION_OBSERVER, READ, SLACK,
    NO_SCROLL_LISTENER, LONG_LABEL, NO_CHARACTER_DATA, NO_MOTION_END, playwright,
  } = lib;

  const pw = await playwright();
  assert.ok(
    pw,
    'DROPDOWN_EDGES=1 was set and no Playwright could be resolved. Point UI_PLAYWRIGHT at one — '
    + 'scripts/evidence/README.md has the recipe — or leave the variable unset. A browser gate '
    + 'that quietly skipped would report the same green as one that measured.',
  );
  const build = path.join(root, 'storybook-static');
  assert.ok(
    existsSync(path.join(build, 'index.json')),
    `no Storybook build at ${build} — run: npm run build-storybook. React's fit is an effect, `
    + 'so it exists only where React is running.',
  );

  /* Stable text metrics, so a width measured here is the width measured next time.
     `--deterministic-mode` is NOT among them: under it this host's Chromium
     produces no frames at all, and a React story never commits. */
  const browser = await pw.chromium.launch({
    executablePath: process.env.UI_CHROME,
    args: ['--font-render-hinting=none', '--disable-lcd-text', '--disable-gpu'],
  });
  // The server's /__shot page is never asked for; any file satisfies the argument.
  const server = await serve(build, path.join(build, 'iframe.html'));

  try {
    /* Discovery: every story in the built index is opened once, and the ones that
       put a panel on the page join the sweep. A story that will not render is not
       skipped: discovery decides what the passes below measure, so one missed here
       leaves this gate smaller with nothing saying by how much. */
    const all = indexed(build);
    const found = await reactPass(browser, server.port, {
      width: 390, theme: 'dark', ids: all, discovering: true,
    });
    assert.deepEqual(
      found.problems, [],
      'A story that would not render is not skipped here: an unreached story is an '
      + 'unmeasured subject, and discovery is where this gate decides what it covers.',
    );
    const ids = all.filter((s) => found.rows.some((r) => r.subject === s.label));

    const rows = [];
    // A subject discovered and then not measured is named by the pass that lost it.
    const lost = [];
    for (const width of WIDTHS) {
      for (const theme of THEMES) {
        const pass = await reactPass(browser, server.port, { width, theme, ids });
        rows.push(...pass.rows);
        lost.push(...pass.problems);
      }
    }
    assert.deepEqual(
      lost, [],
      `${lost.length} subjects were discovered and then went unmeasured. Each is a story this `
      + 'walk reached once and lost, which is a smaller gate reported as a passing one.',
    );
    const measured = panels(rows);
    const cases = rows.length;
    const seen = new Set(rows.map((r) => r.subject));

    /* Floors, recorded from what this build reaches rather than derived from the
       sweep that filled them: a count computed from its own loop can only restate
       itself. Each is just under what this branch measures, so a story that stops
       rendering a panel fails here instead of passing quietly. */
    const FLOOR_SUBJECTS = 80;
    const FLOOR_PAGES = 640;
    const FLOOR_PANELS = 1600;
    const FLOOR_OPENED = 770;

    console.log(`subjects: ${seen.size}`);
    console.log(`cases: ${cases} at ${WIDTHS.join(', ')} in ${THEMES.join(' and ')}`);
    console.log(`panels measured: ${measured.length}, of which open: ${measured.filter((p) => p.state === 'open').length}`);

    assert.ok(seen.size >= FLOOR_SUBJECTS, `${seen.size} subjects, floor ${FLOOR_SUBJECTS}`);
    assert.ok(cases >= FLOOR_PAGES, `${cases} cases, floor ${FLOOR_PAGES}`);
    assert.ok(measured.length >= FLOOR_PANELS, `${measured.length} panels, floor ${FLOOR_PANELS}`);

    await t.test('a form dropdown keeps its longest option width after a pick', async () => {
      const FIELD_STORY = 'react-fields--dropdown-control';
      const fieldStory = all.find((story) => story.id === FIELD_STORY);
      assert.ok(fieldStory, `no story with the id ${FIELD_STORY} in the built index`);
      const read = async (theme, mutation = '') => {
        const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
        const page = await context.newPage();
        try {
          const rendered = await openStory(page, fieldStory, { port: server.port, theme });
          assert.equal(rendered.phase, 'finished', `${theme} did not render the field story`);
          if (mutation) await page.addStyleTag({ content: mutation });
          await page.evaluate(triggerFacesLoaded);
          return await page.evaluate(async () => {
            const frame = () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
            const field = [...document.querySelectorAll('.ui-field')]
              .find((el) => el.querySelector('.ui-field__label')?.textContent === 'Reviewer');
            const trigger = field?.querySelector('[data-dropdown-trigger]');
            if (!trigger) throw new Error('the Reviewer trigger is missing');
            const before = trigger.getBoundingClientRect().width;
            const pick = async (label) => {
              trigger.click();
              await frame();
              const panel = field.querySelector('[data-dropdown-panel]');
              const row = [...field.querySelectorAll('[data-dd-item]')]
                .find((el) => el.textContent.trim() === label);
              if (!row) throw new Error(`${label} is missing`);
              row.click();
              await frame();
              return { after: trigger.getBoundingClientRect().width, panel: panel.getBoundingClientRect().width };
            };
            return { before, jordan: await pick('Jordan Example'), avery: await pick('Avery Example') };
          });
        } finally {
          await context.close();
        }
      };
      for (const theme of THEMES) {
        const stable = await read(theme);
        assert.equal(stable.before, stable.jordan.after, `${theme} changed width from its placeholder to Jordan Example`);
        assert.equal(stable.jordan.after, stable.avery.after, `${theme} changed width between Jordan Example and Avery Example`);
        assert.ok(stable.jordan.panel >= stable.jordan.after, `${theme} panel is narrower than its trigger`);
        const old = await read(theme, '.ui-dropdown__fit { display: none !important; }');
        assert.notEqual(old.jordan.after, old.avery.after, `${theme} did not reject the old value-sized rule`);
        const noPlaceholder = await read(theme, '.ui-dropdown__fit > .ui-dropdown__line:first-child { display: none !important; }');
        assert.notEqual(noPlaceholder.before, noPlaceholder.jordan.after, `${theme} did not reject the placeholder left out of the measurement`);
      }
    });

    await t.test('a touch trigger keeps its 16px type in the hidden rows', async () => {
      const FIELD_STORY = 'react-fields--dropdown-control';
      const fieldStory = all.find((story) => story.id === FIELD_STORY);
      assert.ok(fieldStory, `no story with the id ${FIELD_STORY} in the built index`);
      const read = async (theme, mutation = '') => {
        const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
        const page = await context.newPage();
        try {
          const rendered = await openStory(page, fieldStory, { port: server.port, theme });
          assert.equal(rendered.phase, 'finished', `${theme} did not render the field story`);
          if (mutation) await page.addStyleTag({ content: mutation });
          await page.evaluate(triggerFacesLoaded);
          return await page.evaluate(async () => {
            const frame = () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
            const field = [...document.querySelectorAll('.ui-field')]
              .find((el) => el.querySelector('.ui-field__label')?.textContent === 'Reviewer');
            const trigger = field?.querySelector('[data-dropdown-trigger]');
            if (!trigger) throw new Error('the Reviewer trigger is missing');
            const before = trigger.getBoundingClientRect().width;
            const pick = async (label) => {
              trigger.click();
              await frame();
              const row = [...field.querySelectorAll('[data-dd-item]')]
                .find((el) => el.textContent.trim() === label);
              if (!row) throw new Error(`${label} is missing`);
              row.click();
              await frame();
              return trigger.getBoundingClientRect().width;
            };
            return {
              coarse: matchMedia('(pointer: coarse)').matches,
              font: getComputedStyle(trigger).fontSize,
              before,
              jordan: await pick('Jordan Example'),
              avery: await pick('Avery Example'),
            };
          });
        } finally {
          await context.close();
        }
      };
      for (const theme of THEMES) {
        const touch = await read(theme);
        assert.equal(touch.coarse, true, `${theme} did not emulate a coarse pointer`);
        assert.equal(touch.font, '16px', `${theme} touch trigger is ${touch.font}, not 16px`);
        assert.equal(touch.before, touch.jordan, `${theme} changed width at touch from its placeholder to Jordan Example`);
        assert.equal(touch.jordan, touch.avery, `${theme} changed width at touch between Jordan Example and Avery Example`);
        const drifted = await read(theme, '.ui-field > .ui-dropdown > .ui-dropdown__trigger > .ui-dropdown__fit { font-size: var(--text-base) !important; }');
        assert.notEqual(drifted.before, drifted.jordan, `${theme} did not reject the hidden rows drifting off the 16px type`);
      }
    });

    await t.test('a picker of people measures the mark with the name', async () => {
      const PICKER_STORY = 'react-dropdown--person-picker';
      const pickerStory = all.find((story) => story.id === PICKER_STORY);
      assert.ok(pickerStory, `no story with the id ${PICKER_STORY} in the built index`);
      const read = async (theme, mutation = '') => {
        const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
        const page = await context.newPage();
        try {
          const rendered = await openStory(page, pickerStory, { port: server.port, theme });
          assert.equal(rendered.phase, 'finished', `${theme} did not render the picker story`);
          if (mutation) await page.addStyleTag({ content: mutation });
          await page.evaluate(triggerFacesLoaded);
          return await page.evaluate(async () => {
            const frame = () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
            const trigger = document.querySelector('.ui-field [data-dropdown-trigger]');
            if (!trigger) throw new Error('the picker trigger is missing');
            const before = trigger.getBoundingClientRect().width;
            const pick = async (label) => {
              trigger.click();
              await frame();
              const row = [...document.querySelectorAll('[data-dd-item]')]
                .find((el) => el.querySelector('.ui-dropdown__label')?.textContent === label);
              if (!row) throw new Error(`${label} is missing`);
              row.click();
              await frame();
              return trigger.getBoundingClientRect().width;
            };
            return { before, avery: await pick('Avery Example'), none: await pick('No one') };
          });
        } finally {
          await context.close();
        }
      };
      for (const theme of THEMES) {
        const stable = await read(theme);
        assert.equal(stable.before, stable.avery, `${theme} changed width from its placeholder to Avery Example`);
        assert.equal(stable.avery, stable.none, `${theme} changed width between Avery Example and No one`);
        const old = await read(theme, '.ui-dropdown__fit .ui-avatar { display: none !important; }');
        assert.notEqual(old.avery, old.none, `${theme} did not reject the mark left out of the measurement`);
        const noPlaceholder = await read(theme, '.ui-dropdown__fit > .ui-dropdown__line:first-child { display: none !important; }');
        assert.notEqual(noPlaceholder.before, noPlaceholder.avery, `${theme} did not reject the placeholder left out of the measurement`);
      }
    });

    await t.test('a muted row measures its state word in the fit', async () => {
      const MUTED_STORY = 'react-dropdown--muted-item';
      const mutedStory = all.find((story) => story.id === MUTED_STORY);
      assert.ok(mutedStory, `no story with the id ${MUTED_STORY} in the built index`);
      const read = async (theme, script = '') => {
        const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
        const page = await context.newPage();
        try {
          const rendered = await openStory(page, mutedStory, { port: server.port, theme });
          assert.equal(rendered.phase, 'finished', `${theme} did not render the muted story`);
          if (script) await page.evaluate(`(${script})()`);
          await page.evaluate(triggerFacesLoaded);
          return await page.evaluate(async () => {
            const frame = () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
            const field = [...document.querySelectorAll('.ui-field')]
              .find((el) => el.querySelector('.ui-field__label')?.textContent === 'Unit' && el.querySelector('[data-dropdown-trigger]'));
            const trigger = field?.querySelector('[data-dropdown-trigger]');
            if (!trigger) throw new Error('the Unit trigger is missing');
            const pick = async (label) => {
              if (trigger.getAttribute('aria-expanded') !== 'true') {
                trigger.click();
                await frame();
              }
              const row = [...document.querySelectorAll('[data-dd-item]')]
                .find((el) => el.querySelector('.ui-dropdown__label')?.textContent === label);
              if (!row) throw new Error(`${label} is missing`);
              row.click();
              await frame();
              return trigger.getBoundingClientRect().width;
            };
            return { kestrel: await pick('Kestrel Consulting'), harbour: await pick('Harbour Consulting') };
          });
        } finally {
          await context.close();
        }
      };
      const STRIP_STATE = `() => {
        const strip = () => {
          for (const el of document.querySelectorAll('.ui-dropdown__fit .ui-dropdown__value')) {
            const text = el.textContent || '';
            const next = text.replace(/ \\([^)]*\\)$/, '');
            if (next !== text) el.textContent = next;
          }
        };
        strip();
        new MutationObserver(strip).observe(document.documentElement, { subtree: true, childList: true, characterData: true });
        // The row's own line measures the word as a state badge, so it goes too.
        const style = document.createElement('style');
        style.textContent = '.ui-dropdown__fit .ui-dropdown__badge { display: none !important; }';
        document.head.append(style);
      }`;
      for (const theme of THEMES) {
        const stable = await read(theme);
        assert.equal(stable.kestrel, stable.harbour, `${theme} changed width between Kestrel Consulting (Archived) and Harbour Consulting`);
        const old = await read(theme, STRIP_STATE);
        assert.notEqual(old.kestrel, old.harbour, `${theme} did not reject the state word left out of the measurement`);
      }
    });

    // The panel in a Field is as wide as its trigger. So the hidden rows hold each row's
    // badge, every line keeps room for the check, and no label wraps, with nothing chosen
    // and with each row chosen. #888
    await t.test('a badge row keeps its label on one line in a field', async () => {
      const BADGE_STORY = 'react-dropdown--field-with-badges';
      const badgeStory = all.find((story) => story.id === BADGE_STORY);
      assert.ok(badgeStory, `no story with the id ${BADGE_STORY} in the built index`);
      const read = async (theme, view, mutation = '') => {
        const context = await browser.newContext(view);
        const page = await context.newPage();
        try {
          const rendered = await openStory(page, badgeStory, { port: server.port, theme });
          assert.equal(rendered.phase, 'finished', `${theme} did not render the badge story`);
          if (mutation) await page.addStyleTag({ content: mutation });
          await page.evaluate(triggerFacesLoaded);
          return await page.evaluate(async () => {
            const frame = () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
            const trigger = document.querySelector('.ui-field [data-dropdown-trigger]');
            if (!trigger) throw new Error('the Version trigger is missing');
            if (trigger.getAttribute('aria-expanded') !== 'true') trigger.click();
            await frame();
            // A label is one line when it is no taller than the shortest label.
            const wrapped = () => {
              const labels = [...document.querySelectorAll('[data-dd-item] .ui-dropdown__label')];
              const heights = labels.map((el) => el.getBoundingClientRect().height);
              const line = Math.min(...heights);
              return labels.filter((el, i) => heights[i] > line * 1.5).map((el) => el.textContent);
            };
            const states = [{ chosen: 'nothing', rows: document.querySelectorAll('[data-dd-item]').length, wrapped: wrapped() }];
            const labels = [...document.querySelectorAll('[data-dd-item] .ui-dropdown__label')].map((el) => el.textContent);
            for (const label of labels) {
              const row = [...document.querySelectorAll('[data-dd-item]')]
                .find((el) => el.querySelector('.ui-dropdown__label')?.textContent === label);
              row.click();
              await frame();
              trigger.click();
              await frame();
              states.push({ chosen: label, rows: document.querySelectorAll('[data-dd-item].is-selected').length, wrapped: wrapped() });
            }
            return states;
          });
        } finally {
          await context.close();
        }
      };
      const VIEWS = [
        { viewport: { width: 1280, height: 800 } },
        { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true },
      ];
      for (const theme of THEMES) for (const view of VIEWS) {
        const at = `${theme} at ${view.viewport.width}px`;
        const states = await read(theme, view);
        // Nothing chosen, then each of the five rows chosen in turn.
        assert.equal(states.length, 6, `${at} measured ${states.length} states, not 6`);
        assert.equal(states[0].rows, 5, `${at} drew ${states[0].rows} rows, not 5`);
        for (const state of states.slice(1)) assert.equal(state.rows, 1, `${at} with ${state.chosen} chosen marked ${state.rows} rows`);
        for (const state of states) assert.deepEqual(state.wrapped, [], `${at} with ${state.chosen} chosen wrapped ${state.wrapped.join(', ')}`);
        const noBadge = await read(theme, view, '.ui-dropdown__fit .ui-dropdown__badge { display: none !important; }');
        assert.ok(noBadge.some((state) => state.wrapped.length), `${at} did not reject the hidden rows without the badge`);
        const noCheck = await read(theme, view, '.ui-dropdown__trigger .ui-dropdown__line { padding-inline-end: 0 !important; }');
        assert.ok(noCheck.some((state) => state.wrapped.length), `${at} did not reject the lines without room for the check`);
      }
    });

    await t.test('a long option never widens the page past its field', async () => {
      const LONG_STORY = 'react-fields--form-row-long-value';
      const longStory = all.find((story) => story.id === LONG_STORY);
      assert.ok(longStory, `no story with the id ${LONG_STORY} in the built index`);
      const read = async (theme, mutation = '') => {
        const context = await browser.newContext({ viewport: { width: 360, height: 800 } });
        const page = await context.newPage();
        try {
          const rendered = await openStory(page, longStory, { port: server.port, theme });
          assert.equal(rendered.phase, 'finished', `${theme} did not render the long-value story`);
          if (mutation) await page.addStyleTag({ content: mutation });
          await page.evaluate(triggerFacesLoaded);
          return await page.evaluate(async () => {
            const frame = () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
            await frame();
            const el = document.documentElement;
            return { client: el.clientWidth, scroll: el.scrollWidth };
          });
        } finally {
          await context.close();
        }
      };
      for (const theme of THEMES) {
        const shut = await read(theme);
        assert.equal(shut.scroll, shut.client, `${theme} page is ${shut.scroll}px wide inside ${shut.client}px`);
        const old = await read(theme, [
          '.ui-field > .ui-dropdown > .ui-dropdown__trigger > .ui-dropdown__fit { overflow: visible !important; }',
          '.ui-field > .ui-dropdown > .ui-dropdown__trigger > .ui-dropdown__fit .ui-dropdown__value { overflow: visible !important; min-inline-size: max-content !important; }',
        ].join('\n'));
        assert.ok(old.scroll > old.client, `${theme} did not reject the hidden rows overflowing the field`);
      }
    });

    await t.test('every panel is inside the view it is laid out in', () => {
      const out = outside(measured);
      assert.deepEqual(
        out.map(where), [],
        `${out.length} of ${measured.length} panels are outside their view.`,
      );
    });

    await t.test('every trigger that was clicked opened a panel', () => {
      const opened = rows.flatMap((r) => r.opens);
      assert.ok(
        opened.length >= FLOOR_OPENED,
        `${opened.length} triggers clicked, floor ${FLOOR_OPENED}. The open half of the rule is `
        + 'measured by opening them, so a walk that stopped clicking would pass on the shut half.',
      );
      const silent = opened.filter((o) => o.opened < 1);
      assert.deepEqual(
        silent.slice(0, 10).map((o) => `“${o.trigger}”`), [],
        `${silent.length} of ${opened.length} triggers opened nothing. An unmeasured open is a `
        + 'failure here: a panel nobody opened is inside the view the way a page with no dropdown '
        + 'on it is.',
      );
    });

    await t.test('the panels add nothing to the page’s scrollable width', () => {
      // Measured with the panels and then without them, because a story may put a
      // wide table on a phone screen and that overflow is not a panel's. #501 is
      // this number on a shut panel.
      const over = rows.filter((r) => r.flow.added > 1);
      assert.deepEqual(
        over.map((r) => `${r.width}/${r.theme} “${r.subject}” → +${r.flow.added}px`), [],
        `${over.length} of ${cases} pages are made wider by their panels.`,
      );
    });

    await t.test('a panel moved by nothing is rejected', async () => {
      // The side margins are where the in-place fit writes its answer. Refusing it is
      // the placement #572 reported.
      const pass = await reactPass(browser, server.port, {
        width: 375, theme: 'dark', ids, mutation: SHIFT_OFF,
      });
      const caught = outside(panels(pass.rows)).length;
      console.log(`shift refused: ${caught} panels outside`);
      assert.ok(
        caught > 0,
        `${caught} panels were outside the view with the fit's own answer refused. Then this `
        + 'gate would pass with the fix taken out.',
      );
    });

    /* -- The moves no size reports ------------------------------------------ */
    /* The sweep above reads a settled page, so five states are invisible to it: a
       row that reorders under an open panel, an ancestor scrolled sideways, a row
       whose own label is longer than the screen, a sibling text node that grows,
       and a trigger slid by a transition. #572's review reproduced each of them
       against an answer that had stopped short of it. Fixtures rather than
       discovered subjects, but they move a SHIPPED story, so renaming it fails
       this gate rather than shrinking it. */
    /* Found by its id and not by its label: the id is what AGENTS.md asks to keep
       stable, and Storybook derives a label's capitals from the export name. */
    const EDGE_STORY = 'react-dropdown--near-the-screen-edges';
    const edgeStory = all.find((s) => s.id === EDGE_STORY);
    assert.ok(
      edgeStory,
      `no story with the id ${EDGE_STORY} in the built index. The moved and scrolled cases `
      + 'below are measured against that story, so a rename has to be a failure here rather than '
      + 'cases quietly going missing.',
    );

    const CASES = 5;      // reorder, ancestor scroll, long label, grown text, motion
    const READINGS = 12;  // 3 reorder + 3 scrolled + 2 long + 2 grown + 2 motion

    await t.test('a panel stays inside the view when its anchor moves or is slid, and when a row is longer than the screen', async () => {
      const got = await reactEdgeCases(browser, server.port, { story: edgeStory.id, width: 390, theme: 'light' });
      console.log(`moves and long content: ${got.length} readings\n${got.map(whereCase).join('\n')}`);
      // Counted, so a probe that stopped reaching the page fails instead of
      // reporting an empty pass.
      assert.equal(got.length, READINGS, `${got.length} readings, expected ${READINGS}`);
      assert.equal(new Set(got.map((r) => r.case)).size, CASES, `${CASES} cases`);
      assert.deepEqual(
        broken(got).map(whereCase), [],
        'a panel left its view, passed the width bound its sheet declares, widened the page or clipped its label.',
      );
      /* The long-content case has to BE long content, or it proves nothing: an
         in-place panel is shrink-to-fit against the room beside its own offsets,
         so breaking the token anywhere takes it to the 240px floor. */
      const long = got.filter((r) => r.case === 'a label longer than the screen');
      assert.ok(long.length >= 2, `${long.length} long-label readings, expected at least 2`);
      for (const r of long) {
        assert.ok(
          r.portal ? r.width > 240 : r.width === 240,
          `${whereCase(r)} — a ${r.portal ? 'portalled' : 'in-place'} panel carrying `
          + `${LONG_LABEL} is meant to settle at ${r.portal ? 'the bound' : 'its 240px floor'}. `
          + 'A different number means the fixture is not measuring that row at all.',
        );
      }
    });

    await t.test('each case is refused when the declaration that catches it is taken away', async () => {
      /* One refusal per mechanism, not per case: the mutation observer reports the
         reorder, the scroll listener the scroll, the text-change observation the
         grown text run and the end events the slide, while the long row needs the wrap.
         The width bound is not refused here: it holds a portalled panel, which this
         story does not render. */
      const refusals = [
        ['the mutation observer', 'a row that reorders', { script: NO_MUTATION_OBSERVER }],
        ['the scroll listener', 'an ancestor scrolled sideways', { script: NO_SCROLL_LISTENER }],
        ['the text-change observation', 'a sibling text node that grows', { script: NO_CHARACTER_DATA }],
        /* Its limit: in a Storybook iframe something else mutates inside the 1.2s
           this arm leaves the panel stale, and that mutation refits it, so this arm
           may measure nothing outside. react/src/Dropdown.test.tsx holds the end
           event, the timer and the cleanup, each failing without it. */
        ['the motion end events', 'a trigger slid by a transition', { script: NO_MOTION_END, motionMs: 1200 }],
        ['the long-token wrap', 'a label longer than the screen', { mutation: WRAP_OFF }],
      ];
      for (const [what, which, how] of refusals) {
        const got = await reactEdgeCases(browser, server.port, {
          story: edgeStory.id, width: 390, theme: 'light', ...how,
        });
        const out = broken(got).filter((r) => r.case === which);
        console.log(`${what} taken away: ${out.length} readings outside — ${out.map(whereCase).join('; ') || 'none'}`);
        assert.ok(
          out.length > 0,
          `with ${what} taken away, “${which}” stayed inside the view. Then this gate would `
          + 'pass with that half of the fix removed.',
        );
      }
    });

    /* #888: a ghost trigger in a form hangs past its column, so a long value makes the
       trigger wider than the view's room. Its panel is at least the trigger, and that floor
       must stop at the panel's ceiling. The story's first field takes a long value, and its
       card takes no padding, so the field fills the page less the canvas's 16px padding.
       Its limits: the light theme, the in-place panel, and two phone widths. At 466px the
       story sets two fields in a row, so the trigger is narrower than the room. */
    await t.test('a long ghost field in a form keeps its menu inside the view room', async () => {
      const GHOST_STORY = 'react-proposed-value--form-row';
      assert.ok(all.some((s) => s.id === GHOST_STORY), `no story with the id ${GHOST_STORY} in the built index`);
      const LONG_VALUE = 'Professional services and international subscriptions';
      const FLOOR_UNCAPPED = '.ui-field > .ui-dropdown > .ui-dropdown__panel { min-inline-size: 100% !important; }';
      const ghost = async (width, mutation) => {
        const ctx = await browser.newContext({ viewport: { width, height: 800 } });
        const page = await ctx.newPage();
        const got = await openStory(page, { id: GHOST_STORY }, { port: server.port, theme: 'light' });
        assert.equal(got.phase, 'finished', `${GHOST_STORY} did not render at ${width}px: ${got.phase}`);
        await page.evaluate(() => document.fonts.ready);
        if (mutation) await page.addStyleTag({ content: mutation });
        await page.evaluate((long) => {
          document.querySelector('.ui-card').style.padding = '0';
          document.querySelector('.ui-field .ui-dropdown__value').textContent = long;
          document.querySelector('[data-dropdown-trigger]').click();
        }, LONG_VALUE);
        await page.locator('.ui-dropdown.open').waitFor();
        await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
        const reading = await page.evaluate(`(${READ})()`);
        const trigger = await page.evaluate(() => document.querySelector('.ui-field > .ui-dropdown').getBoundingClientRect().width);
        await ctx.close();
        return { case: 'a long ghost field in a form', state: `open at ${width}px`, half: 'react', trigger, ...reading };
      };
      const GHOST_WIDTHS = [360, 390];
      const got = [];
      for (const width of GHOST_WIDTHS) got.push(await ghost(width));
      console.log(`long ghost field: ${got.length} readings\n${got.map(whereCase).join('\n')}`);
      assert.equal(got.length, GHOST_WIDTHS.length, 'a width was not measured');
      // The fixture must make the trigger wider than the room, or it measures nothing.
      for (const r of got) assert.ok(r.trigger > r.bound, `${whereCase(r)}: the trigger is ${r.trigger}px, not wider than the room`);
      // The room leaves the edge inset at each end, so the panel keeps that gap to the view.
      const gapless = (list) => list.filter((r) => broken([r]).length || r.left < (r.view - r.bound) / 2 - SLACK
        || r.right > r.view - (r.view - r.bound) / 2 + SLACK);
      assert.deepEqual(gapless(got).map(whereCase), [], 'a long ghost field opened a menu past the view room.');
      const refused = gapless([await ghost(390, FLOOR_UNCAPPED)]);
      console.log(`the floor's cap taken away: ${refused.map(whereCase).join('; ') || 'none'}`);
      assert.ok(refused.length > 0, 'with the floor uncapped, the menu stayed inside the view room. Then this case cannot see the fault.');
    });
  } finally {
    await browser.close();
    server.proc.kill();
  }
});

/* Rule: in a Modal or a Drawer, a dropdown panel opens below its trigger, over the body and
 * its footer, and the body does not scroll. When the view has less than 120px below the
 * trigger, the panel opens above it. After each key and click the trigger stays under the
 * pointer, the focus stays in the dropdown while it is open, Escape closes it and gives the
 * focus back to the trigger, no fixed element moves by more than 1px, no box scrolls, the
 * cumulative layout shift stays under 0.1 and the page does not scroll sideways. In the open
 * panel, a hovered row paints the quiet row ground. The chosen row and the search cursor row paint
 * the panel's selected fill, and a chosen row keeps it under the pointer. A focused row that is
 * not chosen paints none (#877, rev_32e9894c9f71/d76, rev_92b7f8a56703/d79).
 *
 * Off unless DROPDOWN_EDGES=1, as the sweep above is, and it needs web-vitals too:
 *
 *   UI_PLAYWRIGHT=… UI_WEB_VITALS=…/web-vitals/dist/web-vitals.iife.js DROPDOWN_EDGES=1 \
 *     node --test stories/dropdown-contain.test.js
 *
 * It opens react-dropdown-placement--in-a-form in a Modal and in a Drawer, with four fields
 * above the select and two below it, at each of ten window sizes and on six devices: the
 * Galaxy Z Fold 7 and Flip 7 and their cover screens from Playwright's list, and a two-screen
 * phone of 466×678 and 890×626 at scale 3 with touch. It walks the plain select in light and
 * the select with a search field in light and dark. An open panel is its trigger's width, and
 * a search panel is at least 280px, never wider than the view less 8px at each side (#924).
 * The walk starts after the fonts are loaded, so a late font cannot move the trigger under
 * the baseline. One more run scrolls the body when a panel opens, and the walk must report
 * that the trigger moved. Another run gives a focused row a ground, and the walk must report it.
 *
 * Its limits: one engine and the default accent. The layout shift is web-vitals' onCLS,
 * which does not count a shift within 500ms of an input.
 * why: docs/components.md#dropdown
 */
const FLOAT_STORY = 'react-dropdown-placement--in-a-form';
const FLOAT_SIZES = [[390, 844], [844, 390], [820, 1180], [1280, 800], [1920, 1080], [360, 800], [466, 678], [984, 1016], [1536, 864], [2560, 1440]];
const FLOAT_DEVICES = ['Galaxy Z Fold 7', 'Galaxy Z Fold 7 Cover', 'Galaxy Z Flip 7', 'Galaxy Z Flip 7 Cover'];
const FLOAT_DUO = [[466, 678], [890, 626]];
const FLOAT_STAGES = ['modal', 'drawer'];
// The plain select, and the select with a search field in both themes. #924
const FLOAT_KINDS = [['select', false, 'light'], ['search', true, 'light'], ['search', true, 'dark']];

// The state after one action: the trigger, the panel and its side, the focus, every fixed
// element outside the dropdown, every box that scrolls, the layout shift and the sideways
// overflow.
const FLOAT_READ = () => {
  const dd = document.querySelector('.ui-dropdown');
  const trigger = dd.querySelector('[data-dropdown-trigger]');
  const panel = dd.querySelector('.ui-dropdown__panel');
  const t = trigger.getBoundingClientRect();
  const p = panel.getBoundingClientRect();
  const all = [...document.querySelectorAll('body *')].filter((e) => !dd.contains(e));
  const el = document.activeElement;
  const doc = document.scrollingElement;
  return {
    open: dd.classList.contains('open'),
    side: panel.getAttribute('data-dd-lifted'),
    trigger: { x: t.left, top: t.top, bottom: t.bottom, width: t.width },
    panel: { top: p.top, bottom: p.bottom, left: p.left, right: p.right, width: p.width },
    search: panel.classList.contains('ui-dropdown__panel--search'),
    focus: !dd.contains(el) ? null : panel.contains(el) ? 'panel' : el === trigger ? 'trigger' : 'dropdown',
    fixed: all.filter((e) => getComputedStyle(e).position === 'fixed')
      .map((e) => { const r = e.getBoundingClientRect(); return { name: `${e.tagName.toLowerCase()}.${[...e.classList].join('.')}`, x: r.left, y: r.top }; }),
    scrolled: [...all, doc].filter((e) => e.scrollHeight > e.clientHeight).map((e) => e.scrollTop),
    cls: window.__cls,
    over: doc.scrollWidth - doc.clientWidth,
    view: [innerWidth, innerHeight],
    rows: rowPaint(panel),
  };
  // Each painted row against the ground the kit promises it. A probe in the panel resolves
  // each row token to the same rgb() string that the cascade gives a row.
  function rowPaint(box) {
    if (!dd.classList.contains('open')) return [];
    const probe = box.appendChild(document.createElement('i'));
    // The probe sits in the panel, so it reads the selected fill the panel re-declares (#877).
    const [fill, selected] = ['--float-row-fill', '--selected-fill']
      .map((token) => { probe.style.background = `var(${token})`; return getComputedStyle(probe).backgroundColor; });
    probe.remove();
    return [...box.querySelectorAll('.ui-dropdown__item')].flatMap((row) => {
      const chosen = row.classList.contains('is-selected');
      const focus = row.matches(':focus-visible');
      const hovered = row.matches(':hover') && !focus;
      const active = row.classList.contains('is-active');
      const want = hovered ? (chosen ? selected : fill) : active || chosen ? selected : 'rgba(0, 0, 0, 0)';
      const got = getComputedStyle(row).backgroundColor;
      const state = [chosen && 'chosen', active && 'search cursor', focus && 'focused', row.matches(':hover') && 'hovered'].filter(Boolean).join(' ') || 'resting';
      return got === want ? [] : [`a ${state} row "${row.textContent.trim()}" paints ${got}, not ${want}`];
    });
  }
};
// Waits for the dropdown to be open or shut and for every animation to end.
const settle = (page, open) => page.waitForFunction((want) => document.querySelector('.ui-dropdown').classList.contains('open') === want
  && document.getAnimations().every((a) => a.playState !== 'running'), open);
const press = (key, open) => [`key: ${key}`, async (page) => { await page.keyboard.press(key); await settle(page, open); }];
const hit = (name, locate, open) => [`${name}`, async (page, touch) => {
  const at = locate(page);
  await (touch ? at.tap() : at.click());
  await settle(page, open);
}];
// The pointer rests on a row with no click, so the hover paint is read while the panel is open.
const rest = (name) => [`hover: ${name}`, async (page) => {
  await page.getByRole('option', { name }).hover();
  await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running'));
}];
const FLOAT_ACTIONS = [
  hit('click: trigger', (page) => page.locator('.ui-dropdown [data-dropdown-trigger]'), true),
  press('ArrowDown', true),
  press('End', true),
  rest('Account 2'),
  press('Escape', false),
  press('ArrowDown', true),
  hit('click: Account 3', (page) => page.getByRole('option', { name: 'Account 3' }), false),
  press('ArrowDown', true),
  press('Escape', false),
];

// Runs every action and returns the findings and the open panels' sides.
async function floatWalk(page, label, touch) {
  const found = [];
  const sides = [];
  let before = await page.evaluate(FLOAT_READ);
  if (before.fixed.length === 0) found.push(`${label}: no fixed element found to hold still`);
  for (const [name, run] of FLOAT_ACTIONS) {
    await run(page, touch);
    const after = await page.evaluate(FLOAT_READ);
    const at = `${label} ${name}`;
    const moved = Math.max(Math.abs(after.trigger.x - before.trigger.x), Math.abs(after.trigger.top - before.trigger.top));
    if (moved > 1) found.push(`${at}: the trigger moved ${Math.round(after.trigger.top - before.trigger.top)}px`);
    for (const f of after.fixed) {
      const was = before.fixed.find((b) => b.name === f.name);
      if (was && Math.max(Math.abs(f.x - was.x), Math.abs(f.y - was.y)) > 1) found.push(`${at}: ${f.name} moved ${Math.round(f.x - was.x)},${Math.round(f.y - was.y)}px`);
    }
    if (after.scrolled.join() !== before.scrolled.join()) found.push(`${at}: a box scrolled from ${before.scrolled} to ${after.scrolled}`);
    if (!(after.cls < 0.1)) found.push(`${at}: the layout shift is ${after.cls}`);
    if (after.over > 0) found.push(`${at}: the page scrolls ${after.over}px sideways`);
    for (const row of after.rows) found.push(`${at}: ${row}`);
    if (after.open) {
      if (!after.focus) found.push(`${at}: the focus left the open dropdown`);
      // Below the trigger, unless the view has less than the 120px floor there.
      const want = after.view[1] - after.trigger.bottom - 9 < 120 ? 'up' : 'down';
      if (after.side !== want) found.push(`${at}: the panel opens ${after.side ?? 'in the body'}, not ${want}`);
      if (after.side === 'down' && after.panel.top < after.trigger.bottom) found.push(`${at}: the panel covers its trigger`);
      if (after.side === 'up' && after.panel.bottom > after.trigger.top) found.push(`${at}: the panel covers its trigger`);
      if (after.panel.top < 0 || after.panel.bottom > after.view[1] || after.panel.left < 0 || after.panel.right > after.view[0]) found.push(`${at}: the panel leaves the view`);
      // A fixed panel's 100% is the view, so a search floor of max(100%, 280px) made it 1264px at 1280. #924
      const width = Math.min(after.search ? Math.max(after.trigger.width, 280) : after.trigger.width, after.view[0] - 16);
      if (Math.abs(after.panel.width - width) > 1) found.push(`${at}: the panel is ${Math.round(after.panel.width)}px wide, not ${Math.round(width)}px`);
      sides.push(after.side);
    } else if (name === 'key: Escape' && after.focus !== 'trigger') found.push(`${at}: Escape did not give the focus back to the trigger`);
    before = after;
  }
  return { found, sides };
}

// Scrolls the body 80px when a panel opens: the scroll that this rule removed.
const SCROLL_ON_OPEN = `new MutationObserver(() => {
  const dd = document.querySelector('.ui-dropdown.open');
  if (!dd || dd.__mutated) return;
  dd.__mutated = true;
  let box = dd.parentElement;
  while (box && !['auto', 'scroll'].includes(getComputedStyle(box).overflowY)) box = box.parentElement;
  if (box) box.scrollTop += 80;
}).observe(document, { subtree: true, attributes: true, attributeFilter: ['class'] });`;

// Gives a focused row a ground of its own: the fill that #888 took off it.
const FOCUS_GROUND = `document.addEventListener('DOMContentLoaded', () => {
  const style = document.head.appendChild(document.createElement('style'));
  style.textContent = '.ui-dropdown__item:focus-visible { background: var(--surface-3); }';
});`;

// The search floor of 74ee3b7b, whose 100% is the view once the panel is fixed. #924
const VIEW_WIDE_SEARCH = `document.addEventListener('DOMContentLoaded', () => {
  const style = document.createElement('style');
  style.textContent = '.ui-field > .ui-dropdown > .ui-dropdown__panel.ui-dropdown__panel--search'
    + ' { min-inline-size: min(max(100%, 280px), var(--ui-dropdown-ceiling, 100vw)); }';
  document.head.append(style);
});`;

test('in a Modal or a Drawer, each key and click opens the panel over the body and moves nothing', {
  skip: !RUN && 'set DROPDOWN_EDGES=1',
}, async () => {
  const { serve, playwright } = await import('./lib/dropdown-contain.js');
  const { readFileSync } = await import('node:fs');
  const pw = await playwright();
  assert.ok(pw, 'DROPDOWN_EDGES=1 was set and no Playwright could be resolved. Point UI_PLAYWRIGHT at one.');
  assert.ok(process.env.UI_WEB_VITALS && existsSync(process.env.UI_WEB_VITALS), 'point UI_WEB_VITALS at web-vitals/dist/web-vitals.iife.js');
  const vitals = readFileSync(process.env.UI_WEB_VITALS, 'utf8');
  const build = path.join(root, 'storybook-static');
  assert.ok(existsSync(path.join(build, 'index.json')), `no Storybook build at ${build} — run: npm run build-storybook`);
  const ids = Object.keys(JSON.parse(readFileSync(path.join(build, 'index.json'), 'utf8')).entries);
  assert.ok(ids.includes(FLOAT_STORY), `the Storybook build has no ${FLOAT_STORY}`);

  const subjects = [
    ...FLOAT_SIZES.map(([width, height]) => [`${width}×${height}`, { viewport: { width, height } }]),
    ...FLOAT_DEVICES.map((name) => { assert.ok(pw.devices[name], `Playwright has no device "${name}"`); return [name, pw.devices[name]]; }),
    ...FLOAT_DUO.map(([width, height]) => [`two-screen ${width}×${height}`, { viewport: { width, height }, deviceScaleFactor: 3, hasTouch: true, isMobile: true }]),
  ];
  const browser = await pw.chromium.launch({ executablePath: process.env.UI_CHROME });
  const server = await serve(build, path.join(build, 'iframe.html'));
  const open = async (context, stage, script, [, find, theme] = FLOAT_KINDS[0]) => {
    const ctx = await browser.newContext({ ...context, timezoneId: 'UTC' });
    await ctx.addInitScript({ content: `${vitals}\nwindow.__cls = 0; webVitals.onCLS((m) => { window.__cls = m.value; }, { reportAllChanges: true });\n${script ?? ''}` });
    const page = await ctx.newPage();
    await page.goto(`http://127.0.0.1:${server.port}/iframe.html?id=${FLOAT_STORY}&viewMode=story&globals=theme:${theme}&args=stage:${stage};before:4;after:2;rows:12;find:!${find}`);
    await page.waitForFunction((id) => window.__STORYBOOK_PREVIEW__?.currentRender?.phase === 'finished'
      && window.__STORYBOOK_PREVIEW__.currentRender.id === id, FLOAT_STORY);
    // A font that lands after the baseline moves the trigger, and the walk reads that as an
    // action's move. The late font has its own test below.
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    await settle(page, false);
    // A person scrolls the field into view before they use it, and so does a click here.
    await page.locator('.ui-dropdown [data-dropdown-trigger]').scrollIntoViewIfNeeded();
    await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running'));
    return { ctx, page };
  };
  try {
    const findings = [];
    const table = [];
    const seen = new Set();
    for (const [label, context] of subjects) {
      for (const stage of FLOAT_STAGES) {
        for (const kind of FLOAT_KINDS) {
          const { ctx, page } = await open(context, stage, '', kind);
          const name = `${label} ${stage} ${kind[0]} ${kind[2]}`;
          const { found, sides } = await floatWalk(page, name, !!context.hasTouch);
          findings.push(...found);
          sides.forEach((s) => seen.add(s));
          table.push(`${name}: ${FLOAT_ACTIONS.length} actions, opens ${[...new Set(sides)].join(' and ')}, ${found.length ? 'fail' : 'pass'}`);
          await ctx.close();
        }
      }
    }
    process.stdout.write(`${table.join('\n')}\n`);
    assert.equal(table.length, (FLOAT_SIZES.length + FLOAT_DEVICES.length + FLOAT_DUO.length) * FLOAT_STAGES.length * FLOAT_KINDS.length, 'a size or a device was not measured');
    assert.deepEqual(findings, []);
    // Both sides are reached, so the 120px choice is measured and not only the usual side.
    assert.deepEqual([...seen].sort(), ['down', 'up'], `the panels opened only ${[...seen]}`);

    // The mutation: a body that scrolls on the open must be caught.
    const { ctx, page } = await open({ viewport: { width: 1280, height: 800 } }, 'modal', SCROLL_ON_OPEN);
    const { found } = await floatWalk(page, 'mutated', false);
    await ctx.close();
    assert.ok(found.some((f) => f.includes('the trigger moved')), `a body scrolled on the open and the walk found: ${found.join('; ') || 'nothing'}`);

    // The second mutation: a focused row that paints a ground must be caught.
    const ground = await open({ viewport: { width: 1280, height: 800 } }, 'modal', FOCUS_GROUND);
    const painted = await floatWalk(ground.page, 'focus ground', false);
    await ground.ctx.close();
    assert.ok(painted.found.some((f) => /a focused row .* paints/.test(f)), `a focused row painted a ground and the walk found: ${painted.found.join('; ') || 'nothing'}`);
    // The third mutation: a search panel as wide as the view must be caught.
    const wide = await open({ viewport: { width: 1280, height: 800 } }, 'drawer', VIEW_WIDE_SEARCH, FLOAT_KINDS[1]);
    const { found: wideFound } = await floatWalk(wide.page, 'mutated', false);
    await wide.ctx.close();
    assert.ok(wideFound.some((f) => f.includes('px wide, not')), `a search panel had the view's width and the walk found: ${wideFound.join('; ') || 'nothing'}`);
  } finally {
    await browser.close();
    server.proc.kill();
  }
});

/* Rule: an open panel lifted out of a Modal or Drawer body follows its trigger when a late
 * font moves the trigger. Nothing resizes and nothing scrolls then, so only the font tells.
 *
 * Off unless DROPDOWN_EDGES=1, as the walk above is. It serves the kit's two families from
 * DejaVu Sans with larger metrics (size-adjust 120%), holds the font file until the panel
 * is open, then lets it load. The font must move the trigger, or the case proves nothing.
 * The panel must then stand 9px below the trigger, or 9px above it if it turned up. #924
 *
 * Its limits: one engine, 1280×800 in a Modal and a Drawer, the light theme and a system
 * font file in place of the kit's own. It needs DejaVu Sans at the path below.
 * why: docs/components.md#dropdown
 */
const LATE_FONT = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';
test('in a Modal or a Drawer, a late font moves the trigger and the open panel follows it', {
  skip: !RUN && 'set DROPDOWN_EDGES=1',
}, async () => {
  const { serve, playwright } = await import('./lib/dropdown-contain.js');
  const { readFileSync } = await import('node:fs');
  const pw = await playwright();
  assert.ok(pw, 'DROPDOWN_EDGES=1 was set and no Playwright could be resolved. Point UI_PLAYWRIGHT at one.');
  assert.ok(existsSync(LATE_FONT), `no font file at ${LATE_FONT} to serve late`);
  const font = readFileSync(LATE_FONT);
  const build = path.join(root, 'storybook-static');
  assert.ok(existsSync(path.join(build, 'index.json')), `no Storybook build at ${build} — run: npm run build-storybook`);
  const browser = await pw.chromium.launch({ executablePath: process.env.UI_CHROME });
  const server = await serve(build, path.join(build, 'iframe.html'));
  const read = () => {
    const dd = document.querySelector('.ui-dropdown');
    const t = dd.querySelector('[data-dropdown-trigger]').getBoundingClientRect();
    const panel = dd.querySelector('.ui-dropdown__panel');
    const p = panel.getBoundingClientRect();
    return { fonts: document.fonts.status, side: panel.getAttribute('data-dd-lifted'), top: t.top, bottom: t.bottom, panelTop: p.top, panelBottom: p.bottom };
  };
  try {
    const findings = [];
    for (const stage of FLOAT_STAGES) {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, timezoneId: 'UTC' });
      let release;
      const held = new Promise((resolve) => { release = resolve; });
      const face = (family) => `@font-face { font-family: '${family}'; src: url(https://fonts.gstatic.com/late.ttf); font-display: swap; size-adjust: 120%; ascent-override: 110%; descent-override: 40%; }`;
      await ctx.route('https://fonts.googleapis.com/**', (route) => route.fulfill({ contentType: 'text/css', body: `${face('IBM Plex Sans')}\n${face('Poppins')}` }));
      await ctx.route('https://fonts.gstatic.com/**', async (route) => { await held; await route.fulfill({ contentType: 'font/ttf', body: font }); });
      const page = await ctx.newPage();
      await page.goto(`http://127.0.0.1:${server.port}/iframe.html?id=${FLOAT_STORY}&viewMode=story&globals=theme:light&args=stage:${stage};before:4;after:2;rows:12;find:!true`, { waitUntil: 'commit' });
      await page.waitForFunction((id) => window.__STORYBOOK_PREVIEW__?.currentRender?.phase === 'finished'
        && window.__STORYBOOK_PREVIEW__.currentRender.id === id, FLOAT_STORY);
      await page.locator('.ui-dropdown [data-dropdown-trigger]').click();
      await settle(page, true);
      const before = await page.evaluate(read);
      if (before.fonts !== 'loading') findings.push(`${stage}: the font was ${before.fonts} before the release, so it was not late`);
      release();
      await page.waitForFunction(() => document.fonts.status === 'loaded' && [...document.fonts].some((f) => f.status === 'loaded'));
      await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      const after = await page.evaluate(read);
      await ctx.close();
      if (Math.abs(after.bottom - before.bottom) < 2) findings.push(`${stage}: the late font moved the trigger ${after.bottom - before.bottom}px, so the case proves nothing`);
      const off = after.side === 'up' ? after.top - 9 - after.panelBottom : after.panelTop - after.bottom - 9;
      if (Math.abs(off) > 1) findings.push(`${stage}: the trigger moved ${Math.round(after.bottom - before.bottom)}px and the ${after.side} panel is ${Math.round(off)}px off its place`);
      process.stdout.write(`late font ${stage}: trigger moved ${Math.round(after.bottom - before.bottom)}px, panel ${after.side} ${Math.round(off)}px off\n`);
    }
    assert.deepEqual(findings, []);
  } finally {
    await browser.close();
    server.proc.kill();
  }
});

/* Rule: a DatePicker near the end of a Drawer body opens its calendar over the body and its
 * footer, as a dropdown panel does, and the calendar shows in full inside the view. After each
 * key and click the trigger stays under the pointer, the focus stays in the open calendar or
 * its trigger, Escape closes it and gives the focus back to the trigger, no fixed element moves
 * by more than 1px, no box scrolls, the cumulative layout shift stays under 0.1 and the page
 * does not scroll sideways. On a phone the calendar is a sheet, and the same walk holds in the
 * sheet. #1006
 *
 * Off unless DROPDOWN_EDGES=1, as the walks above are, and it needs web-vitals too.
 *
 * It opens react-date-picker--in-drawer with 16 fields before the picker, so the body scrolls
 * and the field ends the body at every size, at the ten window sizes and on the six devices of
 * the walk above, once with the month grid and once with the day grid. An open popover must be
 * lifted, inside the view, on top at the middle of its four edges, clear of its trigger and with
 * no part of the grid scrolled out of it. At 844×390 neither side of the trigger has room for the
 * day grid, so that calendar must open as the sheet. A sheet must show the whole calendar too,
 * with no part of its body scrolled out of view. One more run puts the lifted panel back in the
 * body, and one gives the sheet at 844×390 the drawer's own height. The walk must report both.
 *
 * Its limits: one engine, the light theme and the default accent. The month grid is 214px tall
 * and the day grid is about 276px. The layout shift is web-vitals' onCLS, which does not count a
 * shift within 500ms of an input.
 * why: docs/components.md#date-picker
 */
const DP_STORY = 'react-date-picker--in-drawer';

// The state after one action, as FLOAT_READ reads a dropdown, plus where the calendar is.
const DP_READ = () => {
  const dd = document.querySelector('.ui-datepicker');
  const trigger = dd.querySelector('.ui-datepicker__trigger');
  const sheet = document.querySelector('.ui-datepicker__body.is-sheet')?.closest('.ui-drawer') ?? null;
  // A phone draws no popover, and a shut one draws no sheet.
  const panel = sheet?.querySelector('.ui-drawer__panel') ?? dd.querySelector('.ui-datepicker__panel');
  const t = trigger.getBoundingClientRect();
  const p = panel?.getBoundingClientRect() ?? new DOMRect();
  const mine = (e) => dd.contains(e) || !!sheet?.contains(e);
  const all = [...document.querySelectorAll('body *')].filter((e) => !mine(e));
  const el = document.activeElement;
  const doc = document.scrollingElement;
  // The middle of each edge, 4px in: a hit test follows the rounded corners.
  const x = (p.left + p.right) / 2;
  const y = (p.top + p.bottom) / 2;
  const edges = [[x, p.top + 4], [x, p.bottom - 4], [p.left + 4, y], [p.right - 4, y]];
  return {
    open: dd.classList.contains('open'),
    sheet: !!sheet,
    side: sheet ? 'sheet' : panel?.getAttribute('data-dd-lifted'),
    trigger: { x: t.left, top: t.top, bottom: t.bottom },
    panel: { top: p.top, bottom: p.bottom, left: p.left, right: p.right },
    covered: panel ? edges.filter(([x, y]) => !panel.contains(document.elementFromPoint(x, y))).length : 0,
    // A sheet scrolls its body, and a popover scrolls itself.
    cut: sheet ? (b => b.scrollHeight - b.clientHeight)(sheet.querySelector('.ui-drawer__body')) : panel ? panel.scrollHeight - panel.clientHeight : 0,
    focus: mine(el) ? (el === trigger ? 'trigger' : 'calendar') : null,
    fixed: all.filter((e) => getComputedStyle(e).position === 'fixed')
      .map((e) => { const r = e.getBoundingClientRect(); return { name: `${e.tagName.toLowerCase()}.${[...e.classList].join('.')}`, x: r.left, y: r.top }; }),
    scrolled: [...all, doc].filter((e) => e.scrollHeight > e.clientHeight).map((e) => e.scrollTop),
    cls: window.__cls,
    over: doc.scrollWidth - doc.clientWidth,
    view: [innerWidth, innerHeight],
  };
};
const dpSettle = (page, open) => page.waitForFunction((want) => document.querySelector('.ui-datepicker').classList.contains('open') === want
  && document.getAnimations().every((a) => a.playState !== 'running'), open);
const dpPress = (key, open) => [`key: ${key}`, async (page) => { await page.keyboard.press(key); await dpSettle(page, open); }];
const dpHit = (name, locate, open) => [name, async (page, touch) => {
  const at = locate(page);
  await (touch ? at.tap() : at.click());
  await dpSettle(page, open);
}];
// The cell the walk picks: October of the month grid, the 22nd of the day grid.
const DP_PICK = { month: 'Oct', day: /^22$/ };
const dpActions = (mode) => [
  dpHit('click: trigger', (page) => page.locator('.ui-datepicker__trigger'), true),
  dpPress('Tab', true),
  dpPress('ArrowRight', true),
  dpPress('Escape', false),
  dpPress('Enter', true),
  dpHit(`click: ${DP_PICK[mode].source ?? DP_PICK[mode]}`, (page) => page.locator('[data-dp-cell]', { hasText: DP_PICK[mode] }), false),
  dpPress('Enter', true),
  dpPress('Escape', false),
];

async function dpWalk(page, label, touch, mode = 'month') {
  const found = [];
  const sides = [];
  let before = await page.evaluate(DP_READ);
  if (before.fixed.length === 0) found.push(`${label}: no fixed element found to hold still`);
  for (const [name, run] of dpActions(mode)) {
    await run(page, touch);
    const after = await page.evaluate(DP_READ);
    const at = `${label} ${name}`;
    const moved = Math.max(Math.abs(after.trigger.x - before.trigger.x), Math.abs(after.trigger.top - before.trigger.top));
    if (moved > 1) found.push(`${at}: the trigger moved ${Math.round(after.trigger.top - before.trigger.top)}px`);
    for (const f of after.fixed) {
      const was = before.fixed.find((b) => b.name === f.name);
      if (was && Math.max(Math.abs(f.x - was.x), Math.abs(f.y - was.y)) > 1) found.push(`${at}: ${f.name} moved ${Math.round(f.x - was.x)},${Math.round(f.y - was.y)}px`);
    }
    if (after.scrolled.join() !== before.scrolled.join()) found.push(`${at}: a box scrolled from ${before.scrolled} to ${after.scrolled}`);
    if (!(after.cls < 0.1)) found.push(`${at}: the layout shift is ${after.cls}`);
    if (after.over > 0) found.push(`${at}: the page scrolls ${after.over}px sideways`);
    if (after.open) {
      if (!after.focus) found.push(`${at}: the focus left the open calendar`);
      if (!after.side) found.push(`${at}: the calendar opens in the body`);
      if (after.side === 'down' && after.panel.top < after.trigger.bottom) found.push(`${at}: the calendar covers its trigger`);
      if (after.side === 'up' && after.panel.bottom > after.trigger.top) found.push(`${at}: the calendar covers its trigger`);
      if (after.panel.top < 0 || after.panel.bottom > after.view[1] || after.panel.left < 0 || after.panel.right > after.view[0]) found.push(`${at}: the calendar leaves the view`);
      if (after.covered) found.push(`${at}: something covers ${after.covered} edges of the calendar`);
      if (after.cut > 1) found.push(`${at}: the calendar scrolls ${after.cut}px out of view`);
      sides.push(after.side);
    } else if (name === 'key: Escape' && after.focus !== 'trigger') found.push(`${at}: Escape did not give the focus back to the trigger`);
    before = after;
  }
  return { found, sides };
}

// The fault of #1006: the lifted panel back in the body, which cuts it at the footer.
const IN_BODY = `document.addEventListener('DOMContentLoaded', () => {
  const style = document.head.appendChild(document.createElement('style'));
  style.textContent = '.ui-dropdown__panel[data-dd-lifted] { position: absolute !important;'
    + ' top: calc(100% + var(--ui-dropdown-gap)) !important; bottom: auto !important; left: 0 !important; }';
});`;
// The fault of the first sheet at 844×390: the drawer's own height, which cut the day grid.
const SHORT_SHEET = `document.addEventListener('DOMContentLoaded', () => {
  const style = document.head.appendChild(document.createElement('style'));
  style.textContent = '.ui-drawer__panel { height: min(var(--drawer-h), 100vh) !important;'
    + ' min-height: 0 !important; max-height: 100vh !important; }';
});`;

test('a DatePicker near the end of a Drawer opens its calendar in full, over the body and its footer', {
  skip: !RUN && 'set DROPDOWN_EDGES=1',
}, async () => {
  const { serve, playwright } = await import('./lib/dropdown-contain.js');
  const { readFileSync } = await import('node:fs');
  const pw = await playwright();
  assert.ok(pw, 'DROPDOWN_EDGES=1 was set and no Playwright could be resolved. Point UI_PLAYWRIGHT at one.');
  assert.ok(process.env.UI_WEB_VITALS && existsSync(process.env.UI_WEB_VITALS), 'point UI_WEB_VITALS at web-vitals/dist/web-vitals.iife.js');
  const vitals = readFileSync(process.env.UI_WEB_VITALS, 'utf8');
  const build = path.join(root, 'storybook-static');
  assert.ok(existsSync(path.join(build, 'index.json')), `no Storybook build at ${build} — run: npm run build-storybook`);
  const ids = Object.keys(JSON.parse(readFileSync(path.join(build, 'index.json'), 'utf8')).entries);
  assert.ok(ids.includes(DP_STORY), `the Storybook build has no ${DP_STORY}`);

  const subjects = [
    ...FLOAT_SIZES.map(([width, height]) => [`${width}×${height}`, { viewport: { width, height } }]),
    ...FLOAT_DEVICES.map((name) => { assert.ok(pw.devices[name], `Playwright has no device "${name}"`); return [name, pw.devices[name]]; }),
    ...FLOAT_DUO.map(([width, height]) => [`two-screen ${width}×${height}`, { viewport: { width, height }, deviceScaleFactor: 3, hasTouch: true, isMobile: true }]),
  ];
  const browser = await pw.chromium.launch({ executablePath: process.env.UI_CHROME });
  const server = await serve(build, path.join(build, 'iframe.html'));
  const open = async (context, script = '', mode = 'month') => {
    const ctx = await browser.newContext({ ...context, timezoneId: 'UTC' });
    await ctx.addInitScript({ content: `${vitals}\nwindow.__cls = 0; webVitals.onCLS((m) => { window.__cls = m.value; }, { reportAllChanges: true });\n${script}` });
    const page = await ctx.newPage();
    await page.goto(`http://127.0.0.1:${server.port}/iframe.html?id=${DP_STORY}&viewMode=story&globals=theme:light&args=fields:16;mode:${mode}`);
    await page.waitForFunction((id) => window.__STORYBOOK_PREVIEW__?.currentRender?.phase === 'finished'
      && window.__STORYBOOK_PREVIEW__.currentRender.id === id, DP_STORY);
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    await dpSettle(page, false);
    // A person scrolls the field into view before they use it: to the end of the body.
    await page.locator('.ui-datepicker__trigger').scrollIntoViewIfNeeded();
    await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running'));
    return { ctx, page };
  };
  try {
    const findings = [];
    const table = [];
    const seen = { month: new Set(), day: new Set() };
    // What each window size wider than the phone step opens, mode by mode.
    const wide = [];
    for (const mode of ['month', 'day']) for (const [label, context] of subjects) {
      const { ctx, page } = await open(context, '', mode);
      const { found, sides } = await dpWalk(page, `${label} ${mode}`, !!context.hasTouch, mode);
      await ctx.close();
      findings.push(...found);
      sides.forEach((s) => seen[mode].add(s));
      const size = FLOAT_SIZES.find(([w, h]) => label === `${w}×${h}`);
      if (size && size[0] > 560) wide.push(`${label} ${mode}: ${[...new Set(sides)].join(' and ')}`);
      table.push(`${label} ${mode}: ${dpActions(mode).length} actions, opens ${[...new Set(sides)].join(' and ') || 'nothing'}, ${found.length ? 'fail' : 'pass'}`);
    }
    process.stdout.write(`${table.join('\n')}\n`);
    assert.equal(table.length, 2 * (FLOAT_SIZES.length + FLOAT_DEVICES.length + FLOAT_DUO.length), 'a size or a device was not measured');
    assert.deepEqual(findings, []);
    // The field ends the body, so a popover opens above it, and a phone opens the sheet.
    assert.deepEqual([...seen.month].sort(), ['sheet', 'up'], `the month calendars opened only ${[...seen.month]}`);
    assert.deepEqual([...seen.day].sort(), ['sheet', 'up'], `the day calendars opened only ${[...seen.day]}`);
    // Above the phone step a calendar opens above the field, unless it fits on neither side:
    // at 844×390 the day grid does not, so it is the sheet. #1006
    const want = ['month', 'day'].flatMap((mode) => FLOAT_SIZES.filter(([w]) => w > 560)
      .map(([w, h]) => `${w}×${h} ${mode}: ${mode === 'day' && h === 390 ? 'sheet' : 'up'}`));
    assert.deepEqual(wide, want);

    // The mutation: a panel left in the body must be caught.
    const { ctx, page } = await open({ viewport: { width: 1280, height: 800 } }, IN_BODY);
    const { found } = await dpWalk(page, 'mutated', false);
    await ctx.close();
    assert.ok(found.some((f) => /covers \d edges|leaves the view/.test(f)), `a panel stayed in the body and the walk found: ${found.join('; ') || 'nothing'}`);
    const short = await open({ viewport: { width: 844, height: 390 } }, SHORT_SHEET, 'day');
    const cut = await dpWalk(short.page, 'mutated sheet', false, 'day');
    await short.ctx.close();
    assert.ok(cut.found.some((f) => /scrolls \d+px out of view/.test(f)), `a short sheet cut the calendar and the walk found: ${cut.found.join('; ') || 'nothing'}`);
  } finally {
    await browser.close();
    server.proc.kill();
  }
});

/* Rule: the menu panel parts keep the keys in the open panel. Retry and a head action
 * remove themselves, and the focus then goes to the first row, never to the page. #970
 *
 * Off unless DROPDOWN_EDGES=1, and it needs web-vitals, as the walk above does.
 *
 * It opens each parts story below in the light theme at each of the ten window sizes and on
 * the six devices above, and walks its keys, clicks and taps. After each step the focus is
 * in the open dropdown, or on the trigger after Escape, the step's own focus holds, the
 * trigger and every fixed element move at most 1px, the layout shift stays under 0.1 and
 * the page does not scroll sideways. One more run of each story takes the focus off the
 * panel after Retry or a head action, as the panel left it before #970, and the walk must
 * report it.
 *
 * Its limits: one engine, the light theme and the default accent. A story places its
 * panel in the page, not in a Modal or a Drawer, which the walk above measures.
 * why: docs/components.md#dropdown
 */
// The step's focus: `row` is a menu row, `head` is a head action, and `trigger` is the trigger.
const PART_READ = () => {
  const dd = document.querySelector('.ui-dropdown');
  const trigger = dd.querySelector('[data-dropdown-trigger]');
  const el = document.activeElement;
  const t = trigger.getBoundingClientRect();
  const doc = document.scrollingElement;
  return {
    open: dd.classList.contains('open'),
    // A row with parts takes the focus on its title link or on one of its buttons.
    focus: !dd.contains(el) ? null : el === trigger ? 'trigger' : el.closest('.ui-dropdown__item') ? 'row'
      : el.closest('.ui-dropdown__head') ? 'head' : 'panel',
    trigger: { x: t.left, y: t.top },
    // An empty fixed element, such as the toast stack before its first toast, has no place yet.
    fixed: [...document.querySelectorAll('body *')].filter((e) => !dd.contains(e) && getComputedStyle(e).position === 'fixed'
      && e.getBoundingClientRect().height > 0)
      .map((e) => { const r = e.getBoundingClientRect(); return { name: `${e.tagName.toLowerCase()}.${[...e.classList].join('.')}`, x: r.left, y: r.top }; }),
    cls: window.__cls,
    over: doc.scrollWidth - doc.clientWidth,
  };
};
const focusing = ([name, run, open], focus) => [name, run, open, focus];
const PART_WALKS = [
  ['react-dropdown--failed-load', [
    hit('click: trigger', (page) => page.locator('.ui-dropdown [data-dropdown-trigger]'), false),
    press('ArrowDown', true),
    focusing(press('Enter', true), 'row'),
    focusing(press('ArrowDown', true), 'row'),
    focusing(press('Escape', false), 'trigger'),
  ]],
  ['react-dropdown--head-actions', [
    hit('click: trigger', (page) => page.locator('.ui-dropdown [data-dropdown-trigger]'), false),
    focusing(press('ArrowDown', true), 'head'),
    focusing(press('Enter', true), 'row'),
    focusing(press('ArrowUp', true), 'head'),
    focusing(hit('tap: Preferences', (page) => page.getByRole('menuitem', { name: 'Preferences' }), true), 'head'),
    focusing(press('Escape', false), 'trigger'),
  ]],
  ['react-dropdown--unread-rows', [
    hit('click: trigger', (page) => page.locator('.ui-dropdown [data-dropdown-trigger]'), false),
    focusing(press('ArrowDown', true), 'head'),
    focusing(press('ArrowDown', true), 'row'),
    focusing(press('ArrowUp', true), 'head'),
    focusing(press('Enter', true), 'row'),
    focusing(press('Escape', false), 'trigger'),
  ]],
  // The showcase bell, the first dropdown on its page, with the kit's head, error and rows.
  // It loads closed, so the entry names that first state.
  ['apps-notifications--top-bar-page', [
    hit('click: trigger', (page) => page.getByRole('button', { name: /^Notifications/ }), true),
    focusing(press('ArrowDown', true), 'head'),
    focusing(press('ArrowDown', true), 'head'),
    focusing(press('ArrowDown', true), 'row'),
    focusing(press('Home', true), 'head'),
    focusing(press('Enter', true), 'row'),
    focusing(press('Escape', false), 'trigger'),
  ], false],
];

// Takes the focus off the panel after Retry or a head action: the page body had it before #970.
const PART_DROPS_FOCUS = `document.addEventListener('click', (e) => {
  if (e.target.closest?.('.ui-dropdown__error, .ui-dropdown__head')) setTimeout(() => document.activeElement?.blur(), 0);
}, true);`;

async function partWalk(page, label, steps, touch) {
  const found = [];
  let before = await page.evaluate(PART_READ);
  for (const [name, run, , focus] of steps) {
    await run(page, touch);
    await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
    const after = await page.evaluate(PART_READ);
    const at = `${label} ${name}`;
    if (Math.max(Math.abs(after.trigger.x - before.trigger.x), Math.abs(after.trigger.y - before.trigger.y)) > 1) found.push(`${at}: the trigger moved`);
    for (const f of after.fixed) {
      const was = before.fixed.find((b) => b.name === f.name);
      if (was && Math.max(Math.abs(f.x - was.x), Math.abs(f.y - was.y)) > 1) found.push(`${at}: ${f.name} moved ${Math.round(f.x - was.x)},${Math.round(f.y - was.y)}px`);
    }
    if (!(after.cls < 0.1)) found.push(`${at}: the layout shift is ${after.cls}`);
    if (after.over > 0) found.push(`${at}: the page scrolls ${after.over}px sideways`);
    if (after.open && !after.focus && name !== 'click: trigger') found.push(`${at}: the focus left the open dropdown`);
    if (focus && after.focus !== focus) found.push(`${at}: the focus is on ${after.focus ?? 'the page'}, not the ${focus}`);
    before = after;
  }
  return found;
}

test('the menu panel parts keep the keys in the open panel at ten sizes and on six devices', {
  skip: !RUN && 'set DROPDOWN_EDGES=1',
}, async () => {
  const { serve, playwright } = await import('./lib/dropdown-contain.js');
  const { readFileSync } = await import('node:fs');
  const pw = await playwright();
  assert.ok(pw, 'DROPDOWN_EDGES=1 was set and no Playwright could be resolved. Point UI_PLAYWRIGHT at one.');
  assert.ok(process.env.UI_WEB_VITALS && existsSync(process.env.UI_WEB_VITALS), 'point UI_WEB_VITALS at web-vitals/dist/web-vitals.iife.js');
  const vitals = readFileSync(process.env.UI_WEB_VITALS, 'utf8');
  const build = path.join(root, 'storybook-static');
  assert.ok(existsSync(path.join(build, 'index.json')), `no Storybook build at ${build} — run: npm run build-storybook`);
  const ids = Object.keys(JSON.parse(readFileSync(path.join(build, 'index.json'), 'utf8')).entries);
  for (const [id] of PART_WALKS) assert.ok(ids.includes(id), `the Storybook build has no ${id}`);
  const subjects = [
    ...FLOAT_SIZES.map(([width, height]) => [`${width}×${height}`, { viewport: { width, height } }]),
    ...FLOAT_DEVICES.map((name) => [name, pw.devices[name]]),
    ...FLOAT_DUO.map(([width, height]) => [`two-screen ${width}×${height}`, { viewport: { width, height }, deviceScaleFactor: 3, hasTouch: true, isMobile: true }]),
  ];
  const browser = await pw.chromium.launch({ executablePath: process.env.UI_CHROME });
  const server = await serve(build, path.join(build, 'iframe.html'));
  const walk = async (context, id, steps, label, script = '', open = true) => {
    const ctx = await browser.newContext({ ...context, timezoneId: 'UTC' });
    await ctx.addInitScript({ content: `${vitals}\nwindow.__cls = 0; webVitals.onCLS((m) => { window.__cls = m.value; }, { reportAllChanges: true });\n${script}` });
    const page = await ctx.newPage();
    await page.goto(`http://127.0.0.1:${server.port}/iframe.html?id=${id}&viewMode=story&globals=theme:light`);
    await page.waitForFunction((story) => window.__STORYBOOK_PREVIEW__?.currentRender?.phase === 'finished'
      && window.__STORYBOOK_PREVIEW__.currentRender.id === story, id);
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    await settle(page, open);
    try { return await partWalk(page, label, steps, !!context.hasTouch); } finally { await ctx.close(); }
  };
  try {
    const findings = [];
    const table = [];
    for (const [label, context] of subjects) {
      for (const [id, steps, open] of PART_WALKS) {
        const found = await walk(context, id, steps, `${label} ${id}`, '', open);
        findings.push(...found);
        table.push(`${label} ${id}: ${steps.length} steps, ${found.length ? 'fail' : 'pass'}`);
      }
    }
    process.stdout.write(`${table.join('\n')}\n`);
    assert.equal(table.length, (FLOAT_SIZES.length + FLOAT_DEVICES.length + FLOAT_DUO.length) * PART_WALKS.length, 'a size or a device was not measured');
    assert.deepEqual(findings, []);
    // The mutation: the focus that falls to the page after Retry or a head action must be caught.
    for (const [id, steps, open] of PART_WALKS) {
      const dropped = await walk({ viewport: { width: 1280, height: 800 } }, id, steps, 'mutated', PART_DROPS_FOCUS, open);
      assert.ok(dropped.some((f) => f.includes('focus left the open dropdown')), `${id}: the focus fell to the page and the walk found: ${dropped.join('; ') || 'nothing'}`);
    }
  } finally {
    await browser.close();
    server.proc.kill();
  }
});

/* Rule: an off trigger keeps its off edge while it is pressed, also when the pointer leaves it
 * while the button is held, and also when a Field marks it invalid. The menu stays shut. No
 * fixed element moves by more than 1px, the layout shift stays under 0.1 and the page does not
 * scroll sideways. #915
 *
 * Off unless DROPDOWN_EDGES=1, and it needs web-vitals, as the walk above does.
 *
 * It opens react-fields--form-row-invalid in both themes at each of the ten window sizes and on
 * the six devices above. On the invalid Owner trigger it sets the native `disabled` or
 * `aria-disabled="true"`, as the default, the ghost and the text trigger. Then the mouse moves
 * over it, presses it, leaves it while held, lets go and presses Escape. After each step the
 * edge must be the edge at rest. One more run adds the invalid press rule without its off
 * twin, as the branch had it at fa8fdb8a, and the walk must report the pink edge.
 *
 * Its limits: one engine and the default accent. The story renders the trigger live, so the
 * walk writes the off state into the page. React writes `disabled` only on a change, so the
 * page keeps it. A touch press cannot leave its target in Playwright, so a touch device is
 * walked with the mouse. The filter chip is not walked: its trigger draws no edge, and a chip
 * goes off only with its fieldset, which src/styles/filter-bar.test.js holds.
 * why: docs/components.md#dropdown
 */
const OFF_STORY = 'react-fields--form-row-invalid';
const OFF_CASES = ['default', 'ghost', 'text'].flatMap((variant) => ['native', 'aria'].map((spelling) => ({ variant, spelling })));
// The invalid press rule as fa8fdb8a shipped it, with no off rule after it.
// The invalid Owner trigger. The invalid date picker in the same row is a dropdown trigger too. #1006
const OFF_TRIGGER = '.ui-field [data-dropdown-trigger][aria-invalid="true"]:not(.ui-datepicker__trigger)';
const PRESS_PINK = '.ui-dropdown__trigger[aria-invalid="true"]:active:not(:focus-visible) { border-color: var(--pink); }';

// Sets one case on the invalid Owner trigger, or takes it away again.
const OFF_SET = ({ variant, spelling, on, trigger }) => {
  const el = document.querySelector(trigger);
  el.classList.toggle(`ui-dropdown__trigger--${variant}`, on && variant !== 'default');
  if (spelling === 'native') el.disabled = on;
  else if (on) el.setAttribute('aria-disabled', 'true');
  else el.removeAttribute('aria-disabled');
};
const OFF_READ = (trigger) => {
  const el = document.querySelector(trigger);
  const doc = document.scrollingElement;
  return {
    edge: getComputedStyle(el).borderTopColor,
    open: !!el.closest('.ui-dropdown.open'),
    fixed: [...document.querySelectorAll('body *')].filter((e) => getComputedStyle(e).position === 'fixed')
      .map((e) => { const r = e.getBoundingClientRect(); return { name: `${e.tagName.toLowerCase()}.${[...e.classList].join('.')}`, x: r.left, y: r.top }; }),
    cls: window.__cls,
    over: doc.scrollWidth - doc.clientWidth,
  };
};

// Walks one case and returns its findings.
async function offWalk(page, label, kase) {
  const found = [];
  await page.evaluate(OFF_SET, { ...kase, on: true, trigger: OFF_TRIGGER });
  const trigger = page.locator(OFF_TRIGGER);
  await trigger.scrollIntoViewIfNeeded();
  await page.mouse.move(1, 1);
  await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running'));
  const rest = await page.evaluate(OFF_READ, OFF_TRIGGER);
  const box = await trigger.boundingBox();
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  const away = box.y + box.height + 40 < page.viewportSize().height ? box.y + box.height + 40 : Math.max(1, box.y - 40);
  const steps = [
    ['hover', () => page.mouse.move(x, y)],
    ['press', () => page.mouse.down()],
    ['leave while held', () => page.mouse.move(x, away, { steps: 4 })],
    ['let go', () => page.mouse.up()],
    ['key: Escape', () => page.keyboard.press('Escape')],
  ];
  for (const [name, run] of steps) {
    await run();
    await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running'));
    const now = await page.evaluate(OFF_READ, OFF_TRIGGER);
    const at = `${label} ${kase.variant} ${kase.spelling} ${name}`;
    if (now.edge !== rest.edge) found.push(`${at}: the edge is ${now.edge}, not the off edge ${rest.edge}`);
    if (now.open) found.push(`${at}: the menu opened`);
    for (const f of now.fixed) {
      const was = rest.fixed.find((b) => b.name === f.name);
      if (was && Math.max(Math.abs(f.x - was.x), Math.abs(f.y - was.y)) > 1) found.push(`${at}: ${f.name} moved`);
    }
    if (!(now.cls < 0.1)) found.push(`${at}: the layout shift is ${now.cls}`);
    if (now.over > 0) found.push(`${at}: the page scrolls ${now.over}px sideways`);
  }
  await page.evaluate(OFF_SET, { ...kase, on: false, trigger: OFF_TRIGGER });
  return found;
}

test('a pressed off trigger keeps its off edge when the pointer leaves it, in both themes', {
  skip: !RUN && 'set DROPDOWN_EDGES=1',
}, async () => {
  const { serve, playwright } = await import('./lib/dropdown-contain.js');
  const { readFileSync } = await import('node:fs');
  const pw = await playwright();
  assert.ok(pw, 'DROPDOWN_EDGES=1 was set and no Playwright could be resolved. Point UI_PLAYWRIGHT at one.');
  assert.ok(process.env.UI_WEB_VITALS && existsSync(process.env.UI_WEB_VITALS), 'point UI_WEB_VITALS at web-vitals/dist/web-vitals.iife.js');
  const vitals = readFileSync(process.env.UI_WEB_VITALS, 'utf8');
  const build = path.join(root, 'storybook-static');
  assert.ok(existsSync(path.join(build, 'index.json')), `no Storybook build at ${build} — run: npm run build-storybook`);
  const ids = Object.keys(JSON.parse(readFileSync(path.join(build, 'index.json'), 'utf8')).entries);
  assert.ok(ids.includes(OFF_STORY), `the Storybook build has no ${OFF_STORY}`);

  const subjects = [
    ...FLOAT_SIZES.map(([width, height]) => [`${width}×${height}`, { viewport: { width, height } }]),
    ...FLOAT_DEVICES.map((name) => { assert.ok(pw.devices[name], `Playwright has no device "${name}"`); return [name, pw.devices[name]]; }),
    ...FLOAT_DUO.map(([width, height]) => [`two-screen ${width}×${height}`, { viewport: { width, height }, deviceScaleFactor: 3, hasTouch: true, isMobile: true }]),
  ];
  const browser = await pw.chromium.launch({ executablePath: process.env.UI_CHROME });
  const server = await serve(build, path.join(build, 'iframe.html'));
  const open = async (context, theme, css) => {
    const ctx = await browser.newContext({ ...context, timezoneId: 'UTC' });
    await ctx.addInitScript({ content: `${vitals}\nwindow.__cls = 0; webVitals.onCLS((m) => { window.__cls = m.value; }, { reportAllChanges: true });` });
    const page = await ctx.newPage();
    await page.goto(`http://127.0.0.1:${server.port}/iframe.html?id=${OFF_STORY}&viewMode=story&globals=theme:${theme}`);
    await page.waitForFunction((id) => window.__STORYBOOK_PREVIEW__?.currentRender?.phase === 'finished'
      && window.__STORYBOOK_PREVIEW__.currentRender.id === id, OFF_STORY);
    if (css) await page.addStyleTag({ content: css });
    return { ctx, page };
  };
  try {
    const findings = [];
    const table = [];
    for (const [label, context] of subjects) {
      for (const theme of ['light', 'dark']) {
        const { ctx, page } = await open(context, theme);
        const found = [];
        for (const kase of OFF_CASES) found.push(...await offWalk(page, `${label} ${theme}`, kase));
        findings.push(...found);
        table.push(`${label} ${theme}: ${OFF_CASES.length} cases, ${found.length ? 'fail' : 'pass'}`);
        await ctx.close();
      }
    }
    process.stdout.write(`${table.join('\n')}\n`);
    assert.equal(table.length, (FLOAT_SIZES.length + FLOAT_DEVICES.length + FLOAT_DUO.length) * 2, 'a size, a device or a theme was not measured');
    assert.deepEqual(findings, []);

    // The mutation: the invalid press rule without its off twin must be caught, default and ghost.
    const { ctx, page } = await open({ viewport: { width: 1280, height: 800 } }, 'light', PRESS_PINK);
    const caught = [];
    for (const kase of OFF_CASES.filter(({ spelling }) => spelling === 'native')) caught.push(...await offWalk(page, 'mutated', kase));
    await ctx.close();
    for (const variant of ['default', 'ghost']) {
      assert.ok(caught.some((f) => f.startsWith(`mutated ${variant} native leave while held: the edge`)), `the walk missed the pink press on the ${variant} trigger: ${caught.join('; ') || 'nothing'}`);
    }
  } finally {
    await browser.close();
    server.proc.kill();
  }
});

/* Rule: an unread row puts its time on the label line, with a description and without one.
 * The time and the dot stand one over the other, so a row that centres its parts would lift
 * the time above a label that has no description under it. #970
 *
 * Off unless DROPDOWN_EDGES=1.
 *
 * It opens react-dropdown--unread-rows at 390×844 and at 1280×800 and measures each unread
 * row: the centre of its time and of its glyph is within 1px of the centre of the label's
 * first line. Then
 * it takes the descriptions out of the rows, cuts each label to its first word, so that it
 * stays on one line, and measures again.
 *
 * Its limits: one engine, the light theme and the default type scale.
 * why: docs/components.md#dropdown
 */
const ASIDE_READ = (label) => [...document.querySelectorAll('.ui-dropdown__item.is-unread')].flatMap((row) => {
  const mid = (r) => r.top + r.height / 2;
  // The label can wrap, so its line is the first line box of its text.
  const words = document.createRange();
  words.selectNodeContents(row.querySelector('.ui-dropdown__label').firstChild);
  const line = mid(words.getClientRects()[0]);
  const name = row.querySelector('.ui-dropdown__label').textContent;
  return [['time', '.ui-dropdown__aside > span:first-child'], ['glyph', '.ui-dropdown__ic']]
    .map(([part, sel]) => [part, mid(row.querySelector(sel).getBoundingClientRect()) - line])
    .filter(([, off]) => Math.abs(off) > 1)
    .map(([part, off]) => `${label} ${name}: the ${part} is ${Math.round(off)}px off the label line`);
});

test('an unread row puts its time on the label line, with a description and without one', {
  skip: !RUN && 'set DROPDOWN_EDGES=1',
}, async () => {
  const { serve, playwright } = await import('./lib/dropdown-contain.js');
  const pw = await playwright();
  assert.ok(pw, 'DROPDOWN_EDGES=1 was set and no Playwright could be resolved. Point UI_PLAYWRIGHT at one.');
  const build = path.join(root, 'storybook-static');
  assert.ok(existsSync(path.join(build, 'index.json')), `no Storybook build at ${build} — run: npm run build-storybook`);
  const browser = await pw.chromium.launch({ executablePath: process.env.UI_CHROME });
  const server = await serve(build, path.join(build, 'iframe.html'));
  try {
    const found = [];
    let rows = 0;
    for (const [width, height] of [[390, 844], [1280, 800]]) {
      const ctx = await browser.newContext({ viewport: { width, height }, timezoneId: 'UTC' });
      const page = await ctx.newPage();
      await page.goto(`http://127.0.0.1:${server.port}/iframe.html?id=react-dropdown--unread-rows&viewMode=story&globals=theme:light`);
      await page.waitForFunction(() => window.__STORYBOOK_PREVIEW__?.currentRender?.phase === 'finished');
      await page.evaluate(() => document.fonts.ready.then(() => undefined));
      await settle(page, true);
      rows += await page.locator('.ui-dropdown__item.is-unread').count();
      found.push(...await page.evaluate(ASIDE_READ, `${width}×${height} with a description`));
      await page.evaluate(() => document.querySelectorAll('.ui-dropdown__item').forEach((row) => {
        row.querySelector('.ui-dropdown__desc')?.remove();
        const words = row.querySelector('.ui-dropdown__label').firstChild;
        words.textContent = words.textContent.split(' ')[0];
      }));
      found.push(...await page.evaluate(ASIDE_READ, `${width}×${height} without a description, on one line`));
      await ctx.close();
    }
    assert.equal(rows, 4, 'the story has no two unread rows at each size');
    assert.deepEqual(found, []);
  } finally {
    await browser.close();
    server.proc.kill();
  }
});
