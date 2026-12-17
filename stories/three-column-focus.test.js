// Rule: a ThreeColumnPage on a phone opens its next column from a keyboard row, the first
// column CSS-hides, the browser drops the focused row to the page body, and the page moves
// the focus to the new column's title. It runs only in a real browser on a built Storybook,
// with THREE_COLUMN_FOCUS=1. Its limits: Chromium only, one story, the default accent, a
// phone viewport. The source half, that presses Enter through children(next) with
// defaultDepth={1} and a hidden row, is react/src/ThreeColumnPage.test.tsx.

import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { env } from 'node:process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const built = path.join(root, 'storybook-static');
const STORY = 'react-three-column-page--keyboard-open';

let pw = null;
try { pw = await import(env.UI_PLAYWRIGHT || 'playwright'); } catch { pw = null; }

test('a phone keyboard open moves the focus to the new column\'s title when CSS hides the first column',
  { skip: !env.THREE_COLUMN_FOCUS && 'set THREE_COLUMN_FOCUS=1' },
  async () => {
    assert.ok(pw, 'no Playwright could be resolved: point UI_PLAYWRIGHT at its index.mjs');
    assert.ok(existsSync(path.join(built, 'index.html')), 'storybook-static is not built: run `npm run build-storybook`');
    const index = JSON.parse(readFileSync(path.join(built, 'index.json'), 'utf8'));
    assert.ok(index.entries[STORY], `${STORY} is not in storybook-static/index.json`);
    const serve = spawn(process.execPath, [path.join(root, 'scripts/evidence/serve.mjs'), built], { stdio: ['ignore', 'pipe', 'inherit'] });
    const port = await new Promise((resolve, reject) => {
      serve.stdout.once('data', (d) => resolve(Number(String(d).trim())));
      serve.once('error', reject);
    });
    let browser = null;
    try {
      browser = await pw.chromium.launch({ executablePath: env.UI_CHROME });
      const ctx = await browser.newContext({
        viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 3, timezoneId: 'UTC',
      });
      const page = await ctx.newPage();
      await page.goto(`http://127.0.0.1:${port}/iframe.html?id=${STORY}&viewMode=story&globals=theme:light`, { waitUntil: 'load' });
      const october = page.getByRole('button', { name: 'October' });
      await october.waitFor();
      await october.focus();
      assert.equal(await page.evaluate(() => document.activeElement?.textContent?.trim()), 'October',
        'the October row did not take the focus');
      await page.keyboard.press('Enter');
      await page.getByRole('heading', { name: 'Close' }).waitFor();
      // The first column is display:none, so the browser put the focus on the body and the
      // page moved it to the new column's h2.
      assert.equal(await page.evaluate(() => {
        const el = document.activeElement;
        return el?.tagName === 'H2' ? el.textContent?.trim() : null;
      }), 'Close', 'the focus did not land on the Close heading');
      await ctx.close();
    } finally {
      await browser?.close();
      serve.kill();
    }
  });
