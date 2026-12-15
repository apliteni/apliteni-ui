import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { env } from 'node:process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// The toolbar theme button flips the story between Dark and Light and names the theme that
// the story shows. It runs only in a real browser on a built Storybook, with THEME_TOGGLE=1.
// Its limits: Chromium only, one story, the default accent, a laptop viewport. The source
// half, that preview.js seeds theme in initialGlobals, is react/test/preview-globals.test.js.

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const built = path.join(root, 'storybook-static');
const STORY = 'foundations-sub-themes--overview';

let pw = null;
try { pw = await import(env.UI_PLAYWRIGHT || 'playwright'); } catch { pw = null; }

const storyTheme = (page) => page.frameLocator('#storybook-preview-iframe')
  .locator('html').getAttribute('data-theme');

async function expectTheme(page, theme) {
  const other = theme === 'light' ? 'dark' : 'light';
  const label = theme === 'light' ? 'Light' : 'Dark';
  const button = page.getByRole('button', { name: `Theme: ${label}. Switch to ${other}.` });
  await button.waitFor();
  await page.waitForFunction((name) => [...document.querySelectorAll('button')]
    .some((b) => b.getAttribute('aria-label') === name && !b.disabled), `Theme: ${label}. Switch to ${other}.`,
  { timeout: 10000 }).catch(() => assert.fail(`the ${label} button stays disabled`));
  await page.waitForFunction((want) => {
    const frame = document.querySelector('#storybook-preview-iframe');
    return frame?.contentDocument?.documentElement.getAttribute('data-theme') === want;
  }, theme);
  assert.equal(await storyTheme(page), theme, `the story does not show ${theme}`);
  return button;
}

test('the toolbar theme button flips the story between dark and light and back',
  { skip: !env.THEME_TOGGLE && 'set THEME_TOGGLE=1' },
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
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, timezoneId: 'UTC' });
      const page = await ctx.newPage();
      await page.goto(`http://127.0.0.1:${port}/index.html?path=/story/${STORY}`, { waitUntil: 'load' });
      await (await expectTheme(page, 'dark')).click();
      await (await expectTheme(page, 'light')).click();
      await expectTheme(page, 'dark');
      await ctx.close();
    } finally {
      await browser?.close();
      serve.kill();
    }
  });
