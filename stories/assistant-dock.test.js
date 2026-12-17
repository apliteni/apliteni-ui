import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { env } from 'node:process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const built = path.join(root, 'storybook-static');
const mode = env.ASSISTANT_DOCK;
const QUESTION = 'Which invoices are late?';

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

const readPage = (part) => {
  window.__fixedIds ??= new WeakMap();
  window.__fixedCount ??= 0;
  const fixed = {};
  for (const el of document.querySelectorAll('body *')) {
    const style = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    if (style.position !== 'fixed' || !r.width || !r.height) continue;
    if (!window.__fixedIds.has(el)) window.__fixedIds.set(el, (window.__fixedCount += 1));
    fixed[window.__fixedIds.get(el)] = [r.left, r.top];
  }
  const active = document.activeElement;
  const box = document.querySelector('.ui-assistant-window, .ui-assistant-launcher')?.getBoundingClientRect();
  return {
    sideways: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    cls: window.__cls ?? 0,
    fixed,
    inPart: Boolean(document.querySelector(part)?.contains(active)),
    focus: active?.getAttribute('aria-label') || active?.textContent?.trim() || null,
    outside: Boolean(box) && (box.left < 0 || box.top < 0 || box.right > innerWidth || box.bottom > innerHeight),
    small: matchMedia('(pointer: coarse)').matches ? [...document.querySelectorAll('.ui-assistant .ui-btn, .ui-assistant-window .ui-btn, .ui-assistant-launcher .ui-btn, .ui-app__tools .ui-dropdown__trigger, .ui-app__tools > .ui-btn')]
      .filter((el) => { const zone = getComputedStyle(el, '::after'); return parseFloat(zone.width) < 44 || parseFloat(zone.height) < 44; })
      .map((el) => el.getAttribute('aria-label') || el.textContent.trim().slice(0, 20)) : [],
    rest: (() => { const ask = document.querySelector('.ui-assistant > .ui-assistant__ask'); return ask ? Math.round(innerHeight - ask.getBoundingClientRect().bottom) : null; })(),
    send: (() => {
      const button = document.querySelector('.ui-assistant__form > .ui-btn')?.getBoundingClientRect();
      const field = document.querySelector('.ui-assistant__form textarea')?.getBoundingClientRect();
      return button && field ? [Math.round(field.right - button.right), Math.round(field.bottom - button.bottom)] : null;
    })(),
    atEnd: (() => {
      const el = document.querySelector('.ui-assistant-window__body') ?? document.scrollingElement;
      return el.scrollHeight - el.scrollTop - el.clientHeight < 2;
    })(),
    scrolled: Math.round((document.querySelector('.ui-assistant-window__body') ?? document.scrollingElement).scrollTop),
  };
};

async function open(browser, options, port, story) {
  const ctx = await browser.newContext({ ...options, timezoneId: 'UTC' });
  const page = await ctx.newPage();
  await page.goto(`http://127.0.0.1:${port}/iframe.html?id=react-assistant-dock--${story}&viewMode=story&globals=theme:light`, { waitUntil: 'load' });
  await page.locator('.ui-assistant, .ui-assistant-launcher').first().waitFor();
  await page.evaluate(() => document.fonts.ready);
  await page.addScriptTag({ path: env.UI_WEB_VITALS });
  await page.evaluate(() => window.webVitals.onCLS((m) => { window.__cls = m.value; }, { reportAllChanges: true }));
  return { ctx, page };
}

async function step(page, name, before, part) {
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished)));
  const after = await page.evaluate(readPage, part ?? 'body');
  assert.equal(after.sideways, false, `${name}: the page scrolls sideways`);
  assert.ok(after.cls < 0.1, `${name}: layout shift ${after.cls}`);
  for (const [id, [x, y]] of Object.entries(before.fixed)) {
    if (!after.fixed[id]) continue;
    const [x2, y2] = after.fixed[id];
    assert.ok(Math.abs(x2 - x) <= 1 && Math.abs(y2 - y) <= 1, `${name}: fixed element ${id} moved from ${x},${y} to ${x2},${y2}`);
  }
  if (part) assert.ok(after.inPart, `${name}: the focus left ${part}`);
  assert.equal(after.outside, false, `${name}: the assistant runs past the screen edge`);
  assert.deepEqual(after.small, [], `${name}: a target has no 44 px tap layer`);
  if (after.send) assert.deepEqual(after.send, [12, 12], `${name}: Send does not stand 12 px inside the message box`);
  return after;
}

async function press(page, locator, how) {
  if (how === 'key') {
    await locator.focus();
    await page.keyboard.press('Enter');
  } else if (how === 'tap') {
    await locator.tap();
  } else {
    await locator.click();
  }
}

async function send(page, how, scope) {
  const box = scope.getByRole('textbox', { name: 'Message' });
  if (how === 'key') await box.focus();
  else await press(page, box, how);
  await page.keyboard.type(QUESTION);
  if (how === 'key') await page.keyboard.press('Enter');
  else await press(page, scope.getByRole('button', { name: 'Send' }), how);
  await scope.getByText(QUESTION).waitFor();
}

async function walkPage(page, name, how) {
  const dock = page.locator('.ui-assistant');
  let state = await step(page, `${name}, load`, await page.evaluate(readPage, 'body'));
  const rest = state.rest;
  assert.equal(rest, 16, `${name}: the message box rests ${rest} px over the screen bottom`);
  const [historyLook, newChatLook] = await page.locator('.ui-app__tools > *').evaluateAll((els) => els.map((el) => {
    const style = getComputedStyle(el.matches('button') ? el : el.querySelector('button'));
    return [style.fontWeight, style.paddingTop, style.paddingInlineStart, style.paddingInlineEnd, style.height];
  }));
  assert.deepEqual(historyLook, newChatLook, `${name}: History and New chat differ in weight, padding or height`);
  await send(page, how, dock);
  state = await step(page, `${name}, send`, state, '.ui-assistant');
  assert.equal(state.rest, rest, `${name}: the message box moved when the question went out`);
  assert.equal(state.focus, 'Message', `${name}: Send does not keep the focus in the message box`);
  await dock.getByRole('button', { name: 'Stop' }).waitFor();
  await dock.locator('.ui-assistant__answer[aria-busy="false"]').waitFor({ timeout: 10_000 });
  state = await step(page, `${name}, answered`, state, '.ui-assistant');
  assert.equal(state.rest, rest, `${name}: the message box moved when the answer came`);
  assert.match(await dock.locator('.ui-assistant__answer').textContent(), /^Three invoices are overdue/, `${name}: the whole answer does not show`);
  await dock.getByRole('button', { name: 'Send' }).waitFor();

  const history = page.getByRole('button', { name: 'History' });
  await press(page, history, how);
  const panel = page.getByRole('dialog', { name: 'History' });
  await panel.waitFor();
  state = await step(page, `${name}, History`, state, '[role="dialog"]');
  await page.keyboard.press('ArrowDown');
  state = await step(page, `${name}, History ArrowDown`, state, '[role="dialog"]');
  await page.keyboard.press('Escape');
  await panel.waitFor({ state: 'detached' });
  state = await step(page, `${name}, History Escape`, state);
  assert.equal(state.focus, 'History', `${name}: Escape does not give the focus back to History`);
}

async function walkWindow(page, name, how) {
  const launcher = page.getByRole('button', { name: 'Ask assistant' });
  const window = page.getByRole('region', { name: 'Assistant' });
  let state = await step(page, `${name}, load`, await page.evaluate(readPage, 'body'));
  await press(page, launcher, how);
  await window.waitFor();
  state = await step(page, `${name}, open`, state, '.ui-assistant-window');
  assert.equal(state.focus, 'Message', `${name}: the window does not put the focus in the message box`);
  const motion = await page.locator('.ui-assistant-window').evaluate((el) => {
    const style = getComputedStyle(el);
    return { props: style.transitionProperty, ms: parseFloat(style.transitionDuration) * 1000 };
  });
  const reduced = await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  if (reduced) assert.ok(motion.ms < 1, `${name}: the window moves under reduced motion`);
  else assert.ok(/opacity/.test(motion.props) && motion.ms >= 100, `${name}: the window opens and closes with no kit motion`);
  await send(page, how, window);
  state = await step(page, `${name}, send`, state, '.ui-assistant-window');
  await window.getByRole('status').waitFor();
  await press(page, window.getByRole('button', { name: 'Stop' }), how);
  await window.getByRole('button', { name: 'Send' }).waitFor();
  state = await step(page, `${name}, Stop`, state, '.ui-assistant-window');
  assert.equal(state.focus, 'Message', `${name}: Stop does not give the focus back to the message box`);
  await page.keyboard.press('Escape');
  await page.locator('.ui-assistant-window').waitFor({ state: 'detached' });
  state = await step(page, `${name}, Escape`, state);
  assert.equal(state.focus, 'Ask assistant', `${name}: Escape does not give the focus back to Ask assistant`);

  await press(page, launcher, how);
  await window.waitFor();
  state = await step(page, `${name}, open again`, state, '.ui-assistant-window');
  await press(page, window.getByRole('button', { name: 'Collapse' }), how);
  await page.locator('.ui-assistant-window').waitFor({ state: 'detached' });
  state = await step(page, `${name}, Collapse`, state);
  assert.equal(state.focus, 'Ask assistant', `${name}: Collapse does not give the focus back to Ask assistant`);
}

const toEnd = (page) => page.waitForFunction(() => {
  const el = document.scrollingElement;
  return el.scrollHeight - el.scrollTop - el.clientHeight < 2;
}, null, { timeout: 5_000 });

async function walkLong(page, name, how) {
  const dock = page.locator('.ui-assistant');
  await toEnd(page);
  let state = await step(page, `${name}, load at the newest turn`, await page.evaluate(readPage, 'body'));
  await send(page, how, dock);
  await toEnd(page);
  state = await step(page, `${name}, send follows`, state, '.ui-assistant');
  assert.equal(state.rest, 16, `${name}: the message box left the screen bottom in a long thread`);
  await dock.getByRole('button', { name: 'Send' }).waitFor({ timeout: 10_000 });
  await page.mouse.wheel(0, -600);
  await page.waitForFunction(() => document.scrollingElement.scrollTop < document.scrollingElement.scrollHeight - innerHeight - 100);
  state = await step(page, `${name}, scrolled up`, state);
  const held = state.scrolled;
  await dock.getByRole('textbox', { name: 'Message' }).focus();
  await page.keyboard.type('Which client paid last?');
  await page.keyboard.press('Enter');
  await dock.getByText('Which client paid last?').waitFor({ state: 'attached' });
  state = await step(page, `${name}, send held`, state, '.ui-assistant');
  assert.ok(Math.abs(state.scrolled - held) <= 1, `${name}: the thread moved from ${held} to ${state.scrolled} after the reader scrolled up`);
}

let pw = null;
try { pw = await import(env.UI_PLAYWRIGHT || 'playwright'); } catch { pw = null; }

test('the assistant sends, stops, shows History and opens its window, and keeps the focus and the page still, by key, by pointer and under reduced motion on each device',
  { skip: !mode && 'set ASSISTANT_DOCK=1, or ASSISTANT_DOCK=phone' },
  async () => {
    assert.ok(pw, 'no Playwright could be resolved: point UI_PLAYWRIGHT at its index.mjs');
    assert.ok(env.UI_WEB_VITALS && existsSync(env.UI_WEB_VITALS),
      'point UI_WEB_VITALS at web-vitals/dist/web-vitals.iife.js');
    assert.ok(existsSync(path.join(built, 'iframe.html')), 'storybook-static is not built: run `npm run build-storybook`');
    const serve = spawn(process.execPath, [path.join(root, 'scripts/evidence/serve.mjs'), built], { stdio: ['ignore', 'pipe', 'inherit'] });
    const port = await new Promise((resolve, reject) => {
      serve.stdout.once('data', (d) => resolve(Number(String(d).trim())));
      serve.once('error', reject);
    });
    let browser = null;
    let walked = 0;
    try {
      browser = await pw.chromium.launch({ executablePath: env.UI_CHROME });
      for (const [device, options] of matrix(pw)) {
        assert.ok(options, `${device}: Playwright has no such device`);
        const runs = [['key', 'no-preference'], [options.hasTouch ? 'tap' : 'click', 'no-preference'], ['click', 'reduce']];
        for (const [how, motion] of runs) {
          for (const [story, walk] of [['empty', walkPage], ['launcher', walkWindow], ['long-thread', walkLong]]) {
            const { ctx, page } = await open(browser, { ...options, reducedMotion: motion }, port, story);
            try {
              await walk(page, `${device}, ${story}, ${how}, ${motion}`, how);
              walked += 1;
            } finally {
              await ctx.close();
            }
          }
        }
      }
    } finally {
      await browser?.close();
      serve.kill();
    }
    assert.equal(walked, matrix(pw).length * 9, 'a device was not walked');
  });
