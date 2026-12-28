// Rule: a kit Dropdown trigger shows the mark of the chosen person and passes axe
// label-in-name. The initials are paint, not text, so axe reads the value alone and
// the name holds it. The JSDOM axe suite has no styles, so it cannot see the paint;
// this browser walk holds the real render in both themes.
//
// why: docs/components/content-and-status.md#avatar
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createReadStream, existsSync } from 'node:fs';
import { stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import path from 'node:path';
import { env } from 'node:process';
import { createRequire } from 'node:module';
import test from 'node:test';

const axePath = createRequire(import.meta.url).resolve('axe-core/axe.min.js');
const mode = env.DROPDOWN_AXE;
const root = path.resolve('storybook-static');
const STORIES = [
  ['react-dropdown--person-picker-chosen', 'Owner', false],
  ['react-dropdown--person-picker-failed-photo', 'Owner', false],
  ['react-dropdown-width--option-width', 'Category', true],
];
const touch = { hasTouch: true, isMobile: true, deviceScaleFactor: 3 };
const SIZES = [
  ['phone', { viewport: { width: 390, height: 844 }, ...touch }],
  ['phone landscape', { viewport: { width: 844, height: 390 }, ...touch }],
  ['tablet', { viewport: { width: 820, height: 1180 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }],
  ['laptop', { viewport: { width: 1280, height: 800 } }],
  ['large screen', { viewport: { width: 1920, height: 1080 } }],
  ['small phone', { viewport: { width: 360, height: 800 }, ...touch }],
  ['iPhone Duo outer screen', { viewport: { width: 466, height: 678 }, ...touch }],
  ['iPhone Duo inner screen', { viewport: { width: 890, height: 626 }, ...touch }],
  ['foldable inner screen', { viewport: { width: 984, height: 1016 }, ...touch }],
  ['laptop 1536', { viewport: { width: 1536, height: 864 } }],
  ['big screen', { viewport: { width: 2560, height: 1440 } }],
];
const DEVICES = ['iPad Pro 11', 'iPad Pro 11 landscape', 'Galaxy Z Fold 7', 'Galaxy Z Fold 7 Cover', 'Galaxy Z Flip 7', 'Galaxy Z Flip 7 Cover'];
const mime = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.woff2': 'font/woff2' };

const matrix = (pw) => (mode === 'phone'
  ? SIZES.slice(0, 2)
  : [...SIZES, ...DEVICES.map((name) => [name, pw.devices[name]])]);

async function serve() {
  const server = createServer(async (req, res) => {
    const file = path.resolve(root, `.${new URL(req.url, 'http://localhost').pathname}`);
    if (!file.startsWith(`${root}/`)) return res.writeHead(403).end();
    const info = await stat(file).catch(() => null);
    if (!info?.isFile()) return res.writeHead(404).end();
    res.setHeader('content-type', mime[path.extname(file)] ?? 'application/octet-stream');
    createReadStream(file).pipe(res);
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  return server;
}

const AXE_OPTS = {
  runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] },
  resultTypes: ['violations'],
  rules: { 'color-contrast': { enabled: false } },
};

async function check(page, name) {
  await page.waitForFunction(() => window.axe && !window.axe._running);
  const violations = await page.evaluate(async (opts) => {
    const { violations } = await window.axe.run('.ui-dropdown', opts);
    return violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
  }, AXE_OPTS);
  assert.deepEqual(violations, [], `${name}: the dropdown with its panel open fails axe`);
}

let pw = null;
try { pw = await import(env.UI_PLAYWRIGHT || 'playwright'); } catch { pw = null; }

test('a dropdown with its panel open passes axe in both themes',
  { skip: !mode && 'set DROPDOWN_AXE=1, or DROPDOWN_AXE=phone' },
  async () => {
    assert.ok(pw, 'no Playwright could be resolved: point UI_PLAYWRIGHT at its index.mjs');
    assert.ok(existsSync(path.join(root, 'iframe.html')), 'storybook-static is not built: run `npm run build-storybook`');
    const server = await serve();
    const port = typeof server.address() === 'object' ? server.address().port : server.address();
    let browser = null;
    let walked = 0;
    try {
      browser = await pw.chromium.launch({ executablePath: env.UI_CHROME });
      for (const theme of ['light', 'dark']) {
        for (const [story, trigger, click] of STORIES) {
          for (const [device, options] of matrix(pw)) {
            assert.ok(options, `${device}: Playwright has no such device`);
            const ctx = await browser.newContext({ ...options, timezoneId: 'UTC' });
            const page = await ctx.newPage();
            try {
              // Why: the a11y addon runs its own axe on the same window.axe, and a second run at once throws.
              await page.goto(`http://127.0.0.1:${port}/iframe.html?id=${story}&viewMode=story&globals=theme:${theme};a11y.manual:!true`, { waitUntil: 'load' });
              if (click) await page.getByRole('button', { name: trigger }).click();
              await page.getByRole('button', { name: trigger, expanded: true }).waitFor();
              await page.addScriptTag({ path: axePath });
              await check(page, `${story}, ${theme}, ${device}`);
              walked += 1;
            } finally {
              await ctx.close();
            }
          }
        }
      }
    } finally {
      await browser?.close();
      server.close();
    }
    assert.equal(walked, STORIES.length * 2 * matrix(pw).length, 'a device was not walked');
  });
