// Rule: a cut row with parts (a label link plus actions or Archive) wraps its label and
// description to the row width when the keyboard focus lands on the label link. The wrap rule
// reads the focus through the row, so the inner .ui-dropdown__open link also wraps it (#1238).
//
// Limits: the walk needs storybook-static and a real browser, so it is gated by DROPDOWN_ROW_PARTS.
// CI skips it, because Playwright is not a dependency. The row must be cut at rest, or the wrap
// changes nothing; the walk asserts the cut first.
//
// why: docs/components/actions.md#dropdown
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createReadStream, existsSync } from 'node:fs';
import { stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import path from 'node:path';
import { env } from 'node:process';
import test from 'node:test';

const mode = env.DROPDOWN_ROW_PARTS;
const root = path.resolve('storybook-static');
const STORY = 'react-dropdown--row-parts';
const touch = { hasTouch: true, isMobile: true, deviceScaleFactor: 3 };
const SIZES = [
  ['phone', { viewport: { width: 390, height: 844 }, ...touch }],
  ['phone landscape', { viewport: { width: 844, height: 390 }, ...touch }],
  ['laptop', { viewport: { width: 1280, height: 800 } }],
];
const mime = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.woff2': 'font/woff2' };

const matrix = (pw) => (mode === 'phone' ? SIZES.slice(0, 2) : SIZES);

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

/** The first parts row's label and description, as their wrap state. */
async function rowState(page) {
  return page.evaluate(() => {
    const row = document.querySelector('.ui-dropdown__item.has-parts');
    const style = (el) => ({
      whiteSpace: getComputedStyle(el).whiteSpace,
      overflow: getComputedStyle(el).overflow,
      cut: el.scrollWidth > el.clientWidth + 1,
    });
    return { label: style(row.querySelector('.ui-dropdown__label')), desc: style(row.querySelector('.ui-dropdown__desc')) };
  });
}

let pw = null;
try { pw = await import(env.UI_PLAYWRIGHT || 'playwright'); } catch { pw = null; }

test('a cut row with parts wraps its label and description under keyboard focus',
  { skip: !mode && 'set DROPDOWN_ROW_PARTS=1, or DROPDOWN_ROW_PARTS=phone' },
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
        for (const [device, options] of matrix(pw)) {
          assert.ok(options, `${device}: Playwright has no such device`);
          const ctx = await browser.newContext({ ...options, timezoneId: 'UTC' });
          const page = await ctx.newPage();
          try {
            await page.goto(`http://127.0.0.1:${port}/iframe.html?id=${STORY}&viewMode=story&globals=theme:${theme}`, { waitUntil: 'load' });
            await page.locator('.ui-dropdown__item.has-parts').first().waitFor();
            const atRest = await rowState(page);
            assert.ok(atRest.label.cut || atRest.desc.cut, `${theme}, ${device}: the row is not cut at rest, so the wrap is not exercised`);
            await page.locator('.ui-dropdown__trigger').focus();
            await page.keyboard.press('ArrowDown');
            const focus = await page.evaluate(() => document.activeElement?.className || '');
            assert.match(focus, /ui-dropdown__open/, `${theme}, ${device}: ArrowDown focused ${focus}, not the row's label link`);
            const wrapped = await rowState(page);
            assert.equal(wrapped.label.whiteSpace, 'normal', `${theme}, ${device}: the label does not wrap`);
            assert.equal(wrapped.desc.whiteSpace, 'normal', `${theme}, ${device}: the description does not wrap`);
            assert.equal(wrapped.label.cut, false, `${theme}, ${device}: the label stays cut`);
            assert.equal(wrapped.desc.cut, false, `${theme}, ${device}: the description stays cut`);
            walked += 1;
          } finally {
            await ctx.close();
          }
        }
      }
    } finally {
      await browser?.close();
      server.close();
    }
    assert.equal(walked, 2 * matrix(pw).length, 'a device was not walked');
  });
