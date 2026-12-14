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

const mainWidth = () => {
  const main = document.querySelector('.ui-app__main');
  return { width: Math.round(main.getBoundingClientRect().width), room: Math.round(Math.min(document.documentElement.clientWidth, parseFloat(getComputedStyle(main).maxWidth))) };
};
const linkMark = (el) => {
  const box = el.getBoundingClientRect();
  const label = el.querySelector('.ui-btn__label').getBoundingClientRect();
  return { visible: el.matches(':focus-visible'), left: label.left + scrollX, top: label.top + scrollY, room: Math.min(label.left - box.left, box.right - label.right) };
};
const rowTops = () => [...document.querySelectorAll('.ui-kv--settings > .ui-card__row')].map((row) => Math.round(row.getBoundingClientRect().top + scrollY));

async function walk(browser, device, vitals, port) {
  const context = await browser.newContext({ ...device, timezoneId: 'UTC' });
  const page = await context.newPage();
  await page.addInitScript(watch(vitals));
  await page.goto(`http://127.0.0.1:${port}/iframe.html?id=react-keyvaluelist-settings--idle&viewMode=story&globals=theme:light`);
  const press = (locator) => (device.hasTouch ? locator.tap() : locator.click());
  const button = (name) => page.getByRole('button', { name, exact: true });
  const edit = button('Edit Display name');
  await edit.waitFor();
  let state = await check(page, 'load', await page.evaluate(readPage));
  const rest = await edit.evaluate(linkMark);
  const rows = await page.evaluate(() => {
    const rows = [...document.querySelectorAll('.ui-kv--settings > .ui-card__row')];
    const name = rows[0];
    return {
      firstTop: getComputedStyle(rows[0]).paddingTop,
      valueEdges: new Set(rows.map((row) => Math.round(row.querySelector('.ui-kv__end > *').getBoundingClientRect().left))).size,
      stacked: name.querySelector('dd').getBoundingClientRect().top > name.querySelector('dt').getBoundingClientRect().bottom,
      hintToValue: name.querySelector('dd').getBoundingClientRect().top - name.querySelector('dt .hint').getBoundingClientRect().bottom,
    };
  });
  assert.equal(rows.firstTop, '0px', 'the first row keeps its top padding under the card title');
  assert.equal(rows.valueEdges, 1, 'the values and the delete button do not start on one edge');
  if (rows.stacked) assert.ok(rows.hintToValue >= 8, `the value stands ${rows.hintToValue}px under the hint, less than 8px`);
  const width = await page.evaluate(mainWidth);
  assert.equal(width.width, width.room, 'the page does not take the width of the reading column');

  const about = button('About legal name');
  const note = page.getByText('Your legal name comes from your identity check. Support changes it.');
  await press(about);
  await note.waitFor();
  state = await check(page, 'note', state);
  assert.deepEqual(await page.evaluate(mainWidth), width, 'the open note changes the width of the page');
  await page.keyboard.press('Escape');
  await note.waitFor({ state: 'hidden' });
  state = await check(page, 'note escape', state);

  await press(edit);
  const dialog = page.getByRole('dialog', { name: 'Edit display name' });
  const field = dialog.getByRole('textbox', { name: 'Display name' });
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
  await page.getByRole('alert').filter({ hasText: 'Enter a display name.' }).waitFor();
  state = await check(page, 'error', state);
  assert.equal(state.focus, 'field', 'the error moves the focus out of the field');

  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'detached' });
  state = await check(page, 'escape', state);
  assert.equal(state.focus, 'Edit Display name', 'Escape does not give the focus back to Edit');
  const mark = await edit.evaluate(linkMark);
  assert.ok(mark.visible, 'Edit shows no keyboard focus mark after Escape');
  assert.deepEqual([mark.left, mark.top], [rest.left, rest.top], 'the focus mark moves the word Edit');
  assert.ok(mark.room >= 8, `the focus mark has ${mark.room}px of room beside Edit, less than 8px`);

  const before = await page.evaluate(rowTops);
  await page.keyboard.press('Enter');
  await field.fill('Sam Rivera');
  await press(dialog.getByRole('button', { name: 'Update', exact: true }));
  await dialog.waitFor({ state: 'detached' });
  const status = page.locator('.ui-kv__status').first();
  assert.equal(await status.textContent(), 'Saving…', 'Update does not show Saving… in the row');
  state = await check(page, 'saving', state);
  assert.equal(state.focus, 'Edit Display name', 'Update does not give the focus back to Edit');
  await page.waitForFunction(() => document.querySelector('.ui-kv__status').textContent === 'Saved');
  state = await check(page, 'saved', state);
  assert.deepEqual(await page.evaluate(rowTops), before, 'the save status moves a row');
  assert.equal(await page.locator('.ui-toast, [role="region"] [role="status"]').filter({ hasText: 'Saved' }).count(), 0, 'a row save shows a toast');

  await press(button('Edit Address'));
  const address = page.getByRole('dialog', { name: 'Edit address' });
  await address.getByRole('textbox', { name: 'Postal code' }).waitFor();
  const parts = await address.locator('input, select').evaluateAll((els) => els.map((el) => el.autocomplete));
  assert.deepEqual(parts, ['country-name', 'address-line1', 'address-line2', 'address-level2', 'address-level1', 'postal-code']);
  state = await check(page, 'address', state);
  const paired = await address.evaluate((dialog) => new Set(['Region', 'Postal code'].map((name) => Math.round([...dialog.querySelectorAll('label')]
    .find((label) => label.textContent.startsWith(name)).closest('.ui-kv__part').getBoundingClientRect().top))).size === 1);
  assert.equal(paired, device.viewport.width > 560, 'Region and Postal code do not share a line above 560px, or share one on a phone');
  await page.keyboard.press('Escape');
  await address.waitFor({ state: 'detached' });

  await press(button('Request change Legal name'));
  const request = page.getByRole('dialog', { name: 'Request a change to your legal name' });
  await request.getByRole('textbox', { name: 'New legal name' }).fill('Samantha Rivera');
  await press(request.getByRole('button', { name: 'Send request', exact: true }));
  await page.getByText('Request sent').waitFor();
  await request.waitFor({ state: 'detached' });
  state = await check(page, 'request', state);
  assert.equal(state.focus, 'Request change Legal name', 'Send request does not give the focus back to its link');

  await press(button('Edit Emails'));
  const emails = page.getByRole('dialog', { name: 'Emails' });
  await press(emails.getByRole('button', { name: 'Add', exact: true }));
  await emails.getByRole('textbox', { name: 'New email address' }).fill('sam.home@example.com');
  await press(emails.getByRole('button', { name: 'Add', exact: true }));
  await emails.getByText('Email added').waitFor();
  state = await check(page, 'email added', state);
  assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Add', 'Add does not keep the focus in the modal');
  const done = emails.getByRole('button', { name: 'Done', exact: true });
  assert.ok(await done.evaluate((el) => { const r = el.getBoundingClientRect(); return el.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)); }), 'a layer covers Done');
  await press(done);
  await emails.waitFor({ state: 'detached' });

  await press(button('Edit Notifications'));
  const group = page.getByRole('dialog', { name: 'Edit notifications' });
  await press(group.getByRole('checkbox', { name: 'Comments on my work' }));
  await press(group.getByRole('button', { name: 'Update', exact: true }));
  await group.waitFor({ state: 'detached' });
  await page.getByText('Email for security alerts').waitFor();
  await page.waitForFunction(() => [...document.querySelectorAll('.ui-kv__status')].some((el) => el.textContent === 'Saved' && el.closest('.ui-card__row').textContent.includes('Notifications')));
  state = await check(page, 'notifications', state);
  await context.close();
}

test('setting rows keep focus and place through each edit, save and request, on each device', { skip: !mode && 'set KV_SETTINGS=phone or full' }, async (t) => {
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
