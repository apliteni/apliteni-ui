// Takes the pictures of the round: screen.png and one comparison sheet for each theme.
// Run from the repository root, after build.mjs:
//   UI_PLAYWRIGHT=…/playwright/index.mjs node design/rounds/check-hover/shots.mjs
// Each sheet has one row for each control state and one column for each hover option, next to the
// same control at rest. Each cell is a crop of the prototype with the real pointer on the control.
// The script also checks that the page does not scroll sideways at the 5 round sizes.
import { fileURLToPath } from 'node:url';

const here = (file) => fileURLToPath(new URL(file, import.meta.url));
const { chromium } = await import(process.env.UI_PLAYWRIGHT);
const url = (option) => `file://${here('prototype.html')}#${option}`;

const THEMES = ['light', 'dark'];
const COLUMNS = [['rest', 'At rest'], ['row', 'Row'], ['edge', 'Edge'], ['disc', 'Disc']];
const SIZES = { phone: [390, 844], 'phone-landscape': [844, 390], tablet: [820, 1180], laptop: [1280, 800], large: [1920, 1080] };
const probe = (name) => `[data-probe="${name}"]`;
const words = (name) => `${probe(name)} + span`;
// Each state: its name, the element under the pointer, the element that the crop frames, the crop
// width, and the room above and below the frame. A width of 0 takes the width of the frame.
const STATES = [
  ['Unchecked box', words('list-off'), `label:has(${probe('list-off')})`, 250, 12],
  ['Checked box', words('list-on'), `.ui-check-item:has(${probe('list-on')})`, 250, 12],
  ['Unchecked radio', words('radio-off'), `label:has(${probe('radio-off')})`, 250, 12],
  ['Checked radio', words('radio-on'), `label:has(${probe('radio-on')})`, 250, 12],
  ['Box with the focus ring', words('list-focus'), `label:has(${probe('list-focus')})`, 250, 12],
  ['Table row, unchecked', probe('table-off'), `tr:has(${probe('table-off')})`, 250, 0],
  ['Table row, checked', probe('table-on'), `tr:has(${probe('table-on')})`, 250, 0],
  ['Block, unchecked', words('block-off'), `.ui-check-item:has(${probe('block-off')})`, 0, 4],
  ['Block, chosen', words('block-on'), `.ui-check-item:has(${probe('block-on')})`, 0, 4],
];
const PAD = 12;

const browser = await chromium.launch();
const settle = (page) => page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
async function open(page, option, theme) {
  // A change of the hash alone does not load the file again, so the page leaves it first.
  await page.goto('about:blank');
  await page.goto(url(option));
  await page.evaluate((value) => { document.documentElement.dataset.theme = value; }, theme);
  await page.evaluate(() => document.fonts.ready);
  await page.mouse.move(2, 2);
  await settle(page);
}

// -- No sideways scroll at the round sizes --
for (const [name, [width, height]] of Object.entries(SIZES)) {
  const page = await browser.newPage({ viewport: { width, height } });
  await open(page, 'row', 'light');
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  console.log(`${name} ${width}x${height}: ${wide > 0 ? `scrolls sideways by ${wide}px` : 'no sideways scroll'}`);
  if (wide > 0) process.exitCode = 1;
  await page.close();
}

// -- The comparison sheets --
const page = await browser.newPage({ viewport: { width: 1280, height: 1200 }, deviceScaleFactor: 2 });
for (const theme of THEMES) {
  const cells = {};
  for (const [option] of COLUMNS) {
    await open(page, option === 'rest' ? 'row' : option, theme);
    for (const [state, pointer, frame, wide, room] of STATES) {
      if (option === 'rest') await page.mouse.move(2, 2);
      else await page.hover(pointer);
      await settle(page);
      const rect = await page.evaluate((selector) => {
        const { x, y, width, height } = document.querySelector(selector).getBoundingClientRect();
        return { x, y, width, height };
      }, frame);
      const width = wide || rect.width + 2 * PAD;
      // A table row has no room around it, so its crop starts on the row.
      const clip = { x: rect.x - (room ? PAD : 0), y: rect.y - room, width, height: rect.height + 2 * room };
      cells[`${state}/${option}`] = { data: (await page.screenshot({ clip })).toString('base64'), width, height: clip.height };
    }
  }
  // The sheet is drawn on the prototype's own page, so it has the kit's tokens and fonts.
  await open(page, 'row', theme);
  await page.evaluate(({ columns, states, shots }) => {
    const head = columns.map(([, title]) => `<th scope="col">${title}</th>`).join('');
    const rows = states.map(([state]) => `<tr><th scope="row">${state}</th>${columns.map(([option]) => {
      const shot = shots[`${state}/${option}`];
      return `<td><img alt="" width="${shot.width}" height="${shot.height}" src="data:image/png;base64,${shot.data}"></td>`;
    }).join('')}</tr>`).join('');
    document.body.innerHTML = `<table class="sheet"><caption>Pointer on each control, ${document.documentElement.dataset.theme} theme</caption><thead><tr><td></td>${head}</tr></thead><tbody>${rows}</tbody></table>`;
    const style = document.head.appendChild(document.createElement('style'));
    style.textContent = `
      body { display: inline-block; padding: var(--space-6); background: var(--surface); }
      .sheet { border-collapse: collapse; }
      .sheet caption { padding-bottom: var(--space-4); text-align: left; font-size: var(--text-lg); font-weight: var(--weight-semibold); color: var(--strong); }
      .sheet th { padding: var(--space-2) var(--space-4) var(--space-2) 0; text-align: left; font-size: var(--text-sm); font-weight: var(--weight-medium); color: var(--strong); white-space: nowrap; }
      .sheet thead th { padding-left: var(--space-3); }
      .sheet td { padding: var(--space-1); }
      .sheet tbody :is(th, td) { border-top: 1px solid var(--border); }
      .sheet img { display: block; }`;
  }, { columns: COLUMNS, states: STATES, shots: cells });
  await page.evaluate(() => Promise.all([...document.images].map((img) => img.decode())));
  await (await page.$('body')).screenshot({ path: here(`compare-${theme}.png`) });
  console.log(`compare-${theme}.png`);
}
await page.close();

// -- The screen: the recommended option, with the pointer on a checked row --
const screen = await browser.newPage({ viewport: { width: 1280, height: 800 } });
await open(screen, 'row', 'light');
await screen.hover(words('list-on'));
await settle(screen);
await screen.screenshot({ path: here('screen.png') });
console.log('screen.png');
await browser.close();
