// The browser half of the reduced-motion first-frame guarantee. The net turns every
// transition OFF under `prefers-reduced-motion: reduce`, so a panel that opens shows its
// final geometry in its first painted frame and a link that takes focus wears its final
// ring from its first frame. `transition-duration: 0.01ms` still started a transition,
// whose first frame painted the old geometry — a panel mid-grow, a link's ring at no
// radius and no padding. The source half is stories/reduced-motion.test.js, which reads
// the net and every script that waits on an end event; the per-waiter unit tests live in
// react/src and src/.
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
// The Modal Playground opens on load: its scrim fades and its panel rises 8px over
// --dur-med, which the reduced-motion net turns into one step.
const PANEL_STORY = 'react-modal--playground';
// The Modal CollapsedForm opens onto a bare text link, the first thing in the body. The
// dialog focuses it, and `a:not([class]):focus-visible` gives it a corner radius and
// inline padding — the ring that a 0.01ms transition would start at 0.
const RING_STORY = 'react-modal--collapsed-form';

const touch = { hasTouch: true, isMobile: true, deviceScaleFactor: 3 };
const SIZES = [
  ['phone', { viewport: { width: 390, height: 844 }, ...touch }],
  ['small phone', { viewport: { width: 360, height: 800 }, ...touch }],
];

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
  // document, not document.documentElement: the init script runs before the page has
  // an html element, and observing a missing root throws and stops the capture.
  mo.observe(document, { subtree: true, attributes: true, attributeFilter: ['class'] });
  grabPanel();
  const realFocus = HTMLElement.prototype.focus;
  HTMLElement.prototype.focus = function (...args) {
    const result = realFocus.apply(this, args);
    if (!window.__rm.ring && this.matches && this.matches('a:not([class])')) {
      const cs = getComputedStyle(this);
      window.__rm.ring = { radius: cs.borderRadius, paddingInline: cs.paddingInlineStart, visible: this.matches(':focus-visible') };
    }
    return result;
  };
})()`;

/** Read the panel's painted state and the link's ring in one round trip. */
const readPanel = () => {
  const scrim = document.querySelector('.rx-scrim.is-open');
  const modal = document.querySelector('.rx-modal');
  return scrim && modal ? {
    opacity: Number(getComputedStyle(scrim).opacity),
    transform: getComputedStyle(modal).transform,
  } : null;
};
const readRing = () => {
  const link = document.querySelector('.rx-modal a:not([class])');
  if (!link) return null;
  const cs = getComputedStyle(link);
  return { radius: cs.borderRadius, paddingInline: cs.paddingInlineStart, visible: link.matches(':focus-visible') };
};

let pw = null;
try { pw = await import(env.UI_PLAYWRIGHT || 'playwright'); } catch { pw = null; }

test('a panel and a focused link show their final state in the first frame under reduced motion',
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
        // The panel: the Modal Playground opens on load and its scrim fades in.
        await page.goto(`http://127.0.0.1:${port}/iframe.html?id=${PANEL_STORY}&viewMode=story`, { waitUntil: 'load' });
        await page.locator('.rx-scrim.is-open').waitFor();
        const firstPanel = await page.evaluate(() => window.__rm.panel);
        const restPanel = await page.evaluate(`new Promise((resolve) => setTimeout(() => resolve((${readPanel})()), 500))`);
        assert.ok(firstPanel, `${name}: the panel's first frame was not captured`);
        assert.ok(restPanel, `${name}: the panel never settled open`);
        assert.equal(restPanel.opacity, 1, `${name}: the scrim never faded in`);
        assert.equal(firstPanel.opacity, restPanel.opacity,
          `${name}: the scrim's first frame is opacity ${firstPanel.opacity}, not the settled ${restPanel.opacity}`);
        assert.equal(firstPanel.transform, restPanel.transform,
          `${name}: the panel's first frame transform ${firstPanel.transform} is not its settled ${restPanel.transform}`);

        // The ring: the CollapsedForm opens onto a text link and focuses it. Its ring is
        // the corner radius and the inline padding the focus adds, not the outline.
        await page.goto(`http://127.0.0.1:${port}/iframe.html?id=${RING_STORY}&viewMode=story`, { waitUntil: 'load' });
        await page.locator('.rx-modal a:not([class])').waitFor();
        await page.locator('.rx-modal.is-open, .rx-modal').waitFor();
        const firstRing = await page.evaluate(() => window.__rm.ring);
        const restRing = await page.evaluate(`new Promise((resolve) => setTimeout(() => resolve((${readRing})()), 500))`);
        assert.ok(firstRing && restRing, `${name}: the link's ring was not captured`);
        assert.equal(restRing.visible, true, `${name}: the link never took focus`);
        assert.notEqual(restRing.radius, '0px', `${name}: the link never wore the kit ring radius`);
        assert.notEqual(restRing.paddingInline, '0px', `${name}: the link never wore the kit ring padding`);
        assert.equal(firstRing.radius, restRing.radius,
          `${name}: the ring's first frame radius ${firstRing.radius} is not the settled ${restRing.radius}`);
        assert.equal(firstRing.paddingInline, restRing.paddingInline,
          `${name}: the ring's first frame padding ${firstRing.paddingInline} is not the settled ${restRing.paddingInline}`);
        await ctx.close();
      }
    } finally {
      await browser?.close();
      serve.kill();
    }
  });
