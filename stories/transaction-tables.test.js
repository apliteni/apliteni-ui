import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createReadStream } from 'node:fs';
import { mkdir, readFile, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import path from 'node:path';
import { env } from 'node:process';
import { createRequire } from 'node:module';
import test from 'node:test';

const axe = createRequire(import.meta.url).resolve('axe-core/axe.min.js');
const mode = env.TRANSACTION_TABLES;
const root = path.resolve('storybook-static');
const prefix = 'transaction-tables--';
const touch = { hasTouch: true, isMobile: true, deviceScaleFactor: 3 };
const sizes = [
  [390, 844, touch], [844, 390, touch], [820, 1180, touch], [1180, 820, touch],
  [1280, 800], [1920, 1080], [360, 800, touch], [466, 678, touch], [890, 626, touch],
  [984, 1016, touch], [1536, 864], [2560, 1440],
];
const folds = ['Galaxy Z Fold 7', 'Galaxy Z Fold 7 Cover', 'Galaxy Z Flip 7', 'Galaxy Z Flip 7 Cover'];
const capture = new Set(['390x844', '844x390', '820x1180', '1280x800', '1920x1080', '360x800',
  '466x678', '984x1016', '1536x864', '2560x1440']);
const mime = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.woff2': 'font/woff2' };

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

async function setup(page, address, story, name) {
  await page.goto(`${address}/iframe.html?id=${prefix}${story}&viewMode=story&globals=theme:light`);
  await page.getByRole('heading', { name: 'Transactions', level: 1 }).waitFor();
  await page.evaluate(() => document.fonts.ready);
  await page.addScriptTag({ path: env.UI_WEB_VITALS });
  await page.evaluate(() => {
    window.webVitals.onCLS(({ value }) => { window.tableCLS = value; }, { reportAllChanges: true });
    window.tableFixed = new Map(Array.from(document.querySelectorAll('body *')).flatMap((element) => {
      const style = getComputedStyle(element);
      const rect = element.getBoundingClientRect();
      if (style.position !== 'fixed' || !rect.width || !rect.height) return [];
      return [[element, [rect.x, rect.y]]];
    }));
  });
  await checkLayout(page);
  await page.addScriptTag({ content: `${await readFile(axe, 'utf8')}\nwindow.tableAxe = window.axe;` });
  await checkAxe(page);
  if (env.TABLE_CAPTURES && capture.has(name)) {
    await page.screenshot({ path: path.join(env.TABLE_CAPTURES, `${story}-${name}.png`), fullPage: true });
  }
}

async function checkAxe(page) {
  await page.waitForFunction(() => Array.from(document.querySelectorAll('.ui-chart__scroll')).every(
    (box) => box.scrollWidth <= box.clientWidth || box.tabIndex === 0,
  ));
  const violations = await page.evaluate(async () => {
    const { violations } = await window.tableAxe.run('main', { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] });
    return violations.map(({ id, nodes }) => [id, nodes.map(({ target }) => target)]);
  });
  assert.deepEqual(violations, []);
}

async function checkLayout(page) {
  const metrics = await page.evaluate(() => {
    const root = document.documentElement;
    const fixedShift = Array.from(window.tableFixed, ([element, [x, y]]) => {
      const rect = element.getBoundingClientRect();
      return Math.max(Math.abs(x - rect.x), Math.abs(y - rect.y));
    });
    return { overflow: root.scrollWidth - root.clientWidth, cls: window.tableCLS ?? 0, fixedShift: Math.max(0, ...fixedShift) };
  });
  assert.ok(metrics.overflow <= 0, 'horizontal page overflow');
  assert.ok(metrics.cls < 0.1, `CLS ${metrics.cls}`);
  assert.ok(metrics.fixedShift <= 1, `fixed shift ${metrics.fixedShift}px`);
}

async function inside(part) {
  assert.ok(await part.evaluate((element) => element.contains(document.activeElement)), 'focus left the open part');
}

async function totals(page) {
  const chart = page.getByRole('img', { name: 'Transactions by week', exact: true });
  const bar = await page.locator('main .ui-toolbar').boundingBox();
  const table = page.getByRole('table', { name: 'Transactions', exact: true });
  const card = await table.locator('xpath=ancestor::div[contains(@class,"ui-card")]').boundingBox();
  const plot = await page.locator('.ui-chart__plot').boundingBox();
  const ranks = await page.locator('.ui-stat__value').evaluateAll((values) => [...new Set(values.map((el) => getComputedStyle(el).fontSize))]);
  assert.ok(plot.width >= 560);
  assert.equal(card.y - bar.y - bar.height, 8);
  assert.equal(ranks.length, 1);
  const keys = page.locator('.ui-chart__legend li');
  assert.deepEqual(await keys.allTextContents(), ['Net change €2,515', 'Money in €3,325', 'Money out -€810']);
  const search = page.getByRole('searchbox', { name: 'Search transactions' });
  await search.pressSequentially('Alder');
  assert.deepEqual(await keys.allTextContents(), ['Net change €920', 'Money in €920', 'Money out €0']);
  await checkLayout(page);
  await search.press('ControlOrMeta+a');
  await search.pressSequentially('Unlisted name');
  await page.getByText('No transactions match').waitFor();
  await checkLayout(page);
  await search.press('ControlOrMeta+a');
  await search.press('Backspace');
  const opener = page.getByRole('button', { name: 'Customize' });
  await opener.press('ArrowDown');
  const list = page.getByRole('menu', { name: 'Customize' });
  await checkAxe(page);
  for (const group of ['Lines', 'Totals']) {
    for (const label of ['Net change', 'Money in', 'Money out']) {
      const option = list.getByRole('group', { name: group }).getByRole('menuitemcheckbox', { name: label });
      await option.click();
      assert.equal(await option.getAttribute('aria-checked'), 'false');
      await inside(list);
      await checkLayout(page);
    }
    if (group === 'Lines') {
      assert.equal(await chart.count(), 0);
      assert.equal(await page.locator('.ui-stats').count(), 1);
    }
  }
  assert.equal(await chart.count(), 0);
  assert.equal(await page.locator('.ui-stats').count(), 0);
  await page.keyboard.press('Escape');
  assert.equal(await opener.getAttribute('aria-expanded'), 'false');
  await inside(opener);
  await checkLayout(page);
}

async function categories(page) {
  const row = page.getByRole('row', { name: /Birch Paper/ });
  const apply = row.getByRole('button', { name: 'Apply Supplies' });
  const dismiss = row.getByRole('button', { name: 'Dismiss Supplies' });
  const alignment = await apply.evaluate((button) => {
    const line = button.closest('tr').cells[0];
    const y = button.offsetHeight / 2 + button.getBoundingClientRect().top;
    const text = document.createRange();
    text.selectNodeContents(line);
    const rect = text.getBoundingClientRect();
    return Math.abs(y - rect.y - rect.height / 2);
  });
  assert.ok(alignment <= 2, `check is ${alignment}px from the first line`);
  if (await page.evaluate(() => matchMedia('(hover: hover)').matches)) {
    for (const action of [apply, dismiss]) {
      const paint = () => action.evaluate((el) => getComputedStyle(el).backgroundColor);
      const rest = await paint();
      await action.hover();
      const hover = await paint();
      assert.notEqual(hover, rest);
      await page.mouse.down();
      try {
        assert.notEqual(await paint(), hover);
      } finally {
        await page.mouse.move(0, 0);
        await page.mouse.up();
      }
    }
  }
  await apply.press('Enter');
  const chosen = row.getByRole('button', { name: 'Category for Birch Paper: Supplies' });
  await inside(chosen);
  await checkLayout(page);
  const other = page.getByRole('row', { name: /Elm Freight/ });
  await other.getByRole('button', { name: 'Dismiss Transport' }).click();
  const opener = other.getByRole('button', { name: 'Category for Elm Freight: None' });
  await inside(opener);
  await checkLayout(page);
  await opener.press('ArrowDown');
  const list = page.getByRole('listbox', { name: 'Category for Elm Freight' });
  const scrollable = await list.evaluate((element) => element.scrollHeight > element.clientHeight);
  assert.equal(await list.getAttribute('tabindex'), scrollable ? '0' : null);
  await checkAxe(page);
  await inside(list);
  await page.keyboard.press('End');
  await inside(list);
  await checkLayout(page);
  await page.keyboard.press('Escape');
  await inside(opener);
  assert.equal(await opener.getAttribute('aria-expanded'), 'false');
  await checkLayout(page);
}

const columnLayout = (page) => page.getByRole('table', { name: 'Transactions', exact: true })
  .evaluate((table) => ({
    widths: [...table.querySelectorAll('col')].map((column) => column.style.width),
    identity: table.querySelector('.ui-table__title').getBoundingClientRect().width,
  }));

async function empty(page, preview) {
  const message = page.getByText('Your payments show here', { exact: true });
  assert.equal(await message.count(), 1);
  const rows = page.locator('.rx-table-preview tr');
  assert.equal(await rows.count(), preview ? 4 : 0);
  assert.equal(await page.locator('[aria-busy], [role="status"]').count(), 0);
  if (!preview) return;
  assert.deepEqual(await rows.first().evaluate((el) => el.getAnimations({ subtree: true })
    .map((animation) => [animation.animationName, animation.transitionProperty, animation.effect?.target?.outerHTML])), []);
  assert.equal(await page.getByRole('columnheader').count(), 4);
  assert.equal(await page.getByRole('row').count(), 2);
}

test('transaction table layouts and actions in Chromium', { skip: !mode && 'set TRANSACTION_TABLES=phone or full' }, async (t) => {
  const pw = await import(env.UI_PLAYWRIGHT || 'playwright');
  const browser = await pw.chromium.launch({ executablePath: env.UI_CHROME });
  t.after(() => browser.close());
  const server = await serve();
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const address = `http://127.0.0.1:${server.address().port}`;
  if (env.TABLE_CAPTURES) await mkdir(env.TABLE_CAPTURES, { recursive: true });

  const devices = (mode === 'phone' ? sizes.slice(0, 2) : sizes)
    .map(([width, height, options]) => [`${width}x${height}`, { viewport: { width, height }, ...options }]);
  if (mode === 'full') devices.push(...folds.map((name) => {
    assert.ok(pw.devices[name], `missing device ${name}`);
    return [name, pw.devices[name]];
  }));

  for (const [name, settings] of devices) await t.test(name, async () => {
    const ctx = await browser.newContext({ ...settings, timezoneId: 'UTC', reducedMotion: 'reduce' });
    try {
      const page = await ctx.newPage();
      await setup(page, address, 'totals-with-lines', name);
      const filledLayout = await columnLayout(page);
      await totals(page);
      await setup(page, address, 'suggested-category', name);
      await categories(page);
      for (const [story, preview] of [['still-preview', true], ['empty-message', false]]) {
        await setup(page, address, story, name);
        await empty(page, preview);
        if (preview) {
          const previewLayout = await columnLayout(page);
          assert.deepEqual(previewLayout.widths, filledLayout.widths);
          assert.ok(Math.abs(previewLayout.identity - filledLayout.identity) <= 1,
            `preview identity: ${previewLayout.identity}px, filled: ${filledLayout.identity}px`);
          assert.deepEqual(await page.locator('.rx-table-preview tr').evaluateAll((rows) =>
            rows.map((row) => Number(getComputedStyle(row).opacity))), [1, 0.75, 0.5, 0.25]);
        }
      }
    } finally {
      await ctx.close();
    }
  });
});
