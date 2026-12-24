import test from 'node:test';
import assert from 'node:assert/strict';
import { env } from 'node:process';

const enabled = Boolean(env.VISUAL_FIXES_URL);
const views = [{ width: 390, height: 844 }, { width: 844, height: 390 }];
const themes = ['light', 'dark'];
const story = (id, theme) => `${env.VISUAL_FIXES_URL}/storybook/iframe.html?id=${id}&viewMode=story&globals=theme:${theme}`;

async function ready(page) {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction(() => !document.body.classList.contains('sb-show-preparing-story'));
}

async function noOverflow(page) {
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'the page scrolls sideways');
}

test('visual repair layouts and dialog input in both phone orientations and themes', {
  skip: !enabled && 'set VISUAL_FIXES_URL to the fresh site build', timeout: 180000,
}, async t => {
  assert.ok(env.UI_CHROME, 'set UI_CHROME to the Chrome headless shell');
  const { chromium } = await import(env.UI_PLAYWRIGHT || 'playwright');
  const browser = await chromium.launch({ executablePath: env.UI_CHROME });
  t.after(() => browser.close());
  for (const viewport of views) for (const theme of themes) {
    await t.test(`${viewport.width}x${viewport.height} ${theme}`, async t => {
      const context = await browser.newContext({ viewport, timezoneId: 'UTC', colorScheme: theme, reducedMotion: 'reduce' });
      t.after(() => context.close());
      const page = await context.newPage();
      await page.goto(env.VISUAL_FIXES_URL);
      await ready(page);
      assert.equal(await page.locator('html').getAttribute('data-theme'), theme);
      const header = await page.locator('.site-topbar').evaluate(el => {
        const box = el.getBoundingClientRect();
        return [...el.querySelectorAll('a,button,.ver')].every(child => {
          const rect = child.getBoundingClientRect();
          return rect.width > 0 && rect.top >= box.top && rect.bottom <= box.bottom && rect.right <= box.right;
        });
      });
      assert.ok(header, 'header content leaves its background or disappears');
      const before = await page.locator('.site-topbar').boundingBox();
      await page.getByRole('button', { name: /Theme:/ }).click();
      assert.equal(await page.locator('html').getAttribute('data-theme'), theme === 'dark' ? 'light' : 'dark');
      const after = await page.locator('.site-topbar').boundingBox();
      assert.ok(Math.abs(before.y - after.y) <= 1 && Math.abs(before.height - after.height) <= 1);
      await page.evaluate(() => scrollTo(0, 500));
      assert.equal(Math.round((await page.locator('.site-topbar').boundingBox()).y), 0);
      await noOverflow(page);
      await page.goto(`${env.VISUAL_FIXES_URL}/changelog/`);
      const gutters = await page.locator('.head.wrap,.log.wrap').evaluateAll(elements => elements.map(el => {
        const style = getComputedStyle(el);
        return [parseFloat(style.paddingLeft), parseFloat(style.paddingRight)];
      }));
      assert.equal(gutters.length, 2);
      for (const [left, right] of gutters) assert.ok(left >= 18 && right >= 18, 'the changelog lost its gutters');
      await noOverflow(page);
      await page.goto(story('react-filterbar--empty', theme));
      await page.getByText('No filters available.', { exact: true }).waitFor();
      await noOverflow(page);
      await page.goto(story('react-pagination--loading', theme));
      await page.locator('.ui-pager[aria-busy="true"]').waitFor();
      assert.match(await page.locator('.ui-pager__status').innerText(), /Loading/);
      await noOverflow(page);
      await page.goto(story('react-date-picker--in-modal', theme));
      await ready(page);
      await page.getByRole('dialog', { name: 'Edit invoice', includeHidden: true }).waitFor({ state: 'attached' });
      if (viewport.width <= 560) {
        const calendar = page.getByRole('dialog', { name: 'Due date', exact: true });
        await calendar.waitFor();
        const visible = await calendar.evaluate(el => {
          const button = el.querySelector('button[aria-selected="true"]') || el.querySelector('button');
          const r = button.getBoundingClientRect();
          return button.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
        });
        assert.ok(visible, 'the parent dialog covers the calendar');
        assert.ok(await calendar.evaluate(el => el.contains(document.activeElement)));
        await page.keyboard.press('Escape');
        await calendar.waitFor({ state: 'detached' });
        const invoice = page.getByRole('dialog', { name: 'Edit invoice' });
        assert.ok(await invoice.evaluate(el => el.contains(document.activeElement)));
        await noOverflow(page);
      }
      await page.keyboard.press('Escape');
      await noOverflow(page);
    });
  }
});
