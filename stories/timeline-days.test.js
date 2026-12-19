import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { env } from 'node:process';
import axe from 'axe-core';

const { TIMELINE_DAYS: mode, UI_PLAYWRIGHT, UI_WEB_VITALS, UI_CHROME,
  UI_STORYBOOK_URL, UI_BEFORE_URL, UI_CAPTURES } = env;
const story = 'react-timeline-days--busy-days';
const touch = { hasTouch: true, isMobile: true, deviceScaleFactor: 3 };
const sizes = [
  ['phone', 390, 844, touch], ['phone-landscape', 844, 390, touch],
  ['tablet', 820, 1180, touch], ['laptop', 1280, 800], ['large-screen', 1920, 1080],
  ['small-phone', 360, 800, touch], ['iphone-duo-outer', 466, 678, touch],
  ['foldable-inner', 984, 1016, touch], ['laptop-1536', 1536, 864], ['big-screen', 2560, 1440],
];
const folds = ['Galaxy Z Fold 7', 'Galaxy Z Fold 7 Cover', 'Galaxy Z Flip 7', 'Galaxy Z Flip 7 Cover'];

function cases(devices) {
  const viewports = sizes.map(([name, width, height, options]) => [name, { viewport: { width, height }, ...options }]);
  if (mode === 'phone') return viewports.slice(0, 2);
  return [...viewports, ['tablet-landscape', { viewport: { width: 1180, height: 820 }, ...touch }],
    ['iphone-duo-inner', { viewport: { width: 890, height: 626 }, ...touch }],
    ...folds.map(name => [name, devices[name]])];
}

async function open(page, url, id) {
  await page.goto(`${url}/iframe.html?id=${id}&viewMode=story&globals=theme:light`, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
}

async function read(page) {
  return page.evaluate(() => ({
    horizontal: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    cls: window.timelineCLS,
    fixed: [...document.querySelectorAll('body *')].filter(el => getComputedStyle(el).position === 'fixed')
      .map(el => ({ el: el.className, x: el.getBoundingClientRect().x, y: el.getBoundingClientRect().y })),
  }));
}

async function stable(page, fixed) {
  const state = await read(page);
  assert.equal(state.horizontal, false, 'The page scrolls sideways');
  assert.ok(state.cls < 0.1, `Layout shift is ${state.cls}`);
  for (const previous of fixed) {
    const next = state.fixed.find(candidate => candidate.el === previous.el);
    assert.ok(next && Math.abs(next.x - previous.x) <= 1 && Math.abs(next.y - previous.y) <= 1,
      `A fixed element moved: ${previous.el}`);
  }
}

async function inspectStrip(group) {
  const result = await group.evaluate(element => {
    const buttons = [...element.querySelectorAll('button')];
    const sample = buttons.at(-2);
    const bar = sample.querySelector('.ui-timeline-days__height');
    const period = element.closest('.ui-timeline-days').querySelector('.ui-timeline-days__period').getBoundingClientRect();
    const plot = element.getBoundingClientRect();
    const page = getComputedStyle(document.body);
    const css = getComputedStyle(sample);
    const rgb = color => color.match(/[\d.]+/g).slice(0, 3).map(Number);
    const channel = value => value <= 10.31475 ? value / 3294.6 : ((value / 255 + 0.055) / 1.055) ** 2.4;
    const luminance = color => rgb(color).map(channel).reduce((sum, value, i) => sum + value * [0.2126, 0.7152, 0.0722][i], 0);
    const contrast = (a, b) => {
      const pair = [luminance(a), luminance(b)].sort((x, y) => y - x);
      return (pair[0] + 0.05) / (pair[1] + 0.05);
    };
    return {
      widths: buttons.map(button => button.getBoundingClientRect().width),
      dates: buttons.map(button => button.getAttribute('aria-label')),
      heights: buttons.map(button => button.querySelector('.ui-timeline-days__height')?.getBoundingClientRect().height ?? 0),
      marks: buttons.map(button => getComputedStyle(button.querySelector('.ui-timeline-days__bar'), '::before').content),
      barWidth: bar.getBoundingClientRect().width,
      periodAbove: period.bottom <= plot.top,
      barContrast: contrast(getComputedStyle(bar).backgroundColor, page.backgroundColor),
      textContrast: contrast(css.color, page.backgroundColor),
    };
  });
  assert.ok(result.widths.every(width => width >= 44), `Day widths: ${result.widths}`);
  assert.equal(new Set(result.dates).size, result.dates.length);
  assert.ok(result.heights.at(-2) > 0, 'A day with actions keeps a visible bar');
  assert.deepEqual([result.heights.at(-1), result.marks.at(-1)], [0, '"0"'], 'A day with no actions prints 0');
  assert.equal(result.barWidth, 24);
  assert.ok(result.periodAbove, 'The named date range sits above the plot');
  assert.ok(result.barContrast >= 3, `Bar contrast is ${result.barContrast}`);
  assert.ok(result.textContrast >= 7, `Day label contrast is ${result.textContrast}`);
}

async function verifyReadout(page, button, fixed) {
  const tip = page.getByRole('tooltip');
  await tip.waitFor();
  const metrics = await tip.evaluate(el => [...el.children].map(node => {
    const style = getComputedStyle(node);
    return [parseFloat(style.fontSize), Number(style.fontWeight)];
  }));
  assert.ok(metrics[0][0] < metrics[1][0], 'The date must be smaller than the count');
  assert.deepEqual(metrics.map(([, weight]) => weight), [400, 600]);
  const tipBox = await tip.boundingBox();
  const markBox = await button.boundingBox();
  assert.ok(tipBox && markBox && tipBox.y >= markBox.y + markBox.height, 'The readout opens below the strip');
  const filter = await page.locator('.ui-timeline-days').boundingBox();
  assert.ok(tipBox.y + tipBox.height <= filter.y + filter.height, 'The readout stays in the band above the log');
  await stable(page, fixed);
  await page.keyboard.press('Escape');
  await tip.waitFor({ state: 'detached' });
  assert.equal(await button.evaluate(el => el === document.activeElement), true);
  await stable(page, fixed);
}

const lastArrow = page => page.getByRole('button', { name: /^(Previous|Next) days$/, disabled: false }).last();

async function keyboard(page, group, fixed) {
  const start = group.getByRole('button', { name: /October 8, 2026/ });
  const seventh = group.getByRole('button', { name: /October 7, 2026/ });
  await lastArrow(page).focus();
  await page.keyboard.press('Tab');
  assert.equal(await start.evaluate(el => el === document.activeElement), true);
  await verifyReadout(page, start, fixed);
  await page.keyboard.press('ArrowLeft');
  assert.equal(await seventh.getAttribute('aria-pressed'), 'true');
  const chosen = await seventh.elementHandle();
  await page.waitForFunction(el => {
    const swatch = document.createElement('span');
    swatch.style.color = 'var(--selected-fill)';
    el.append(swatch);
    const matches = getComputedStyle(el).backgroundColor === getComputedStyle(swatch).color;
    swatch.remove();
    return matches;
  }, chosen);
  const paint = await seventh.evaluate(el => {
    const style = getComputedStyle(el);
    return { edge: style.borderTopWidth, shadow: style.boxShadow,
      outline: style.outlineStyle, offset: style.outlineOffset, kitOffset: style.getPropertyValue('--ring-offset').trim() };
  });
  assert.equal(paint.edge, '0px');
  assert.equal(paint.shadow, 'none');
  assert.equal(paint.outline, 'solid');
  assert.equal(paint.offset, paint.kitOffset);
  assert.equal(await page.getByRole('list', { name: 'Audit log' }).getByRole('listitem').count(), 1);
  await verifyReadout(page, seventh, fixed);
  await page.keyboard.press('Shift+ArrowLeft');
  const sixth = group.getByRole('button', { name: /October 6, 2026/ });
  assert.equal(await group.getByRole('button', { pressed: true }).count(), 2);
  await verifyReadout(page, sixth, fixed);
  assert.equal(await page.getByRole('list', { name: 'Audit log' }).getByRole('listitem').count(), 5);
  await page.keyboard.press('PageUp');
  assert.equal(await group.evaluate(el => el.contains(document.activeElement)), true);
  await stable(page, fixed);
  const next = page.getByRole('button', { name: 'Next days' });
  await next.click();
  await start.waitFor();
  const arrow = await next.isDisabled() ? 'Previous days' : 'Next days';
  assert.equal(await page.getByRole('button', { name: arrow }).evaluate(el => el === document.activeElement), true,
    'The focus stays on an arrow');
  await stable(page, fixed);
}

async function calendar(page, group, fixed) {
  const trigger = page.getByRole('button', { name: /^Days,/ });
  const dialog = page.getByRole('dialog', { name: 'Days' });
  await trigger.click();
  const previous = dialog.getByRole('button', { name: /Previous month, September 2026/ });
  const first = dialog.getByRole('button', { name: /September 1, 2026/ });
  const last = dialog.getByRole('button', { name: /September 3, 2026/ });
  await previous.click();
  const open = await read(page);
  await scan(page);
  await first.click();
  assert.equal(await dialog.evaluate(el => el.contains(document.activeElement)), true);
  await stable(page, open.fixed);
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'hidden' });
  assert.equal(await trigger.evaluate(el => el === document.activeElement), true);
  await stable(page, fixed);
  await trigger.click();
  await dialog.getByRole('grid', { name: 'October 2026' }).waitFor();
  await previous.click();
  await first.click();
  await last.click();
  await dialog.waitFor({ state: 'hidden' });
  assert.equal(await group.getByRole('button', { pressed: true }).count(), 3);
  assert.equal(await group.getByRole('button', { name: /September 1, 2026/ }).getAttribute('aria-pressed'), 'true');
  assert.equal(await trigger.evaluate(el => el === document.activeElement), true);
  await stable(page, fixed);
}

async function forcedColours(page, group) {
  await page.emulateMedia({ forcedColors: 'active' });
  await lastArrow(page).focus();
  await page.keyboard.press('Tab');
  const chosen = group.getByRole('button', { name: /September 3, 2026/, pressed: true });
  await page.waitForFunction(el => {
    const css = getComputedStyle(el);
    return el === document.activeElement && css.outlineStyle === 'solid' &&
      css.outlineColor === css.color && parseFloat(css.outlineOffset) < 0;
  }, await chosen.elementHandle());
  await page.emulateMedia({ forcedColors: 'none' });
}

async function drag(page, from, to, hasTouch) {
  const centre = rect => ({ x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 });
  const a = centre(from);
  const b = centre(to);
  if (hasTouch) {
    const client = await page.context().newCDPSession(page);
    try {
      await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [a] });
      await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [b] });
      await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    } finally {
      await client.detach();
    }
  } else {
    await page.mouse.move(a.x, a.y);
    await page.mouse.down();
    await page.mouse.move(b.x, b.y, { steps: 4 });
    await page.mouse.up();
  }
}

async function scan(page) {
  const violations = await page.evaluate(async () => (await window.timelineAxe.run({
    runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] },
  })).violations.map(({ id, nodes }) => [id, nodes.map(node => node.target)]));
  assert.deepEqual(violations, []);
}

async function pointer(page, group, fixed, hasTouch) {
  const eighth = group.getByRole('button', { name: /October 8, 2026/ });
  if (hasTouch) await eighth.tap();
  else await eighth.click();
  assert.equal(await eighth.getAttribute('aria-pressed'), 'true');
  await page.getByRole('heading', { name: 'No actions in these days' }).waitFor();
  if (hasTouch) {
    await page.getByRole('tooltip').filter({ hasText: 'October 8, 2026' }).waitFor();
    await eighth.tap();
    await page.getByRole('tooltip').waitFor({ state: 'detached' });
    assert.equal(await eighth.getAttribute('aria-pressed'), 'true');
    await stable(page, fixed);

    await eighth.tap();
    await page.getByRole('tooltip').filter({ hasText: 'October 8, 2026' }).waitFor();
    const seventh = group.getByRole('button', { name: /October 7, 2026/ });
    await seventh.tap();
    await page.getByRole('tooltip').filter({ hasText: 'October 7, 2026' }).waitFor();
    await verifyReadout(page, seventh, fixed);
  } else {
    await verifyReadout(page, eighth, fixed);
  }

  const first = await group.getByRole('button', { name: /October 6, 2026/ }).boundingBox();
  const last = await eighth.boundingBox();
  await drag(page, first, last, hasTouch);
  assert.equal(await group.getByRole('button', { pressed: true }).count(), 3);
  assert.equal(await page.getByRole('list', { name: 'Audit log' }).getByRole('listitem').count(), 5);
  await verifyReadout(page, eighth, fixed);
  await scan(page);

  const clear = page.getByRole('button', { name: 'Show all days' });
  await clear.click();
  await clear.waitFor({ state: 'detached' });
  assert.equal(await page.getByRole('button', { name: /^Days,/ }).evaluate(el => el === document.activeElement), true, 'The Days trigger keeps the focus after the clear');
  assert.equal(await group.getByRole('button', { pressed: true }).count(), 0);
  await stable(page, fixed);
}

test('the busy days filter works at each viewport', { skip: !mode && 'Set TIMELINE_DAYS=phone or full' }, async t => {
  assert.ok(UI_PLAYWRIGHT && UI_WEB_VITALS && UI_STORYBOOK_URL, 'Set the browser, web-vitals and Storybook paths');
  const { chromium, devices } = await import(UI_PLAYWRIGHT);
  const browser = await chromium.launch({ executablePath: UI_CHROME });
  try {
    for (const [name, options] of cases(devices)) {
      await t.test(name, async () => {
        assert.ok(options, `Playwright does not define ${name}`);
        const ctx = await browser.newContext({ ...options, timezoneId: 'UTC', reducedMotion: 'reduce' });
        try {
          const page = await ctx.newPage();
          page.setDefaultTimeout(8000);
          await open(page, UI_STORYBOOK_URL, story);
          await page.addScriptTag({ path: UI_WEB_VITALS });
          await page.evaluate(source => {
            const previous = window.axe;
            new Function(source)();
            window.timelineAxe = window.axe;
            window.axe = previous;
          }, axe.source);
          await page.evaluate(() => {
            window.timelineCLS = 0;
            window.webVitals.onCLS(result => { window.timelineCLS = result.value; }, { reportAllChanges: true });
          });
          const group = page.getByRole('group', { name: 'Actions per day' });
          await group.getByRole('button').first().waitFor();
          const baseline = await read(page);
          await stable(page, baseline.fixed);
          await inspectStrip(group);
          await scan(page);
          await keyboard(page, group, baseline.fixed);
          await pointer(page, group, baseline.fixed, options.hasTouch);
          await calendar(page, group, baseline.fixed);
          await forcedColours(page, group);
          if (UI_CAPTURES && sizes.some(([size]) => size === name)) {
            // A fresh open gives each capture the same default state.
            await open(page, UI_STORYBOOK_URL, story);
            await page.getByRole('heading', { name: 'Activity log' }).waitFor();
            await page.screenshot({ path: path.join(UI_CAPTURES, `after-${name}.png`) });
            if (name === 'phone') {
              const mark = group.getByRole('button', { name: /October 8, 2026/ });
              await mark.hover();
              await page.getByRole('tooltip').waitFor();
              await page.screenshot({ path: path.join(UI_CAPTURES, `after-${name}-hover.png`) });
              await page.keyboard.press('Escape');
              await lastArrow(page).focus();
              await page.keyboard.press('Tab');
              await page.getByRole('tooltip').waitFor();
              await page.screenshot({ path: path.join(UI_CAPTURES, `after-${name}-focus.png`) });
              await page.keyboard.press('Escape');
              await mark.click();
              await page.getByRole('tooltip').filter({ hasText: 'October 8, 2026' }).waitFor();
              await page.screenshot({ path: path.join(UI_CAPTURES, `after-${name}-chosen.png`) });
              await page.keyboard.press('Escape');
            }
            await open(page, UI_BEFORE_URL, story);
            await page.getByRole('heading', { name: 'Activity log' }).waitFor();
            await page.screenshot({ path: path.join(UI_CAPTURES, `before-${name}.png`) });
          }
        } finally {
          await ctx.close();
        }
      });
    }
  } finally {
    await browser.close();
  }
});
