import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { env } from 'node:process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { settle } from '../scripts/evidence/settle.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const built = path.join(root, 'storybook-static');
const mode = env.MOVABLE_CARD;

const touch = { hasTouch: true, isMobile: true, deviceScaleFactor: 3 };
const SIZES = [
  ['phone', { viewport: { width: 390, height: 844 }, ...touch }],
  ['phone landscape', { viewport: { width: 844, height: 390 }, ...touch }],
  ['tablet', { viewport: { width: 820, height: 1180 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }],
  ['laptop', { viewport: { width: 1280, height: 800 } }],
  ['large screen', { viewport: { width: 1920, height: 1080 } }],
  ['small phone', { viewport: { width: 360, height: 800 }, ...touch }],
  ['iPhone Duo outer screen', { viewport: { width: 466, height: 678 }, ...touch }],
  ['iPhone Duo inner screen', { viewport: { width: 890, height: 626 }, ...touch }],
  ['foldable inner screen', { viewport: { width: 984, height: 1016 }, ...touch }],
  ['laptop 1536', { viewport: { width: 1536, height: 864 } }],
  ['big screen', { viewport: { width: 2560, height: 1440 } }],
];
const DEVICES = ['Galaxy Z Fold 7', 'Galaxy Z Fold 7 Cover', 'Galaxy Z Flip 7', 'Galaxy Z Flip 7 Cover'];

const matrix = (pw) => (mode === 'phone'
  ? SIZES.slice(0, 2)
  : [...SIZES, ...DEVICES.map((name) => [name, pw.devices[name]])]);

const readPage = () => {
  window.__fixedIds ??= new WeakMap();
  window.__fixedCount ??= 0;
  const fixed = {};
  for (const el of document.querySelectorAll('body *')) {
    const r = el.getBoundingClientRect();
    if (getComputedStyle(el).position !== 'fixed' || !r.width || !r.height) continue;
    if (!window.__fixedIds.has(el)) window.__fixedIds.set(el, (window.__fixedCount += 1));
    fixed[window.__fixedIds.get(el)] = [r.left, r.top];
  }
  const ink = (value, at) => {
    const probe = document.createElement('span');
    probe.style.color = value;
    at.append(probe);
    const colour = getComputedStyle(probe).color;
    probe.remove();
    return colour;
  };
  const rtl = document.documentElement.dir === 'rtl';
  const problems = [];
  for (const card of document.querySelectorAll('.ui-card--movable')) {
    const name = card.getAttribute('aria-label');
    const edge = card.getBoundingClientRect();
    const pad = getComputedStyle(card);
    const body = { left: edge.left + parseFloat(pad.borderLeftWidth) + parseFloat(pad.paddingLeft), right: edge.right - parseFloat(pad.borderRightWidth) - parseFloat(pad.paddingRight) };
    const heading = card.querySelector('.ui-card__title');
    const title = heading.getBoundingClientRect();
    const action = card.querySelector('.ui-card__action').getBoundingClientRect();
    if (rtl ? title.left < action.right - 0.5 : title.right > action.left + 0.5) problems.push(`${name}: the title covers the menu`);
    if (Math.abs(action.top + action.height / 2 - (title.top + parseFloat(getComputedStyle(heading).lineHeight) / 2)) > 1) problems.push(`${name}: the menu is not on the first title line`);
    for (const row of card.querySelectorAll('.ui-card__facts')) {
      const style = getComputedStyle(row);
      if (style.columnGap !== '12px' || style.rowGap !== '12px') problems.push(`${name}: the facts gap is ${style.columnGap} ${style.rowGap}`);
      if (row.scrollWidth > row.clientWidth) problems.push(`${name}: the facts row scrolls sideways`);
      const box = row.getBoundingClientRect();
      const items = [...row.children].map((item) => ({ item, r: item.getBoundingClientRect() }));
      for (const { item, r } of items) {
        if (r.left < box.left - 0.5 || r.right > box.right + 0.5) problems.push(`${name}: "${item.textContent}" clips out of the facts row`);
        if (r.left < body.left - 0.5 || r.right > body.right + 0.5) problems.push(`${name}: "${item.textContent}" clips out of the card`);
        if (item.scrollWidth > item.clientWidth) problems.push(`${name}: "${item.textContent}" overflows its own box`);
        const line = items.filter((o) => o.r.top < r.bottom && o.r.bottom > r.top);
        const centres = line.map((o) => o.r.top + o.r.height / 2);
        if (Math.max(...centres) - Math.min(...centres) > 1) problems.push(`${name}: the facts of one line are not centred on it`);
      }
      const end = row.querySelector(':scope > .ui-card__end');
      if (end) {
        const r = end.getBoundingClientRect();
        if (Math.abs(rtl ? r.left - box.left : r.right - box.right) > 0.5) problems.push(`${name}: the end does not stand on the end edge`);
        if (items.some((o) => o.r.top > r.bottom)) problems.push(`${name}: the end is not on the last line`);
      }
    }
    const trigger = card.querySelector('.ui-card__action .ui-dropdown__trigger');
    if (trigger.title !== 'Actions') problems.push(`${name}: the wordless menu button has no hover title`);
    const t = trigger.getBoundingClientRect();
    const inView = t.left >= 22 && t.top >= 22 && t.right <= innerWidth - 22 && t.bottom <= innerHeight - 22;
    const reach = !inView || [[-21.5, 0], [21.5, 0], [0, -21.5], [0, 21.5]]
      .every(([dx, dy]) => trigger.contains(document.elementFromPoint(t.left + t.width / 2 + dx, t.top + t.height / 2 + dy)));
    if (matchMedia('(pointer: coarse)').matches && !document.querySelector('[aria-expanded="true"]') && !reach) problems.push(`${name}: a tap 22px from the centre of the menu misses it`);
    for (const late of card.querySelectorAll('.ui-status--warn')) {
      if (getComputedStyle(late).color !== ink('var(--status-warn-ink)', late.parentElement)) problems.push(`${name}: a late date lost its warning ink`);
    }
  }
  const active = document.activeElement;
  const card = active?.closest('.ui-card--movable');
  const ring = card ? getComputedStyle(card) : null;
  return {
    sideways: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    cls: window.__cls ?? 0,
    fixed,
    problems,
    wrapped: [...document.querySelectorAll('.ui-card__facts')].some((row) => {
      const tops = new Set([...row.children].map((item) => Math.round(item.getBoundingClientRect().top)));
      return tops.size > 1;
    }),
    onCard: Boolean(card && active === card),
    ring: ring && [ring.outlineStyle, ring.outlineWidth, ring.outlineColor, ink('var(--accent)', card)],
    open: active?.closest('.ui-dropdown')?.querySelector('[aria-expanded]')?.getAttribute('aria-expanded') === 'true',
    inMenu: Boolean(active?.closest('[role="menu"]')),
    onTrigger: Boolean(active?.matches('[aria-haspopup="menu"]')),
    menuOpen: Boolean(document.querySelector('.ui-dropdown__trigger[aria-expanded="true"]')),
  };
};

const settled = (before, after, step) => {
  assert.equal(after.sideways, false, `${step}: the page scrolls sideways`);
  assert.ok(after.cls < 0.1, `${step}: onCLS is ${after.cls}`);
  assert.deepEqual(after.problems, [], step);
  for (const [id, [x, y]] of Object.entries(before.fixed)) {
    const now = after.fixed[id];
    if (now) assert.ok(Math.abs(now[0] - x) <= 1 && Math.abs(now[1] - y) <= 1, `${step}: a fixed element moved from ${x},${y} to ${now}`);
  }
};

async function walk(browser, options, port, { theme, dir }) {
  const ctx = await browser.newContext({ ...options, timezoneId: 'UTC' });
  const page = await ctx.newPage();
  const step = `${theme}, ${dir}`;
  const failures = [];
  try {
    await page.addInitScript((d) => {
      new MutationObserver((_, watch) => {
        if (!document.documentElement) return;
        document.documentElement.dir = d;
        watch.disconnect();
      }).observe(document, { childList: true });
    }, dir);
    await page.goto(`http://127.0.0.1:${port}/iframe.html?id=react-movable-card--parts&viewMode=story&globals=theme:${theme}`, { waitUntil: 'load' });
    await page.getByRole('group', { name: 'Plan the team offsite' }).waitFor();
    assert.equal(await page.evaluate(() => document.documentElement.dir), dir, `${step}: the page lost its direction`);
    await settle(page);
    await page.addScriptTag({ path: env.UI_WEB_VITALS });
    await page.evaluate(() => window.webVitals.onCLS((m) => { window.__cls = m.value; }, { reportAllChanges: true }));
    const rest = await page.evaluate(readPage);
    settled(rest, rest, `${step}, at rest`);
    const avatar = page.getByRole('img', { name: 'Avery Lane' });
    assert.equal(await avatar.getAttribute('title'), 'Avery Lane', `${step}: the avatar that stands alone has no title`);
    const namedAvatar = page.getByText('Lea Brandt', { exact: true }).locator('.ui-avatar');
    assert.equal(await namedAvatar.getAttribute('data-letters'), 'LB', `${step}: the avatar beside its name has the wrong initials`);
    assert.equal(await namedAvatar.getAttribute('aria-hidden'), 'true', `${step}: the avatar beside its name is not hidden`);

    const card = page.getByRole('group', { name: 'Update the vendor list' });
    const box = await card.boundingBox();
    await card.hover();
    const hover = await page.evaluate(readPage);
    settled(rest, hover, `${step}, pointer on the card`);
    assert.equal(await card.evaluate((el) => getComputedStyle(el).borderColor === (() => {
      const probe = document.createElement('span');
      probe.style.color = 'var(--border-strong)';
      el.append(probe);
      const colour = getComputedStyle(probe).color;
      probe.remove();
      return colour;
    })()), true, `${step}: the pointer does not darken the card edge`);

    await card.focus();
    const focus = await page.evaluate(readPage);
    settled(hover, focus, `${step}, card focus`);
    assert.ok(focus.onCard, `${step}: the card takes no focus`);
    const [style, width, colour, accent] = focus.ring;
    assert.deepEqual([style, width, colour], ['solid', '2px', accent], `${step}: the card ring is ${focus.ring}`);
    assert.deepEqual(await card.boundingBox(), box, `${step}: focus moves or resizes the card`);

    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    const trigger = page.getByRole('button', { name: 'Actions for Update the vendor list' });
    assert.ok(await trigger.evaluate((el) => el === document.activeElement), `${step}: Tab does not reach the menu of the card`);
    await page.keyboard.press('ArrowDown');
    await page.waitForFunction(() => document.querySelector('[aria-label="Actions for Update the vendor list"]').getAttribute('aria-expanded') === 'true');
    const open = await page.evaluate(readPage);
    settled(focus, open, `${step}, menu open by key`);
    assert.ok(open.inMenu, `${step}: the open menu does not hold the focus`);
    await page.keyboard.press('Escape');
    const shut = await page.evaluate(readPage);
    settled(open, shut, `${step}, menu shut by Escape`);
    assert.ok(!shut.menuOpen && shut.onTrigger, `${step}: Escape does not close the menu and give the focus back`);

    await trigger.click();
    await page.waitForFunction(() => document.querySelector('[aria-label="Actions for Update the vendor list"]').getAttribute('aria-expanded') === 'true');
    const clicked = await page.evaluate(readPage);
    settled(shut, clicked, `${step}, menu open by click`);
    await page.keyboard.press('Escape');
    const closed = await page.evaluate(readPage);
    settled(clicked, closed, `${step}, menu shut after a click`);
    assert.ok(!closed.menuOpen, `${step}: Escape does not close the menu that a click opened`);

    await page.evaluate(() => {
      document.querySelector('.ui-card--movable').parentElement.style.gridTemplateColumns = '200px';
      const card = document.querySelector('[aria-label="Update the vendor list"]');
      card.querySelector('.ui-avatar').nextSibling.textContent = 'Lea Brandt-Wintersteigerhausen';
      const end = card.querySelector('.ui-card__end');
      for (const word of ['Blocked by finance', 'High']) end.append(Object.assign(document.createElement('span'), { className: 'ui-eyebrow', textContent: word }));
    });
    const narrow = await page.evaluate(readPage);
    assert.deepEqual(narrow.problems, [], `${step}, 200px column`);
    assert.equal(narrow.sideways, false, `${step}, 200px column: the page scrolls sideways`);
    assert.ok(narrow.wrapped, `${step}, 200px column: no facts row wraps to a second line`);
  } catch (error) {
    failures.push(error.message);
  }
  await ctx.close();
  return failures;
}

let pw;
try { pw = await import(env.UI_PLAYWRIGHT || 'playwright'); } catch { pw = null; }

test('the parts of a movable card hold their row, end edge, menu and states, in each theme and direction, on each device',
  { skip: !mode && 'set MOVABLE_CARD=1, or MOVABLE_CARD=phone' },
  async () => {
    assert.ok(pw, 'no Playwright could be resolved: point UI_PLAYWRIGHT at its index.mjs');
    assert.ok(env.UI_WEB_VITALS && existsSync(env.UI_WEB_VITALS),
      'point UI_WEB_VITALS at web-vitals/dist/web-vitals.iife.js');
    assert.ok(existsSync(path.join(built, 'iframe.html')), 'build Storybook first: npm run build-storybook');
    const serve = spawn(process.execPath, [path.join(root, 'scripts/evidence/serve.mjs'), built], { stdio: ['ignore', 'pipe', 'inherit'] });
    const port = await new Promise((resolve, reject) => {
      serve.stdout.once('data', (d) => resolve(Number(String(d).trim())));
      serve.once('error', reject);
    });
    let browser;
    try {
      browser = await pw.chromium.launch({ executablePath: env.UI_CHROME });
      const failures = [];
      for (const [name, options] of matrix(pw)) {
        for (const look of [{ theme: 'light', dir: 'ltr' }, { theme: 'dark', dir: 'ltr' }, { theme: 'light', dir: 'rtl' }, { theme: 'dark', dir: 'rtl' }]) {
          failures.push(...(await walk(browser, options, port, look)).map((f) => `${name}: ${f}`));
        }
      }
      assert.deepEqual(failures, []);
    } finally {
      await browser?.close();
      serve.kill();
    }
  });
