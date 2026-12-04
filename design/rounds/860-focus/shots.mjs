// Makes the pictures of the round from prototype.html: screen.png and one comparison picture for each theme.
// Run from the repository root, after build.mjs:
//   UI_PLAYWRIGHT=…/playwright/index.mjs node design/rounds/860-focus/shots.mjs
// Each frame is a crop of the real page with the focus on one control. The Tab key moved the focus there.
// Limits: Chromium only, width 1280, default accent. The high-contrast picture is Chromium's emulation
// of the system mode with its light palette, not the copy that the switch in the page shows.
import { writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';

const { chromium } = await import(process.env.UI_PLAYWRIGHT);
const here = (file) => fileURLToPath(new URL(file, import.meta.url));
const proto = pathToFileURL(here('prototype.html')).href;

const STYLES = [['ring', 'Ink ring'], ['edge', 'Ink edge'], ['keep', 'Purple ring']];
const MODES = [
  ['light', 'light theme', {}],
  ['dark', 'dark theme', {}],
  ['contrast', 'system high-contrast mode, as Chromium emulates it', { forcedColors: 'active' }],
];
// The stops that the pictures show: the selector, the name of the frame, and the box that the crop keeps.
const FRAMES = [
  ['input.ui-input', 'Text field', ''],
  ['select', 'Select', ''],
  ['.ui-dropdown__trigger', 'Dropdown trigger', ''],
  ['.ui-dropdown__item.is-selected', 'Chosen row of an open menu', '.ui-dropdown__menu, .ui-dropdown__panel'],
  ['input[type="radio"]', 'Radio, selected', 'label'],
  ['input[type="checkbox"]', 'Checkbox, selected', 'label'],
  ['main .ui-seg [role="radio"]', 'Segmented, selected option', '.ui-seg'],
  ['.ui-btn--primary', 'Main button', ''],
  ['.ui-btn--soft', 'Soft button', ''],
  ['.ui-btn--ghost:not(.ui-pager__step)', 'Ghost button', ''],
  ['p > a', 'Link', ''],
  ['[role="tab"]', 'Tab, selected', ''],
  ['.ui-btn--link', 'Row action, with the pointer on the row', 'tr'],
  ['.ui-pager__step', 'Pager step', '.ui-pager'],
];
const PAD = 8;
const WIDTH = 372;

const settle = (page) => page.evaluate(async () => {
  await Promise.all(document.getAnimations().map((animation) => animation.finished.catch(() => {})));
  await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
});

const open = async (browser, style, theme, options = {}, viewport = { width: 1280, height: 1600 }) => {
  const context = await browser.newContext({ viewport, deviceScaleFactor: 2, reducedMotion: 'reduce', colorScheme: theme, ...options });
  const page = await context.newPage();
  await page.goto(`${proto}#${style}`);
  await page.waitForSelector('h1');
  await page.evaluate((value) => { document.documentElement.dataset.theme = value; }, theme);
  await page.evaluate(() => document.fonts.ready);
  await settle(page);
  return { context, page };
};

// The frame of the focused element, or null when the focus is on a stop that no picture shows.
const frame = async (page, done) => {
  const found = await page.evaluate(({ frames, pad, width }) => {
    const el = document.activeElement;
    const at = frames.findIndex(([selector]) => el.matches(selector));
    if (at === -1 || !el.matches(':focus-visible')) return null;
    const box = el.getBoundingClientRect();
    const around = frames[at][2] ? el.closest(frames[at][2])?.getBoundingClientRect() : null;
    const right = Math.max(box.right, Math.min(around?.right ?? box.right, box.left + width - 2 * pad));
    const left = around && around.right - box.right < pad ? Math.max(around.left, box.right - width + 2 * pad) : box.left;
    return { at, x: left - pad, y: box.top - pad, width: Math.min(right - left + 2 * pad, width), height: box.height + 2 * pad, mid: [box.left - 120, box.top + box.height / 2] };
  }, { frames: FRAMES, pad: PAD, width: WIDTH });
  if (!found || done.has(found.at)) return null;
  if (FRAMES[found.at][2] === 'tr') { await page.mouse.move(...found.mid); await settle(page); }
  const shot = await page.screenshot({ clip: { x: found.x, y: found.y, width: found.width, height: found.height } });
  await page.mouse.move(0, 0);
  return { at: found.at, width: found.width, height: found.height, data: shot.toString('base64') };
};

const walk = async (page) => {
  const frames = new Map();
  for (let press = 0; press < 60 && frames.size < FRAMES.length; press += 1) {
    await page.keyboard.press('Tab');
    await settle(page);
    const shot = await frame(page, frames);
    if (shot) frames.set(shot.at, shot);
    if (await page.evaluate(() => document.activeElement.matches('.ui-dropdown__trigger'))) {
      await page.keyboard.press('Enter');
      await settle(page);
      for (let down = 0; down < 2; down += 1) {
        await page.keyboard.press('ArrowDown');
        await settle(page);
        const row = await frame(page, frames);
        if (row) frames.set(row.at, row);
      }
      await page.keyboard.press('Escape');
      await settle(page);
    }
  }
  return frames;
};

const sheet = (title, columns, dark) => `<!doctype html><meta charset="utf-8"><style>
  body { margin: 0; padding: 28px 32px 32px; width: max-content; font: 14px/1.4 system-ui, sans-serif; color: ${dark ? '#e9e7f0' : '#1a1e27'}; background: ${dark ? '#0e0d14' : '#ffffff'}; }
  h1 { margin: 0 0 20px; font-size: 20px; }
  table { border-collapse: collapse; }
  th { padding: 0 12px 10px; text-align: left; font-size: 15px; }
  td { padding: 6px 12px; vertical-align: middle; }
  td:first-child, th:first-child { padding-left: 0; width: 190px; font-weight: 400; }
  img { display: block; }
</style>
<h1>${title}</h1>
<table>
<tr><th></th>${STYLES.map(([, label]) => `<th>${label}</th>`).join('')}</tr>
${FRAMES.map(([, name], at) => `<tr><td>${name}</td>${columns.map((frames) => {
    const shot = frames.get(at);
    return `<td>${shot ? `<img alt="" width="${shot.width}" height="${shot.height}" src="data:image/png;base64,${shot.data}">` : 'not reached'}</td>`;
  }).join('')}</tr>`).join('\n')}
</table>`;

const browser = await chromium.launch(process.env.UI_CHROME ? { executablePath: process.env.UI_CHROME } : {});
const failures = [];

for (const [mode, label, options] of MODES) {
  const theme = mode === 'dark' ? 'dark' : 'light';
  const columns = [];
  for (const [style, name] of STYLES) {
    const { context, page } = await open(browser, style, theme, options);
    const frames = await walk(page);
    for (const [at, [, frameName]] of FRAMES.entries()) if (!frames.has(at)) failures.push(`${name}, ${label}: no frame for "${frameName}"`);
    columns.push(frames);
    await context.close();
  }
  const context = await browser.newContext({ viewport: { width: 1400, height: 900 }, deviceScaleFactor: 2 });
  const page = await context.newPage();
  await page.setContent(sheet(`Keyboard focus on each control, ${label}`, columns, mode === 'dark'));
  await page.locator('body').screenshot({ path: here(`compare-${mode}.png`) });
  await context.close();
}

// screen.png: the page at the laptop size, with the focus on the first field.
{
  const { context, page } = await open(browser, 'ring', 'light', {}, { width: 1280, height: 800 });
  for (let press = 0; press < 3; press += 1) await page.keyboard.press('Tab');
  await settle(page);
  writeFileSync(here('screen.png'), await page.screenshot());
  await context.close();
}

await browser.close();
if (failures.length) { console.error(failures.join('\n')); process.exit(1); }
console.log('screen.png, compare-light.png, compare-dark.png, compare-contrast.png');
