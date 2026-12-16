// The browser half of the reduced-motion first-frame guarantee. The net turns every
// transition OFF under `prefers-reduced-motion: reduce`, so a panel that opens shows its
// final geometry in its first painted frame and a control that takes focus wears its
// final ring from its first frame. `transition-duration: 0.01ms` still started a
// transition, whose first frame painted the old geometry — a panel mid-grow, a ring at
// width 0. The source half is stories/reduced-motion.test.js, which reads the net and
// every script that waits on an end event; the per-waiter unit tests live in react/src.
//
// why: docs/foundations.md#motion
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { env } from 'node:process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const built = path.join(root, 'storybook-static');
const mode = env.REDUCED_MOTION;
// The modal opens on load: its scrim fades and its panel rises 8px over --dur-med,
// which the reduced-motion net turns into one step. The body's first control is the
// field, which the dialog focuses on open and which wears the kit ring.
const STORY = 'react-modal--playground';

const touch = { hasTouch: true, isMobile: true, deviceScaleFactor: 3 };
const SIZES = [
  ['phone', { viewport: { width: 390, height: 844 }, ...touch }],
  ['small phone', { viewport: { width: 360, height: 800 }, ...touch }],
];

/** Read the panel's painted state and the focused field's ring in one round trip. */
const read = () => {
  const scrim = document.querySelector('.rx-scrim');
  const modal = document.querySelector('.rx-modal');
  const field = document.querySelector('.ui-input');
  return {
    panel: scrim && modal ? {
      opacity: Number(getComputedStyle(scrim).opacity),
      transform: getComputedStyle(modal).transform,
    } : null,
    ring: field ? {
      width: getComputedStyle(field).outlineWidth,
      offset: getComputedStyle(field).outlineOffset,
    } : null,
  };
};

/* The value painted in the FIRST frame, read synchronously at the moment the state
 * lands: the class change for the panel, the focus call for the ring. A transition
 * that just started reports its from-value there; `transition: none` reports the
 * final value, so the two reads agree only under the fix. */
const CAPTURE = `(() => {
  window.__rm = { panel: null, ring: null };
  const panel = () => {
    const scrim = document.querySelector('.rx-scrim.is-open');
    const modal = document.querySelector('.rx-modal');
    if (!scrim || !modal) return null;
    return { opacity: Number(getComputedStyle(scrim).opacity), transform: getComputedStyle(modal).transform };
  };
  const grabPanel = () => {
    if (window.__rm.panel) return;
    const v = panel();
    if (v) { window.__rm.panel = v; mo.disconnect(); }
  };
  const mo = new MutationObserver(grabPanel);
  mo.observe(document.documentElement, { subtree: true, attributes: true, attributeFilter: ['class'] });
  grabPanel();
  const realFocus = HTMLElement.prototype.focus;
  HTMLElement.prototype.focus = function (...args) {
    const result = realFocus.apply(this, args);
    if (!window.__rm.ring && this.classList && this.classList.contains('ui-input')) {
      const cs = getComputedStyle(this);
      window.__rm.ring = { width: cs.outlineWidth, offset: cs.outlineOffset };
    }
    return result;
  };
})()`;

const settled = (page) => page.evaluate(`new Promise((resolve) => setTimeout(() => resolve((${read})()), 500))`);

let pw = null;
try { pw = await import(env.UI_PLAYWRIGHT || 'playwright'); } catch { pw = null; }

test('a panel and a focus ring show their final state in the first frame under reduced motion',
  { skip: !mode && 'set REDUCED_MOTION=1, or REDUCED_MOTION=phone' },
  async () => {
    assert.ok(pw, 'no Playwright could be resolved: point UI_PLAYWRIGHT at its index.mjs');
    assert.ok(existsSync(path.join(built, 'iframe.html')), 'storybook-static is not built: run `npm run build-storybook`');
    const serve = spawn(process.execPath, [path.join(root, 'scripts/evidence/serve.mjs'), built], { stdio: ['ignore', 'pipe', 'inherit'] });
    const port = await new Promise((resolve, reject) => {
      serve.stdout.once('data', (d) => resolve(Number(String(d).trim())));
      serve.once('error', reject);
    });
    let browser = null;
    try {
      browser = await pw.chromium.launch({ executablePath: env.UI_CHROME });
      const sizes = mode === 'phone' ? SIZES.slice(0, 1) : SIZES;
      for (const [name, options] of sizes) {
        const ctx = await browser.newContext({ ...options, reducedMotion: 'reduce', timezoneId: 'UTC' });
        const page = await ctx.newPage();
        await page.addInitScript({ content: CAPTURE });
        await page.goto(`http://127.0.0.1:${port}/iframe.html?id=${STORY}&viewMode=story&globals=theme:light`, { waitUntil: 'load' });
        await page.locator('.rx-scrim.is-open').waitFor();
        await page.locator('.ui-input').waitFor();
        const first = await page.evaluate(() => window.__rm);
        const rest = await settled(page);
        assert.ok(first.panel, `${name}: the panel's first frame was not captured`);
        assert.ok(rest.panel, `${name}: the panel never settled open`);
        assert.equal(rest.panel.opacity, 1, `${name}: the scrim never faded in`);
        assert.equal(first.panel.opacity, rest.panel.opacity,
          `${name}: the scrim's first frame is opacity ${first.panel.opacity}, not the settled ${rest.panel.opacity}`);
        assert.equal(first.panel.transform, rest.panel.transform,
          `${name}: the panel's first frame transform ${first.panel.transform} is not its settled ${rest.panel.transform}`);
        assert.ok(first.ring && rest.ring, `${name}: the field's focus ring was not captured`);
        assert.equal(rest.ring.width, '1px', `${name}: the field never wore the kit ring`);
        assert.equal(first.ring.width, rest.ring.width,
          `${name}: the ring's first frame is ${first.ring.width} wide, not the settled ${rest.ring.width}`);
        assert.equal(first.ring.offset, rest.ring.offset,
          `${name}: the ring's first frame offset ${first.ring.offset} is not the settled ${rest.ring.offset}`);
        await ctx.close();
      }
    } finally {
      await browser?.close();
      serve.kill();
    }
  });
