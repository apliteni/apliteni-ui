// Why: CI runs no browser. AGENTS.md "Check the choice cards locally" gives the command and the limits.
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createReadStream, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const built = path.join(root, 'storybook-static');
const { env } = process;
const mode = env.CHOICE_CARD;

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
  focus: document.activeElement.textContent,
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

const readRow = () => {
  const row = document.querySelector('.ui-choices');
  const gap = parseFloat(getComputedStyle(row).columnGap);
  const min = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--panel-sm'));
  const cards = [...row.querySelectorAll('.ui-choice')].map((card) => {
    const box = card.getBoundingClientRect();
    const end = card.querySelector('.ui-choice__end')?.getBoundingClientRect();
    return { top: Math.round(box.top), bottom: Math.round(box.bottom), endBottom: end && Math.round(end.bottom), pad: parseFloat(getComputedStyle(card).paddingBottom) };
  });
  return { cards, fit: Math.max(1, Math.floor((row.clientWidth + gap) / (min + gap))) };
};

async function walk(browser, device, vitals, port) {
  const context = await browser.newContext({ ...device, timezoneId: 'UTC' });
  const page = await context.newPage();
  await page.addInitScript(watch(vitals));
  const open = async (id) => {
    await page.goto(`http://127.0.0.1:${port}/iframe.html?id=react-choicecard--${id}&viewMode=story&globals=theme:light`);
    await page.locator('.ui-choice').first().waitFor();
    return check(page, `${id} load`, await page.evaluate(readPage));
  };
  const press = (locator) => (device.hasTouch ? locator.tap() : locator.click());

  let state = await open('three');
  const row = await page.evaluate(readRow);
  const across = row.cards.filter((card) => card.top === row.cards[0].top).length;
  assert.equal(across, Math.min(row.fit, 3), `${across} cards stand side by side where ${row.fit} fit`);
  for (const card of row.cards) {
    assert.ok(Math.abs(card.endBottom - (card.bottom - card.pad)) <= 1, 'the actions do not stand at the end of the card');
    const mates = row.cards.filter((other) => other.top === card.top);
    assert.equal(new Set(mates.map((mate) => mate.bottom)).size, 1, 'the cards of one row end on different lines');
  }
  if (device.hasTouch) {
    const zones = await page.locator('.ui-choice__end .ui-btn').evaluateAll((buttons) => buttons.map((button) => {
      const zone = getComputedStyle(button, '::after');
      return [button.textContent, parseFloat(zone.width), parseFloat(zone.height)];
    }));
    for (const [name, width, height] of zones) assert.ok(width >= 44 && height >= 44, `${name} takes a ${width}x${height}px tap`);
  }
  for (const [key, name] of [['Tab', 'Upload'], ['Tab', 'Get the address'], ['Tab', 'How it works'], ['Tab', 'Invite'], ['Shift+Tab', 'How it works']]) {
    await page.keyboard.press(key);
    state = await check(page, `${key} to ${name}`, state);
    assert.equal(state.focus, name, `the focus is on ${state.focus}, not ${name}`);
  }
  await page.keyboard.press('Escape');
  state = await check(page, 'Escape', state);
  assert.equal(state.focus, 'How it works', 'Escape moves the focus out of the card');
  await press(page.getByRole('button', { name: 'Upload', exact: true }));
  state = await check(page, 'press Upload', state);

  state = await open('no-access');
  assert.equal(await page.getByRole('button', { name: 'Get the address' }).count(), 0, 'the card with no access shows its actions');
  const [gap, plans] = await page.locator('.ui-choice__reason').evaluate((reason) => {
    const link = reason.nextElementSibling;
    const zone = getComputedStyle(link, '::after');
    return [link.getBoundingClientRect().top - reason.getBoundingClientRect().bottom, Math.min(parseFloat(zone.width), parseFloat(zone.height))];
  });
  assert.ok(Math.abs(gap - 8) <= 1, `${gap}px stand between the reason and See plans, not 8px`);
  if (device.hasTouch) assert.ok(plans >= 44, `See plans takes a ${plans}px tap`);
  for (const name of ['Upload', 'See plans']) {
    await page.keyboard.press('Tab');
    state = await check(page, `no access Tab to ${name}`, state);
    assert.equal(state.focus, name, `the focus is on ${state.focus}, not ${name}`);
  }

  state = await open('preview');
  const field = page.getByRole('textbox', { name: 'Company name' });
  const title = page.getByRole('heading', { level: 2 });
  await press(field);
  await field.fill('');
  state = await check(page, 'empty name', state);
  assert.equal(await title.textContent(), '[Company name]', 'an empty name leaves no placeholder in the preview');
  const company = 'Fabrikam Supply and Logistics Partners International';
  for (const key of company) {
    await page.keyboard.press(key === ' ' ? 'Space' : key);
  }
  state = await check(page, 'long name', state);
  assert.equal(await title.textContent(), company, 'the preview does not follow the name');
  const address = `${company.toLowerCase().replaceAll(' ', '-')}@in.example.com`;
  assert.ok(await page.getByText(address).isVisible(), 'the address fact does not follow the name');
  const seats = page.getByRole('spinbutton', { name: 'Seats' });
  const [seatsWidth, column, third] = await seats.evaluate((input) => [
    input.getBoundingClientRect().width, input.form.getBoundingClientRect().width,
    parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--measure')) / 3,
  ]);
  const wanted = device.viewport.width <= 560 ? column : Math.min(column, third);
  assert.ok(Math.abs(seatsWidth - wanted) <= 1, `Seats is ${seatsWidth}px wide, not ${wanted}px`);
  await seats.fill('12');
  state = await check(page, 'seats', state);
  assert.ok(await page.getByText('12 seats', { exact: true }).isVisible(), 'the seats fact does not follow the field');
  await page.keyboard.press('Tab');
  state = await check(page, 'Tab to Create', state);
  assert.equal(state.focus, 'Create', `the focus is on ${state.focus}, not Create`);
  await context.close();
}

test('choice cards keep one row end, the reading order and the page width on each device', { skip: !mode && 'set CHOICE_CARD=phone or full' }, async (t) => {
  assert.ok(['phone', 'full'].includes(mode), `CHOICE_CARD is ${mode}, not phone or full`);
  assert.ok(env.UI_WEB_VITALS, 'point UI_WEB_VITALS at web-vitals/dist/web-vitals.iife.js');
  assert.ok(statSync(path.join(built, 'iframe.html'), { throwIfNoEntry: false }), 'run npm run build-storybook first');
  const pw = await import(env.UI_PLAYWRIGHT || 'playwright');
  const vitals = readFileSync(env.UI_WEB_VITALS, 'utf8');
  const devices = mode === 'phone' ? PHONE : [...PHONE, ...REVIEW, ...DEVICES.map((name) => {
    assert.ok(pw.devices[name], `Playwright has no device ${name}`);
    return { name, ...pw.devices[name] };
  })];
  const server = await serve();
  const browser = await pw.chromium.launch({ executablePath: env.UI_CHROME });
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
