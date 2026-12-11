// Why: CI runs no browser. AGENTS.md "Check the setting rows locally" gives the command and the limits.
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createReadStream, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const built = path.join(root, 'storybook-static');
const mode = process.env.KV_SETTINGS;

const size = (name, width, height, extra = {}) => ({ name, viewport: { width, height }, ...extra });
const touch = { hasTouch: true, isMobile: true };
const PHONE = [size('phone', 390, 844, touch), size('phone landscape', 844, 390, touch)];
const REVIEW = [
  size('tablet', 820, 1180, touch), size('laptop', 1280, 800), size('large screen', 1920, 1080),
  size('small phone', 360, 800, touch), size('iPhone Duo outer', 466, 678, { ...touch, deviceScaleFactor: 3 }),
  size('foldable inner', 984, 1016, touch), size('laptop 1536', 1536, 864), size('big screen', 2560, 1440),
  size('iPhone Duo open', 890, 626, { ...touch, deviceScaleFactor: 3 }),
];
const DEVICES = ['iPad Pro 11', 'iPad Pro 11 landscape', 'Galaxy Z Fold 7', 'Galaxy Z Fold 7 Cover', 'Galaxy Z Flip 7', 'Galaxy Z Flip 7 Cover'];

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const serve = () => new Promise((resolve) => {
  const server = http.createServer((req, res) => {
    const file = path.join(built, decodeURIComponent(new URL(req.url, 'http://x').pathname));
    if (!file.startsWith(built) || !statSync(file, { throwIfNoEntry: false })?.isFile()) return res.writeHead(404).end();
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
    createReadStream(file).pipe(res);
  });
  server.listen(0, '127.0.0.1', () => resolve(server));
});

const watch = (vitals) => `${vitals}
window.__cls = 0;
webVitals.onCLS((metric) => { window.__cls = metric.value; }, { reportAllChanges: true });`;

const readPage = () => ({
  cls: window.__cls,
  overflow: document.scrollingElement.scrollWidth - window.innerWidth,
  fixed: [...document.querySelectorAll('body *')].filter((el) => getComputedStyle(el).position === 'fixed' && el.getClientRects().length)
    .map((el) => { const r = el.getBoundingClientRect(); return { key: el.className, top: r.top, bottom: r.bottom, left: r.left, right: r.right }; }),
  focus: ((el) => {
    if (el.closest('[role="dialog"]')) return el.matches('input') ? 'field' : 'dialog';
    const by = el.getAttribute('aria-labelledby');
    return by ? by.split(' ').map((id) => document.getElementById(id).textContent).join(' ') : el.getAttribute('aria-label') ?? el.textContent;
  })(document.activeElement),
});

async function check(page, step, before) {
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  const now = await page.evaluate(readPage);
  assert.ok(now.cls < 0.1, `${step}: layout shift ${now.cls}`);
  assert.ok(now.overflow <= 0, `${step}: the page scrolls ${now.overflow}px sideways`);
  for (const was of before.fixed) {
    const same = now.fixed.find((f) => f.key === was.key);
    const kept = (edges) => edges.some((edge) => Math.abs(same[edge] - was[edge]) <= 1);
    if (same) assert.ok(kept(['top', 'bottom']) && kept(['left', 'right']), `${step}: ${was.key} moved`);
  }
  return now;
}

async function walk(browser, device, vitals, port) {
  const context = await browser.newContext({ ...device, timezoneId: 'UTC', permissions: ['clipboard-read', 'clipboard-write'] });
  const page = await context.newPage();
  await page.addInitScript(watch(vitals));
  await page.goto(`http://127.0.0.1:${port}/iframe.html?id=react-keyvaluelist-settings--company&viewMode=story&globals=theme:light`);
  const press = (locator) => (device.hasTouch ? locator.tap() : locator.click());
  const button = (name) => page.getByRole('button', { name, exact: true });
  const edit = button('Edit Trading name');
  await edit.waitFor();
  let state = await check(page, 'load', await page.evaluate(readPage));
  const rows = await page.evaluate(() => {
    const rows = [...document.querySelectorAll('.ui-kv--settings > .ui-card__row')];
    const measure = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--measure'));
    return {
      firstTop: getComputedStyle(rows[0]).paddingTop,
      widest: Math.max(...rows.map((row) => row.querySelector('.ui-kv__end-value')?.getBoundingClientRect().width ?? 0)) - measure / 3,
      editEdges: new Set(rows.map((row) => row.querySelector('.ui-btn--link')?.getBoundingClientRect().right).filter(Boolean).map(Math.round)).size,
    };
  });
  assert.equal(rows.firstTop, '0px', 'the first row keeps its top padding under the card title');
  assert.ok(rows.widest <= 0.5, `a value is ${rows.widest}px wider than a third of the reading column`);
  assert.equal(rows.editEdges, 1, 'the Edit and Add links do not end on one edge');

  await press(button('Show API key'));
  await page.getByText('nw_live_8f2c41d09b7e4821').waitFor();
  state = await check(page, 'show', state);
  assert.equal(state.focus, 'Hide API key');

  await press(button('Copy customer ID'));
  await page.getByRole('status').filter({ hasText: 'Copied' }).first().waitFor();
  state = await check(page, 'copy', state);

  await press(edit);
  const dialog = page.getByRole('dialog', { name: 'Edit trading name' });
  const field = dialog.getByRole('textbox', { name: 'Trading name' });
  await field.waitFor();
  state = await check(page, 'open', state);
  assert.equal(state.focus, 'field', 'the field does not take the focus');

  for (const key of ['Tab', 'Tab', 'Tab', 'Shift+Tab']) {
    await page.keyboard.press(key);
    state = await check(page, key, state);
    assert.ok(['field', 'dialog'].includes(state.focus), `${key} leaves the modal`);
  }

  await field.fill('');
  await field.press('Enter');
  await page.getByRole('alert').filter({ hasText: 'Enter the trading name.' }).waitFor();
  state = await check(page, 'error', state);
  assert.equal(state.focus, 'field', 'the error moves the focus out of the field');

  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'detached' });
  state = await check(page, 'escape', state);
  assert.equal(state.focus, 'Edit Trading name', 'Escape does not give the focus back to Edit');

  await page.keyboard.press('Enter');
  await field.fill('Northwind Labs');
  await press(dialog.getByRole('button', { name: 'Save', exact: true }));
  await page.getByText('Trading name saved').waitFor();
  await dialog.waitFor({ state: 'detached' });
  state = await check(page, 'save', state);
  assert.equal(state.focus, 'Edit Trading name', 'Save does not give the focus back to Edit');
  await page.getByText('Northwind Labs').waitFor();

  const fields = [['Edit Address', 'Address'], ['Edit Billing email', 'Billing email'], ['Add Phone', 'Phone']];
  const opened = {};
  for (const [link, label] of fields) {
    await press(button(link));
    const input = page.getByRole('dialog').getByRole('textbox', { name: label });
    await input.waitFor();
    opened[label] = await input.evaluate((el) => ({ hidden: Math.max(el.scrollWidth - el.clientWidth, el.scrollHeight - el.clientHeight), type: el.type, inputMode: el.inputMode, autocomplete: el.autocomplete }));
    await page.keyboard.press('Escape');
    await page.getByRole('dialog').waitFor({ state: 'detached' });
  }
  assert.ok(opened.Address.hidden <= 0, `the address field hides ${opened.Address.hidden}px of its value`);
  assert.deepEqual([opened['Billing email'].type, opened['Billing email'].autocomplete], ['email', 'email']);
  assert.deepEqual([opened.Phone.inputMode, opened.Phone.autocomplete], ['tel', 'tel']);
  await context.close();
}

test('setting rows keep focus, place and width through each press, on each device', { skip: !mode && 'set KV_SETTINGS=phone or full' }, async (t) => {
  assert.ok(['phone', 'full'].includes(mode), `KV_SETTINGS is ${mode}, not phone or full`);
  assert.ok(process.env.UI_WEB_VITALS, 'point UI_WEB_VITALS at web-vitals/dist/web-vitals.iife.js');
  assert.ok(statSync(path.join(built, 'iframe.html'), { throwIfNoEntry: false }), 'run npm run build-storybook first');
  const pw = await import(process.env.UI_PLAYWRIGHT || 'playwright');
  const vitals = readFileSync(process.env.UI_WEB_VITALS, 'utf8');
  const devices = mode === 'phone' ? PHONE : [...PHONE, ...REVIEW, ...DEVICES.map((name) => {
    assert.ok(pw.devices[name], `Playwright has no device ${name}`);
    return { name, ...pw.devices[name] };
  })];
  const server = await serve();
  const browser = await pw.chromium.launch({ executablePath: process.env.UI_CHROME });
  const results = [];
  try {
    for (const { name, ...device } of devices) {
      await walk(browser, device, vitals, server.address().port);
      results.push(name);
    }
  } finally {
    await browser.close();
    server.close();
  }
  assert.equal(results.length, devices.length);
  t.diagnostic(`passed: ${results.join(', ')}`);
});
