import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import path from 'node:path';
import { env } from 'node:process';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const mode = env.FIRST_START;
const build = env.FIRST_START_BUILD ?? fileURLToPath(new URL('../storybook-static', import.meta.url));
const intro = 'apps-first-start';
const guideline = 'guidelines-empty-states--empty-states';
const axe = fileURLToPath(import.meta.resolve('axe-core/axe.min.js'));
const touch = { hasTouch: true, isMobile: true, deviceScaleFactor: 3 };
const sizes = [
  ['phone', 390, 844, touch], ['phone landscape', 844, 390, touch],
  ['tablet', 820, 1180, touch], ['tablet landscape', 1180, 820, touch],
  ['laptop', 1280, 800], ['large screen', 1920, 1080], ['small phone', 360, 800, touch],
  ['iPhone Duo outer', 466, 678, touch], ['foldable inner', 984, 1016, touch],
  ['laptop 1536', 1536, 864], ['big screen', 2560, 1440], ['iPhone Duo inner', 890, 626, touch],
];
const galaxies = ['Galaxy Z Fold 7', 'Galaxy Z Fold 7 Cover', 'Galaxy Z Flip 7', 'Galaxy Z Flip 7 Cover'];
const media = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };

async function serve() {
  const server = createServer(async (req, res) => {
    const name = new URL(req.url, 'http://localhost').pathname;
    try {
      const file = await readFile(path.join(build, name));
      res.writeHead(200, { 'content-type': media[path.extname(name)] ?? 'application/octet-stream' }).end(file);
    } catch {
      res.writeHead(404).end();
    }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  return server;
}

const view = (port, id) => `http://127.0.0.1:${port}/iframe.html?id=${id}&viewMode=story&globals=theme:light`;

function pageState() {
  const fixed = Array.from(document.querySelectorAll('body *')).filter(element =>
    getComputedStyle(element).position === 'fixed' && element.getClientRects().length);
  return {
    overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    cls: window.firstStartCLS,
    fixed: Object.fromEntries(fixed.map(element => {
      const { x, y } = element.getBoundingClientRect();
      return [element.className, [x, y]];
    })),
  };
}

async function checkPage(page, before = { fixed: {} }) {
  const state = await page.evaluate(pageState);
  assert.equal(state.overflow, false, 'The page scrolls sideways.');
  assert.ok(state.cls < 0.1, `Layout shift is ${state.cls}.`);
  for (const [name, position] of Object.entries(state.fixed)) {
    if (!before.fixed[name]) continue;
    assert.ok(position.every((value, index) => Math.abs(value - before.fixed[name][index]) <= 1), name);
  }
  return state;
}

async function checkAccessibility(page, region) {
  const violations = await page.evaluate(async selector => {
    const result = await window.firstStartAxe.run(selector);
    return result.violations.map(({ id, nodes }) => [id, nodes.map(node => node.target)]);
  }, region);
  assert.deepEqual(violations, []);
}

async function checkIntro(page, port, options, variant, keyboard) {
  await page.goto(view(port, `${intro}--${variant}`));
  const main = page.getByRole('main');
  await main.getByRole('heading', { level: 1, name: 'Every payment in one list' }).waitFor();
  await page.evaluate(() => document.fonts.ready);
  const items = main.getByRole('listitem');
  assert.equal(await items.count(), 3);
  assert.equal(await main.locator('svg.ui-illo[aria-hidden="true"]').count(), 1);
  const boxes = await items.evaluateAll(items => items.map(item => item.getBoundingClientRect().toJSON()));
  assert.ok(boxes.every(box => box.width > 0 && box.height > 0));
  if (options.viewport.width <= 720) {
    assert.ok(boxes.every((box, index) => index === 0 || box.top >= boxes[index - 1].bottom));
  } else {
    assert.ok(boxes.every(box => box.top === boxes[0].top));
    assert.ok(boxes.every((box, index) => index === 0 || box.left >= boxes[index - 1].right));
  }

  const action = main.getByRole('link', { name: 'Read import guide' });
  assert.equal(await main.getByRole('link').count(), 1);
  assert.equal(await action.evaluate(el => el.classList.contains('ui-btn--primary')), variant === 'start-button');
  const before = await checkPage(page);
  await checkAccessibility(page, 'main');
  if (keyboard) {
    await page.keyboard.press('Tab');
    assert.ok(await action.evaluate(el => el === document.activeElement && el.matches(':focus-visible')));
    assert.ok(await action.evaluate(el => getComputedStyle(el).outlineStyle !== 'none'));
    await checkPage(page, before);
    await page.keyboard.press('Escape');
    assert.ok(await action.evaluate(el => el === document.activeElement));
    await checkPage(page, before);
    await page.keyboard.press('Enter');
  } else {
    await (options.hasTouch ? action.tap() : action.click());
  }
  const guide = page.getByRole('heading', { level: 1, name: 'Import guide' });
  await guide.waitFor();
  assert.ok(await guide.evaluate(el => el.closest('main') !== null));
  await checkPage(page, before);
  await checkAccessibility(page, 'main');
}

async function checkRule(page, port) {
  await page.goto(view(port, guideline));
  const rule = page.locator('[data-rule="next-action"]');
  const wait = rule.locator('.ui-empty').filter({ hasText: 'No transactions yet' });
  const matches = rule.locator('.ui-empty').filter({ hasText: 'No transactions match' });
  await wait.first().waitFor();
  const [useful, extra] = await Promise.all([
    matches.getByRole('button', { name: 'Clear filters' }).count(),
    wait.getByRole('button', { name: 'Import' }).count(),
  ]);
  assert.equal(await wait.count(), 2);
  assert.equal(useful, 1);
  assert.equal(extra, 1);
  assert.equal(await wait.locator('.ui-empty__actions').count(), 1);
  await checkPage(page);
  await checkAccessibility(page, '[data-rule=next-action]');
}

test('first start and the empty-state rule hold across device widths', { skip: !mode }, async t => {
  const { chromium, devices } = await import(env.UI_PLAYWRIGHT ?? 'playwright');
  const vitals = await readFile(env.UI_WEB_VITALS, 'utf8');
  const axeSource = await readFile(axe, 'utf8');
  const server = await serve();
  t.after(() => server.close());
  const browser = await chromium.launch({ executablePath: env.UI_CHROME });
  t.after(() => browser.close());
  const matrix = sizes.slice(0, mode === 'phone' ? 2 : sizes.length)
    .map(([name, width, height, input]) => [name, { viewport: { width, height }, ...input }]);
  if (mode !== 'phone') {
    for (const name of galaxies) {
      assert.ok(devices[name], `Playwright does not define ${name}.`);
      matrix.push([name, devices[name]]);
    }
  }
  for (const [name, options] of matrix) {
    await t.test(name, async device => {
      const context = await browser.newContext({ ...options, timezoneId: 'UTC', reducedMotion: 'reduce' });
      try {
        await context.addInitScript(`${axeSource}
          window.firstStartAxe = window.axe;
          delete window.axe;
          ${vitals}
          window.firstStartCLS = 0;
          webVitals.onCLS(metric => { window.firstStartCLS = metric.value; }, { reportAllChanges: true });`);
        const page = await context.newPage();
        page.setDefaultTimeout(5000);
        const port = server.address().port;
        await device.test('link and button open the guide', async () => {
          await checkIntro(page, port, options, 'start-link', true);
          await checkIntro(page, port, options, 'start-button', false);
        });
        await device.test('rule shows when to omit the action', () => checkRule(page, port));
      } finally {
        await context.close();
      }
    });
  }
});
