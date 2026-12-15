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
    window.tableFixed = new Map();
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
    return violations.map(({ id, nodes }) => [id, nodes.map(({ target, html }) => [target, html])]);
  });
  assert.deepEqual(violations, []);
}

async function checkLayout(page) {
  const metrics = await page.evaluate(() => {
    const root = document.documentElement;
    let fixedShift = 0;
    for (const element of document.querySelectorAll('body *')) {
      const style = getComputedStyle(element);
      if (style.position !== 'fixed' || style.visibility !== 'visible') continue;
      const rect = element.getBoundingClientRect();
      if (!rect.width || !rect.height) continue;
      const [x, y] = window.tableFixed.get(element) ?? [rect.x, rect.y];
      window.tableFixed.set(element, [x, y]);
      fixedShift = Math.max(fixedShift, Math.abs(x - rect.x), Math.abs(y - rect.y));
    }
    return { overflow: root.scrollWidth - root.clientWidth, cls: window.tableCLS ?? 0, fixedShift };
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

async function openPart(page, opener, part, key = 'Enter') {
  await opener.press(key);
  await part.waitFor();
  await inside(part);
  await checkLayout(page);
  await checkAxe(page);
}

async function escapePart(page, opener, part) {
  await page.keyboard.press('Escape');
  await part.waitFor({ state: 'hidden' });
  await inside(opener);
  await checkLayout(page);
}

async function picture(page, state, device) {
  if (!env.TABLE_CAPTURES || !capture.has(device)) return;
  await page.screenshot({ path: path.join(env.TABLE_CAPTURES, `${state}-${device}.png`) });
}

async function searchSavedViews(page, view, menu, name, device) {
  const create = menu.getByRole('menuitem', { name: 'Create view' });
  for (const label of ['Daily', 'Weekly', 'Quarterly', 'Yearly', 'Archive']) {
    await view.press('ArrowDown');
    await inside(menu);
    await create.press('Enter');
    await name.fill(label);
    await name.press('Enter');
    await name.waitFor({ state: 'hidden' });
    await inside(view);
    await checkLayout(page);
  }
  const panel = page.getByRole('dialog', { name: /^Saved views/ });
  await openPart(page, view, panel, 'ArrowDown');
  const search = panel.getByRole('combobox', { name: 'Search saved views' });
  assert.equal(await panel.getByRole('option').count(), 10);
  assert.ok(await search.evaluate(el => el === document.activeElement));
  const size = await search.evaluate(el => {
    const style = getComputedStyle(el);
    return { coarse: matchMedia('(pointer: coarse)').matches, text: style.fontSize,
      weight: style.fontWeight, padding: style.paddingBlockStart, height: el.getBoundingClientRect().height };
  });
  assert.equal(size.text, size.coarse ? '16px' : '13px');
  assert.equal(size.weight, size.coarse ? '300' : '400');
  assert.equal(size.padding, '8px');
  assert.ok(size.height >= 36 && size.height <= 38, `search field height: ${size.height}px`);
  await picture(page, 'saved-views-search', device);
  await search.press('Shift+Tab');
  const action = panel.getByRole('button', { name: 'Create view' });
  assert.ok(await action.evaluate(el => el === document.activeElement));
  await inside(panel);
  await checkLayout(page);
  await action.press('Tab');
  assert.ok(await search.evaluate(el => el === document.activeElement));
  await inside(panel);
  await checkLayout(page);
  await search.fill('Quarterly');
  assert.deepEqual(await panel.getByRole('option').allTextContents(), ['Quarterly']);
  await inside(panel);
  await checkLayout(page);
  await search.press('Enter');
  assert.equal(await view.getAttribute('title'), 'Quarterly');
  await inside(view);
  await checkLayout(page);
  await openPart(page, view, panel, 'ArrowDown');
  await escapePart(page, view, panel);
}

async function savedViewsToolbar(page, device) {
  const search = page.getByRole('searchbox', { name: 'Search transactions' });
  if (['1280x800', '1536x864', '1920x1080', '2560x1440'].includes(device)) {
    const controls = [page.getByRole('button', { name: 'Saved views' }), search,
      ...['Date:', 'Amount:', 'Filters', 'Groups:', 'Sort order:'].map(label =>
        page.getByRole('button', { name: new RegExp(`^${label}`) }))];
    const boxes = await Promise.all(controls.map(control => control.boundingBox()));
    const center = box => box.y + box.height / 2;
    assert.ok(boxes.every(box => Math.abs(center(box) - center(boxes[0])) <= 1),
      'transaction controls share one desktop row');
    assert.ok(boxes.every((box, index) => !index || box.x >= boxes[index - 1].x + boxes[index - 1].width),
      'transaction controls follow their reading order');
    if (device === '1280x800') assert.ok(boxes[1].width < 320, 'search gives room to the other controls');
  }
  if (device === '390x844') {
    const bar = await page.locator('main .ui-toolbar').boundingBox();
    assert.equal((await search.boundingBox()).width, bar.width, 'search keeps its own phone row');
  }
}

async function savedViews(page, device) {
  await savedViewsToolbar(page, device);
  const view = page.getByRole('button', { name: /^Saved views/ });
  const menu = page.getByRole('menu', { name: /^Saved views/ });
  const create = menu.getByRole('menuitem', { name: 'Create view' });
  await openPart(page, view, menu, 'ArrowDown');
  assert.equal(await create.locator('svg').count(), 1);
  assert.equal(await create.textContent(), '');
  await picture(page, 'saved-views-focus', device);
  const optionSize = await menu.locator('.ui-dropdown__label').first().evaluate(el => getComputedStyle(el).fontSize);
  assert.equal(await menu.locator('.ui-dropdown__head').evaluate(el => getComputedStyle(el).fontSize), optionSize);
  await escapePart(page, view, menu);

  const filters = page.getByRole('button', { name: /^Filters/ });
  const more = page.getByRole('dialog', { name: 'Filters' });
  await openPart(page, filters, more);
  const picker = more.getByRole('combobox', { name: 'Filter kind' });
  if (await picker.isVisible()) await picker.selectOption('account');
  else {
    const account = more.getByRole('button', { name: 'Account' });
    const label = account.getByText('Account', { exact: true });
    assert.equal(await label.evaluate(el => getComputedStyle(el).fontSize), optionSize);
    await account.click();
  }
  await inside(more);
  await checkLayout(page);
  await more.getByRole('checkbox', { name: 'Reserve' }).check();
  await inside(more);
  await checkLayout(page);
  if (await picker.isVisible()) assert.match(await picker.locator('option:checked').textContent(), /1 selected/);
  else {
    const active = more.getByRole('button', { name: 'Account 1 selected' });
    assert.equal(await active.getAttribute('aria-pressed'), 'true');
    const fill = await active.evaluate(el => {
      const css = getComputedStyle(el);
      const sample = document.createElement('span');
      sample.style.backgroundColor = 'var(--selected-fill)';
      el.appendChild(sample);
      const paint = getComputedStyle(sample).backgroundColor;
      sample.remove();
      return [css.backgroundColor, paint];
    });
    assert.equal(fill[0], fill[1]);
  }
  await picture(page, 'filters-counts', device);
  await escapePart(page, filters, more);

  const amount = page.getByRole('button', { name: /^Amount:/ });
  const panel = page.getByRole('dialog', { name: 'Amount' });
  await openPart(page, amount, panel);
  await panel.getByRole('radio', { name: 'In', exact: true }).check();
  await picture(page, 'amount-panel', device);
  await inside(panel);
  await checkLayout(page);
  const min = panel.getByRole('textbox', { name: 'At least' });
  const max = panel.getByRole('textbox', { name: 'No more than' });
  await min.fill('300');
  assert.equal(await min.getAttribute('inputmode'), 'decimal');
  assert.match(await min.evaluate(el => el.parentElement.textContent), /€/);
  await inside(panel);
  await checkLayout(page);
  await max.fill('200');
  await panel.getByText('Enter €300 or more').waitFor();
  await inside(panel);
  await checkLayout(page);
  await max.fill('700');
  await inside(panel);
  await checkLayout(page);
  await escapePart(page, amount, panel);
  assert.match(await amount.getAttribute('aria-label'), /Money in, €300 to €700/);
  await picture(page, 'amount-range', device);

  await page.getByRole('button', { name: /^Groups:/ }).press('ArrowDown');
  await page.getByRole('option', { name: 'By account' }).click();
  await checkLayout(page);
  await page.getByRole('button', { name: /^Sort order:/ }).press('ArrowDown');
  await page.getByRole('option', { name: 'Smallest first' }).click();
  await checkLayout(page);
  await openPart(page, view, menu, 'ArrowDown');
  await create.press('Enter');
  const dialog = page.getByRole('dialog', { name: 'Create view' });
  const name = dialog.getByRole('textbox', { name: 'Name' });
  await name.waitFor();
  await picture(page, 'create-view', device);
  await inside(dialog);
  await checkLayout(page);
  await name.press('Enter');
  await dialog.getByText('Enter a name').waitFor();
  await inside(dialog);
  await checkLayout(page);
  await name.fill('Reserve account');
  await name.press('Enter');
  await dialog.getByText('A view has this name').waitFor();
  await inside(dialog);
  await checkLayout(page);
  await name.fill('Reserve income');
  await name.press('Enter');
  await dialog.waitFor({ state: 'hidden' });
  await inside(view);
  await checkLayout(page);

  await openPart(page, view, menu, 'ArrowDown');
  await menu.getByRole('menuitemradio', { name: 'Sales, largest first' }).click();
  await checkLayout(page);
  await openPart(page, view, menu, 'ArrowDown');
  await menu.getByRole('menuitemradio', { name: 'Reserve income' }).click();
  const table = page.getByRole('table', { name: 'Transactions' });
  assert.equal(await table.locator('th[scope="rowgroup"]').textContent(), 'Reserve (2)');
  assert.deepEqual(await table.locator('td.ui-table__title').allTextContents(), ['Cedar Works', 'Hill Workshop']);
  assert.match(await amount.getAttribute('aria-label'), /€300 to €700/);
  assert.match(await filters.getAttribute('aria-label'), /2 selected/);
  assert.equal(await page.getByRole('button', { name: 'Sort order: Smallest first' }).count(), 1);
  await checkLayout(page);
  await openPart(page, view, menu, 'ArrowDown');
  await create.press('Enter');
  await name.fill('A'.repeat(100));
  await inside(dialog);
  await checkLayout(page);
  await name.press('Enter');
  await dialog.waitFor({ state: 'hidden' });
  assert.equal(await view.getAttribute('title'), 'A'.repeat(100));
  await inside(view);
  await checkLayout(page);

  await searchSavedViews(page, view, menu, name, device);
  await setup(page, new URL(page.url()).origin, 'saved-views', '');
  await openPart(page, view, menu, 'ArrowDown');
  assert.equal(await menu.getByRole('menuitemradio', { name: 'Reserve income' }).count(), 0);
  await escapePart(page, view, menu);
}

async function optionWidth(page, address, device) {
  await page.goto(`${address}/iframe.html?id=react-dropdown-width--option-width&viewMode=story&globals=theme:light`);
  await page.evaluate(() => document.fonts.ready);
  const opener = page.getByRole('button', { name: /^Category/ });
  const panel = page.getByRole('dialog', { name: 'Category' });
  await opener.press('ArrowDown');
  const search = panel.getByRole('combobox');
  await search.waitFor();
  await inside(panel);
  const metrics = await panel.evaluate(panel => {
    const rect = panel.getBoundingClientRect();
    const viewport = document.documentElement.clientWidth;
    const inset = parseFloat(getComputedStyle(panel).getPropertyValue('--ui-dropdown-edge'));
    const label = panel.querySelector('[data-dd-item]:last-child .ui-dropdown__label');
    const range = document.createRange();
    range.selectNodeContents(label);
    return { width: rect.width, limit: Math.min(420, viewport - 2 * inset),
      wrapped: range.getClientRects().length > 1, overflow: document.documentElement.scrollWidth - viewport };
  });
  assert.ok(Math.abs(metrics.width - metrics.limit) <= 1, JSON.stringify(metrics));
  assert.ok(metrics.wrapped);
  assert.ok(metrics.overflow <= 0);
  for (const query of ['Legal', 'Bank', 'No option matches']) {
    await search.fill(query);
    await inside(panel);
    assert.ok(Math.abs((await panel.boundingBox()).width - metrics.width) <= 1);
    if (query === 'Legal') await picture(page, 'long-option-search', device);
  }
  await page.keyboard.press('Escape');
  await panel.waitFor({ state: 'hidden' });
  await inside(opener);
  const short = page.getByRole('button', { name: /^Account/ });
  await short.press('ArrowDown');
  const shortPanel = page.getByRole('listbox', { name: 'Account' });
  await inside(shortPanel);
  const fit = await shortPanel.evaluate(panel => {
    const row = panel.querySelector('[data-value="reserve"]');
    const label = row.querySelector('.ui-dropdown__label');
    const tick = row.querySelector('.ui-dropdown__tick');
    const rowStyle = getComputedStyle(row);
    const panelStyle = getComputedStyle(panel);
    const spacing = [rowStyle.paddingLeft, rowStyle.paddingRight, rowStyle.columnGap,
      panelStyle.paddingLeft, panelStyle.paddingRight, panelStyle.borderLeftWidth,
      panelStyle.borderRightWidth].reduce((total, size) => total + parseFloat(size), 0);
    return { actual: panel.getBoundingClientRect().width,
      expected: label.getBoundingClientRect().width + tick.getBoundingClientRect().width + spacing };
  });
  assert.ok(Math.abs(fit.actual - fit.expected) <= 1, JSON.stringify(fit));
  assert.ok(fit.actual < 240);
  await page.keyboard.press('Escape');
  await shortPanel.waitFor({ state: 'hidden' });
  await inside(short);
}

async function formSearchWidth(page, address) {
  await page.goto(`${address}/iframe.html?id=react-dropdown-placement--in-a-form&viewMode=story&globals=theme:light&args=stage:page;rows:3;find:true`);
  const opener = page.getByRole('button', { name: /^Account/ });
  await opener.press('ArrowDown');
  const panel = page.getByRole('dialog', { name: 'Options' });
  const search = panel.getByRole('combobox');
  await search.waitFor();
  await inside(panel);
  const width = (await panel.boundingBox()).width;
  assert.ok(width < 240, `form search uses ${width}px`);
  await search.fill('No option matches');
  assert.ok(Math.abs((await panel.boundingBox()).width - width) <= 1);
  await inside(panel);
  await page.keyboard.press('Escape');
  await panel.waitFor({ state: 'hidden' });
  await inside(opener);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth));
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
      await setup(page, address, 'saved-views', name);
      await savedViews(page, name);
      await optionWidth(page, address, name);
      await formSearchWidth(page, address);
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
