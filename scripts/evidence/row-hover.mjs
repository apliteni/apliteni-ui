import { readFile, mkdir } from 'node:fs/promises';
import path from 'node:path';

const { chromium } = await import(process.env.UI_PLAYWRIGHT || 'playwright');

const [built, outDir, tag = 'row-hover'] = process.argv.slice(2);
if (!built || !outDir) {
  console.error('usage: node scripts/evidence/row-hover.mjs <storybook-static> <outDir> [tag]');
  process.exit(2);
}
await mkdir(outDir, { recursive: true });

const SIZES = [[390, 844], [844, 390], [820, 1180], [1280, 800], [1920, 1080], [360, 800], [466, 678], [984, 1016], [1536, 864], [2560, 1440]];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png' };
const ORIGIN = 'http://storybook.test';

const browser = await chromium.launch({ executablePath: process.env.UI_CHROME });

async function hovered({ width, height, theme, scale = 1, row = 'Test plan', forced = false, narrow = false, ring = false }) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale, timezoneId: 'UTC', forcedColors: forced ? 'active' : 'none' });
  await ctx.route(`${ORIGIN}/**`, async (route) => {
    const file = path.join(built, decodeURIComponent(new URL(route.request().url()).pathname));
    try {
      await route.fulfill({ body: await readFile(file), contentType: TYPES[path.extname(file)] || 'application/octet-stream' });
    } catch {
      await route.fulfill({ status: 404 });
    }
  });
  const page = await ctx.newPage();
  await page.goto(`${ORIGIN}/iframe.html?id=apps-selected-rows--default&viewMode=story&globals=theme:${theme}`);
  const target = page.getByRole('row', { name: new RegExp(row) });
  await target.waitFor();
  await page.evaluate(() => document.fonts.ready);
  await target.scrollIntoViewIfNeeded();
  const frame = page.locator('.ui-table-scroll');
  if (narrow) await frame.evaluate((el) => { el.closest('.ui-card').style.maxWidth = '430px'; });
  if (narrow && !ring) await frame.evaluate((el) => { el.scrollLeft = 30; });
  while (ring && !(await frame.evaluate((el) => el === document.activeElement))) await page.keyboard.press('Tab');
  await target.hover();
  return { ctx, page, target };
}

async function save(page, name, clip) {
  await page.screenshot({ path: path.join(outDir, `${tag}-${name}.png`), clip });
  console.log(`  ${tag}-${name}.png`);
}

try {
  for (const [width, height] of SIZES) {
    const { ctx, page } = await hovered({ width, height, theme: 'dark' });
    await save(page, `dark-${width}x${height}`);
    await ctx.close();
  }
  for (const theme of ['dark', 'light']) {
    for (const [name, row, forced, narrow, ring] of [['ends', 'Test plan', false], ['beside-selected', 'Access checklist', false], ['forced', 'Test plan', true], ['scrolled', 'Test plan', false, true], ['ring', 'Test plan', false, true, true]]) {
      if (forced && theme === 'light') continue;
      const { ctx, page, target } = await hovered({ width: 1280, height: 800, theme, scale: 2, row, forced, narrow, ring });
      const frame = await page.locator('.ui-table-scroll').boundingBox();
      const box = await target.boundingBox();
      await save(page, `${theme}-${name}`, { x: frame.x, y: box.y - 60, width: frame.width, height: box.height + 120 });
      await ctx.close();
    }
  }
} finally {
  await browser.close();
}
