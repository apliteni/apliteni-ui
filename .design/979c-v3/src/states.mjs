// usage: PLAYWRIGHT_MODULES=<node_modules with playwright> AXE=<axe.min.js> node src/states.mjs [filter]
// Takes the state pictures in shots/ and runs axe on each state. Writes verification.json.
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
const require = createRequire(`${process.env.PLAYWRIGHT_MODULES}/`);
const { chromium } = require('playwright');
const ROOT = fileURLToPath(new URL('..', import.meta.url)).replace(/\/$/, '');
const AXE = readFileSync(process.env.AXE, 'utf8');
const OUT = process.env.OUT || `${ROOT}/shots`;
mkdirSync(OUT, { recursive: true });
const SIZES = { phone: [390, 844], tablet: [820, 1180], desk: [1280, 800] };
const only = process.argv[2];

const btn = (page, name) => page.getByRole('button', { name, exact: false }).first();
const day = n => `[data-day="${n}"]`;
const widths = (file, hash = 'a') => Object.keys(SIZES).map(size => ({ file, hash, size, name: `${file.slice(0, 2)}${hash === 'b' ? 'b' : file[2] === '-' ? '' : file[2]}-${SIZES[size][0]}`, full: true }));
const st = (file, name, steps, extra = {}) => ({ file, hash: 'a', size: 'desk', name, steps, ...extra });

const STATES = [
  ...widths('01-totals-with-charts'),
  st('01-totals-with-charts', '01-chart-hover', async p => { const box = await p.locator('.ui-chart svg').first().boundingBox(); await p.mouse.move(box.x + box.width * 0.55, box.y + box.height * 0.4); }),
  st('01-totals-with-charts', '01-menu-open', async p => { await p.locator('.ui-card .ui-dropdown__trigger').first().focus(); await p.keyboard.press('Enter'); }),
  st('01-totals-with-charts', '01-filter-set', async p => { await p.getByRole('button', { name: /^Category/ }).first().click(); await p.getByRole('option', { name: 'Marketing' }).click(); }),
  ...widths('02-suggested-category'),
  st('02-suggested-category', '02-row-hover', async p => { await p.locator('tbody tr').nth(2).hover(); }),
  st('02-suggested-category', '02-check-focus', async p => { await p.getByRole('button', { name: 'Apply Taxes' }).focus(); await p.keyboard.press('Shift+Tab'); await p.keyboard.press('Tab'); }),
  st('02-suggested-category', '02-accepted', async p => { await p.getByRole('button', { name: 'Apply Taxes' }).click(); await p.mouse.move(5, 5); }),
  st('02-suggested-category', '02-menu-open', async p => { await p.locator('tbody .ui-dropdown__trigger').first().click(); }),
  ...widths('03-still-rows'),
  ...widths('04-saved-views'),
  st('04-saved-views', '04-menu-open', async p => { await p.locator('.ui-toolbar .ui-dropdown__trigger').first().focus(); await p.keyboard.press('Enter'); await p.keyboard.press('ArrowDown'); }),
  st('04-saved-views', '04-grouped', async p => { await p.locator('.ui-toolbar .ui-dropdown__trigger').first().click(); await p.getByText('Month by category').click(); }, { full: true }),
  st('04-saved-views', '04-grouped-390', async p => { await p.locator('.ui-toolbar .ui-dropdown__trigger').first().click(); await p.getByText('Month by category').click(); }, { size: 'phone' }),
  st('04-saved-views', '04-groups-open', async p => { await p.getByRole('button', { name: /Groups/ }).click(); }),
  st('04-saved-views', '04-create-view', async p => { await p.locator('.ui-toolbar .ui-dropdown__trigger').first().click(); await p.getByText('Create', { exact: true }).click(); await p.waitForTimeout(300); await p.keyboard.type('Rent and taxes'); }),
  st('04-saved-views', '04-create-view-error', async p => { await p.locator('.ui-toolbar .ui-dropdown__trigger').first().click(); await p.getByText('Create', { exact: true }).click(); await p.waitForTimeout(300); await p.keyboard.press('Enter'); }),
  ...widths('05-amount-filter'),
  st('05-amount-filter', '05-open', async p => { await p.getByRole('button', { name: /^Amount/ }).focus(); await p.keyboard.press('Enter'); }),
  st('05-amount-filter', '05-open-390', async p => { await p.getByRole('button', { name: /^Amount/ }).click(); }, { size: 'phone' }),
  st('05-amount-filter', '05-set', async p => { await p.getByRole('button', { name: /^Amount/ }).click(); await p.getByLabel('Out').check(); await p.getByLabel('At least').fill('100'); await p.getByLabel('No more than').fill('1000'); }),
  st('05-amount-filter', '05-set-closed', async p => { await p.getByRole('button', { name: /^Amount/ }).click(); await p.getByLabel('Out').check(); await p.getByLabel('At least').fill('100'); await p.keyboard.press('Escape'); }),
  st('05-amount-filter', '05-error', async p => { await p.getByRole('button', { name: /^Amount/ }).click(); await p.getByLabel('At least').fill('500'); await p.getByLabel('No more than').fill('100'); }),
  st('05-amount-filter', '05-no-matches', async p => { await p.getByRole('button', { name: /^Amount/ }).click(); await p.getByLabel('Specific amount').fill('7'); await p.keyboard.press('Escape'); }),
  ...widths('06-more-filters'), ...widths('06-more-filters', 'b'),
  st('06-more-filters', '06-open', async p => { await p.getByRole('button', { name: /^Filters/ }).click(); await p.getByRole('tab', { name: /Category/ }).click(); await p.getByLabel('Marketing').check(); await p.getByLabel('Travel').focus(); await p.keyboard.press('Space'); }),
  st('06-more-filters', '06-tab-focus', async p => { await p.getByRole('button', { name: /^Filters/ }).focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(200); await p.keyboard.press('ArrowDown'); await p.keyboard.press('ArrowDown'); }),
  st('06-more-filters', '06-open-390', async p => { await p.getByRole('button', { name: /^Filters/ }).click(); await p.locator('select').selectOption({ label: 'Status' }); }, { size: 'phone' }),
  st('06-more-filters', '06-set-closed', async p => { await p.getByRole('button', { name: /^Filters/ }).click(); await p.getByRole('tab', { name: /Category/ }).click(); await p.getByLabel('Marketing').check(); await p.getByRole('tab', { name: /Method/ }).click(); await p.getByLabel('Card', { exact: true }).check(); await p.keyboard.press('Escape'); }),
  st('06-more-filters', '06b-list-open', async p => { await p.getByRole('button', { name: 'Filter', exact: true }).click(); }, { hash: 'b' }),
  st('06-more-filters', '06b-added', async p => { await p.getByRole('button', { name: 'Filter', exact: true }).click(); await p.getByText('Card', { exact: true }).click(); }, { hash: 'b' }),
  ...widths('07-first-start'), ...widths('07-first-start', 'b'),
  st('07-first-start', '07-link-focus', async p => { await p.keyboard.press('Tab'); }),
  st('07-first-start', '07-link-hover', async p => { await p.getByRole('link').first().hover(); }),
  st('07-first-start', '07b-link-focus', async p => { await p.keyboard.press('Tab'); }, { hash: 'b' }),
  ...widths('08-busy-days'),
  st('08-busy-days', '08-hover', async p => { await p.locator(day(158)).hover(); }),
  st('08-busy-days', '08-one-day', async p => { await p.locator(day(171)).click(); await p.mouse.move(5, 5); }),
  st('08-busy-days', '08-range', async p => { const a = await p.locator(day(150)).boundingBox(); const b = await p.locator(day(163)).boundingBox(); await p.mouse.move(a.x + a.width / 2, a.y + 10); await p.mouse.down(); await p.mouse.move(b.x + b.width / 2, b.y + 10, { steps: 8 }); await p.mouse.up(); await p.mouse.move(5, 5); }),
  st('08-busy-days', '08-key-focus', async p => { await p.locator(day(171)).click(); await p.keyboard.press('ArrowLeft'); await p.keyboard.press('ArrowLeft'); await p.keyboard.press('Shift+ArrowLeft'); await p.keyboard.press('Shift+ArrowLeft'); }),
  st('08-busy-days', '08-earlier', async p => { await p.getByRole('button', { name: 'Earlier days' }).focus(); await p.keyboard.press('Enter'); }),
  st('08-busy-days', '08-picker-open', async p => { await p.getByRole('button', { name: /Days/ }).first().click(); }),
  st('08-busy-days', '08-personal', async p => { await p.getByText('Personal', { exact: true }).click(); }),
  st('08-busy-days', '08-empty', async p => { await p.getByText('Personal', { exact: true }).click(); await p.getByRole('button', { name: /^Kind/ }).click(); await p.getByRole('option', { name: 'Reversals' }).click(); const d = await p.evaluate(() => [...document.querySelectorAll('[data-day]')].find(e => e.getAttribute('aria-label').includes(', 0 actions')).dataset.day); await p.locator(day(d)).click(); await p.mouse.move(5, 5); }),
  st('08-busy-days', '08-range-390', async p => { await p.locator(day(171)).click(); await p.keyboard.press('Shift+ArrowLeft'); await p.keyboard.press('Shift+ArrowLeft'); await p.keyboard.press('Shift+ArrowLeft'); }, { size: 'phone' }),
  ...['09a-rule-totals-before-filters', '09b-rule-empty-state-action', '09c-rule-menu-width', '09d-rule-search-focus-gap', '09e-rule-still-table-preview'].flatMap(file => widths(file)),
  st('09d-rule-search-focus-gap', '09d-live-focus', async p => { await p.locator('.proto-ring--gap .ui-dropdown__search-input').focus(); await p.keyboard.type('s'); }),
  st('09c-rule-menu-width', '09c-search', async p => { await p.locator('.proto-menu-fit .ui-dropdown__search-input').fill('ren'); await p.locator('.ui-dropdown__panel:not(.proto-menu-fit) .ui-dropdown__search-input').fill('ren'); }),
];

const browser = await chromium.launch({ headless: true });
const report = [];
for (const state of STATES) {
  if (only && !state.name.startsWith(only)) continue;
  const [width, height] = SIZES[state.size];
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, timezoneId: 'UTC', reducedMotion: 'reduce' });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(String(error)));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  page.on('request', request => { if (!request.url().startsWith('file:') && !request.url().startsWith('data:')) errors.push(`network ${request.url()}`); });
  const line = { name: state.name };
  try {
    await page.goto(`file://${ROOT}/${state.file}.html#${state.hash}`);
    await page.evaluate(() => document.fonts.ready);
    if (state.steps) { page.setDefaultTimeout(4000); await state.steps(page); }
    await page.waitForTimeout(350);
    line.scroll = await page.evaluate(() => Math.max(0, document.documentElement.scrollWidth - innerWidth));
    await page.screenshot({ path: `${OUT}/${state.name}.png`, fullPage: !!state.full });
    await page.evaluate(AXE);
    const result = await page.evaluate(() => window.axe.run(document, { resultTypes: ['violations'] }));
    line.axe = result.violations.map(v => `${v.id} (${v.nodes.length}): ${v.nodes.slice(0, 2).map(n => n.target.join(' ')).join(' | ')}`);
  } catch (error) { line.error = String(error).split('\n')[0].slice(0, 220); }
  if (errors.length) line.errors = errors.slice(0, 3);
  report.push(line);
  const bad = line.error || line.scroll || line.axe?.length || line.errors;
  console.log(`${bad ? 'CHECK' : 'ok   '} ${state.name}${line.scroll ? ` scroll+${line.scroll}` : ''}${line.error ? ` ERROR ${line.error}` : ''}${line.axe?.length ? ` AXE ${line.axe.join(' ; ')}` : ''}${line.errors ? ` PAGE ${line.errors.join(' ; ')}` : ''}`);
  await context.close();
}
await browser.close();
if (!only && !process.env.OUT) writeFileSync(`${ROOT}/verification.json`, `${JSON.stringify(report, null, 1)}\n`);
