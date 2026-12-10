/* The rig behind stories/tap-zone.test.js: every story's markup, put in front of
 * a real browser at one viewport, and asked where each tap lands.
 *
 * It is here rather than in the gate because the gate is an argument about three
 * numbers and this file is the apparatus that produces them. The apparatus is
 * worth reading on its own: a hit zone is a claim about geometry that no
 * stylesheet reading can settle, and JSDOM — which every other gate in this tree
 * runs on — lays nothing out, so `getBoundingClientRect` there is four zeroes.
 *
 * Nothing is asserted here. The gate next door does the asserting.
 *
 * why: docs/foundations.md#a-tap-reaches-the-floor-on-a-touch-screen
 */
import path from 'node:path';
import { existsSync, readFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { markup, liveMarkup } from './react-markup.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

/** The kit's full stylesheet, @imports resolved, because setContent has no server. */
export function kitStylesheet({ without = [] } = {}) {
  const index = readFileSync(path.join(root, 'src/index.css'), 'utf8');
  const parts = [...index.matchAll(/@import\s+["']\.\/([^"']+)["']/g)].map((m) => m[1]);
  const kit = parts
    .filter((rel) => !without.includes(rel))
    .map((rel) => readFileSync(path.join(root, 'src', rel), 'utf8'))
    .join('\n');
  // The React bundle's own component sheets (Modal, DatePicker, …) — the rx-*
  // geometry the kit's index.css never had. Its re-emitted copies of the kit's
  // src/styles sheets are dropped: the kit read each already, and a second copy
  // would defeat the `without` strip and the mutation tests that edit one copy.
  const react = readFileSync(path.join(root, 'react/dist/index.css'), 'utf8');
  const kept = react
    .split(/^(?=\/\* (?:\.\.\/src\/styles|src)\/[^/]+\.css \*\/$)/m)
    .filter((part) => /^\/\* src\/[^/]+\.css \*\/$/.test(part.trimStart().split('\n')[0]))
    .join('');
  return `${kit}\n${kept}`;
}

export async function storySubjects({ theme = 'dark' } = {}) {
  const built = path.join(root, 'storybook-static');
  const iframe = path.join(built, 'iframe.html');
  const problems = [];
  if (!existsSync(iframe)) {
    problems.push('storybook-static/iframe.html is not built: run `npm run build-storybook` first');
    return { subjects: [], problems };
  }
  const pw = await playwright();
  if (!pw) {
    problems.push('no Playwright could be resolved — point UI_PLAYWRIGHT at one');
    return { subjects: [], problems };
  }
  const index = JSON.parse(readFileSync(path.join(built, 'index.json'), 'utf8'));
  // Every served story. The Foundations and Guidelines reading pages draw kit
  // parts too — and the Drawers and Accessibility minimums pages hold the tap-zone
  // specimens the gate must measure — so they are subjects, not documentation to
  // skip. The React components, the Components pages and the apps-* showcases are
  // the rest of it.
  const ids = Object.entries(index.entries)
    .map(([id]) => id)
    .sort();

  const serve = spawn(process.execPath, [
    path.join(root, 'scripts/evidence/serve.mjs'), built, iframe,
  ], { stdio: ['ignore', 'pipe', 'inherit'] });
  const port = await new Promise((resolve, reject) => {
    serve.stdout.once('data', (d) => resolve(Number(String(d).trim())));
    serve.once('error', reject);
  });

  const browser = await pw.chromium.launch({ executablePath: process.env.UI_CHROME });
  const subjects = [];
  try {
    for (const id of ids) {
      const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
      try {
        await page.goto(`http://127.0.0.1:${port}/iframe.html?id=${id}&viewMode=story&globals=theme:${theme}`, { waitUntil: 'load' });
        // A story draws into #storybook-root, or — a Toast, a Modal, a Drawer — a
        // portal lands in <body> and the root stays empty. Wait for either, so a
        // portal story is not read as one that rendered nothing. Storybook's own
        // chrome carries `sb-` classes or a `storybook*` id and is never the story.
        await page.waitForFunction(() => {
          const chrome = (el) => (el.id || '').startsWith('storybook')
            || /(^|\s)sb-/.test(typeof el.className === 'string' ? el.className : '');
          const root = document.getElementById('storybook-root');
          if (root && root.childElementCount > 0) return true;
          for (const el of document.body.children) {
            if (el === root || el.tagName === 'SCRIPT' || el.tagName === 'STYLE') continue;
            if (!chrome(el)) return true;
          }
          return false;
        }, { timeout: 10000 });
        // Effects that push content into a portal run after the first paint; wait one
        // frame so the capture holds what the reader sees, not the pre-effect DOM.
        await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
        const html = await page.evaluate(() => {
          const chrome = (el) => (el.id || '').startsWith('storybook')
            || /(^|\s)sb-/.test(typeof el.className === 'string' ? el.className : '');
          const root = document.getElementById('storybook-root');
          const parts = [root ? root.innerHTML : ''];
          for (const el of document.body.children) {
            if (el === root || el.tagName === 'SCRIPT' || el.tagName === 'STYLE') continue;
            if (chrome(el)) continue;
            parts.push(el.outerHTML);
          }
          return parts.join('');
        });
        if (html.trim()) subjects.push({ id, html });
        else problems.push(`${id} → rendered nothing`);
      } catch (err) {
        problems.push(`${id} → render threw: ${err && err.message}`);
      }
      await page.close();
    }
  } finally {
    await browser.close();
    serve.kill();
  }
  return { subjects, problems };
}

/**
 * Rows of controls the kit ships that NO story renders on screen — a confirm's
 * two answers, a drawer's footer, an empty state's actions — plus two rows a
 * consumer would write with kit buttons and no help from this sheet.
 *
 * The sweep above is the coverage for everything a story shows. These are the
 * gap in it, and the gap had a defect in it: #488's review measured the
 * confirm's `Keep the workspace` losing a pixel of its own box to
 * `Delete it permanently`, because the dialog is closed in every story and
 * nothing ever looked at it. Each one is built from the kit's own factories at
 * a width where it wraps, so the fixture is the component and not a drawing of
 * it; the two consumer rows are deliberately packed at --space-2, which is
 * where an optimistic default clearance does its damage.
 */
/** The stat band cases that the gate measures: each variant in each container. */
export const STAT_VARIANTS = ['open', 'band', 'tiles'];
export const STAT_PLACES = ['stack', 'card-stack', 'body', 'card'];
/** And an open band in each Card that sets its own padding or paint. */
export const STAT_CARDS = [['pad-lg', { pad: 'lg' }], ['accent', { variant: 'accent' }], ['live', { variant: 'live' }]];

export async function rowFixtures() {
  const row = (id, html, style = '', theme) =>
    ({ id: `fixture:${id}`, html: `<div style="padding:16px;${style}">${html}</div>`, theme });
  const btn = (label, variant, size, more = {}) =>
    `<button type="button" class="ui-btn ui-btn--${variant} ui-btn--${size}"${more.iconOnly ? ' aria-label="' + label + '"' : ''}>${more.iconOnly ? '' : '<span class="ui-btn__label-slot"><span class="ui-btn__label">' + label + '</span></span>'}</button>`;

  // The kit's own rows, each one opened by this sheet at the phone step. The
  // React components render them, mounted where a portal lands in <body>.
  const confirm = await liveMarkup(({ h, kit }) => h(kit.Confirm, {
    open: true, title: 'Delete this workspace?', body: 'Everything in it goes with it, and nothing comes back.',
    confirmLabel: 'Delete it permanently', cancelLabel: 'Keep the workspace', onConfirm() {}, onCancel() {},
  }));
  const empty = await markup(({ h, kit }) => h(kit.EmptyState, {
    title: 'Nothing here yet',
    actions: [
      h(kit.Button, { key: 'import', variant: 'secondary', size: 'sm', children: 'Import a file' }),
      h(kit.Button, { key: 'add', variant: 'primary', size: 'sm', children: 'Add the first one' }),
    ],
  }));
  const toolbar = await markup(({ h, kit }) => h('div', { className: 'ui-toolbar' },
    h(kit.Button, { variant: 'secondary', size: 'sm', children: 'Filter' }),
    h(kit.Button, { variant: 'primary', size: 'sm', children: 'New report' }),
    h(kit.Button, { variant: 'secondary', size: 'sm', children: 'Export' }),
    h(kit.Dropdown, { pre: 'Period', value: 'Last 30 days', items: [{ label: 'Last 30 days' }, { label: 'This quarter' }] })));
  const snippet = await markup(({ h, kit }) => h(kit.Snippet, { code: 'npm i @apliteni/apliteni-ui', label: 'Install' }));
  const drawer = await liveMarkup(({ h, kit }) => h(kit.Drawer, { open: true, title: 'Edit the record', onClose() {},
    footer: [
      h(kit.Button, { key: 'discard', variant: 'secondary', size: 'sm', children: 'Discard' }),
      h(kit.Button, { key: 'save', variant: 'primary', size: 'sm', children: 'Save the record' }),
    ],
  }, h('p', null, 'One record.')));
  const cardRow = await markup(({ h, kit }) => h('div', { className: 'ui-card' },
    h('div', { className: 'ui-card__row' },
      h('span', null, 'Notify on first use'),
      h(kit.Switch, { checked: true, label: 'Notify' }))));
  // Two icon-only tools in one Card title row: 4px apart, two 44px layers met
  // inside the first button's box (#736).
  const cardTools = await markup(({ h, kit }) => h(kit.Card, { title: 'Cash in and out', tools: [
    h(kit.Button, { key: 'export', variant: 'ghost', size: 'sm', iconOnly: true, icon: 'download', 'aria-label': 'Export' }),
    h(kit.Button, { key: 'more', variant: 'ghost', size: 'sm', iconOnly: true, icon: 'moreHorizontal', 'aria-label': 'More actions' }),
  ] }));
  // A chart's wordless view switch in the card's tools: two 24px glyph pills in a
  // 32px track, each owning a 44px target that reads the tools' 20px clearance and
  // reaches past the pill's outer edge, never across the shared middle (#863/#867).
  const wordlessSwitch = await markup(({ h, kit }) => h(kit.Card, {
    title: 'Cash in and out',
    tools: [
      h(kit.Segmented, {
        label: 'View', value: 'chart', size: 'sm',
        options: [
          { value: 'chart', label: 'Chart', icon: 'chart', iconOnly: true },
          { value: 'table', label: 'Table', icon: 'table', iconOnly: true },
        ],
      }),
    ],
  }));
  // A folded open band whose values are links, and one whose trend is a target: two
  // neighbours of a change. The first change is the short `1%`, the narrowest that a
  // band draws (#849).
  const stat = (n, extra) => ({ label: `Figure ${n}`, value: `€ ${n},000`, delta: { value: n === 1 ? '1%' : '+4%', tooltip: 'vs. last year' }, ...extra });
  const statLinks = await markup(({ h, kit }) => h(kit.StatBand, { variant: 'open',
    stats: [1, 2, 3].map((n) => stat(n, { value: h('a', { href: `#${n}` }, `€ ${n},000`) })) }));
  const statTrend = await markup(({ h, kit }) => h(kit.StatBand, { variant: 'open',
    stats: [1, 2].map((n) => stat(n, { trend: h('a', { href: `#t${n}`, style: { display: 'block', height: 32 } }, `Trend ${n}`) })) }));
  // The third neighbour is the next block, a link flush under the band. Each variant in each
  // container that sets the room below a band, in both themes. A card is measured in a
  // .ui-stack, the container with the least room.
  const statPlaces = [];
  for (const variant of STAT_VARIANTS) {
    for (const place of STAT_PLACES) {
      const html = await markup(({ h, kit }) => {
        const band = h(kit.StatBand, { variant, stats: [1, 2, 3].map((n) => stat(n)) });
        const next = h('a', { href: '#next', style: { display: 'block' } }, 'Next block');
        if (place === 'card') return h('div', { className: 'ui-stack' }, h('div', { className: 'ui-card' }, band), next);
        return h('div', { className: place === 'stack' ? 'ui-stack' : place === 'card-stack' ? 'ui-card-stack' : 'ui-app__body' }, band, next);
      });
      for (const theme of ['dark', 'light']) statPlaces.push(row(`stat-${variant}-${place}-${theme}`, html, '', theme));
    }
  }
  for (const [name, props] of STAT_CARDS) {
    const html = await markup(({ h, kit }) => h('div', { className: 'ui-stack' },
      h(kit.Card, props, h(kit.StatBand, { variant: 'open', stats: [1, 2, 3].map((n) => stat(n)) })),
      h('a', { href: '#next', style: { display: 'block' } }, 'Next block')));
    for (const theme of ['dark', 'light']) statPlaces.push(row(`stat-card-${name}-${theme}`, html, '', theme));
  }

  return [
    row('stat-links', statLinks),
    row('stat-trend', statTrend),
    ...statPlaces,
    row('confirm', confirm),
    row('empty-actions', empty),
    row('toolbar', toolbar),
    row('snippet', snippet),
    row('drawer', drawer),
    row('card-row', cardRow),
    row('card-tools', cardTools),
    row('wordless-switch', wordlessSwitch),

    // The pair #488 names: a dense table's row actions, a labelled button
    // against an icon-only one in the same cell. Written out, because no story
    // puts both in one cell.
    row('table-actions', `<table class="ui-table"><tbody>`
      + [1, 2].map((n) => `<tr><td>Row ${n}</td><td class="ui-table__act">`
        + `${btn('Revoke', 'danger', 'sm')}`
        + `${btn('More actions', 'ghost', 'xs', { iconOnly: true })}`
        + `</td></tr>`).join('')
      + `</tbody></table>`),

    // A selectable table in each density (#619).
    ...['', ' ui-table--dense', ' ui-table--compact'].map((density) => row(
      `selectable${density.replace(' ui-table--', '-') || '-default'}`,
      `<table class="ui-table ui-table--hover${density}"><thead><tr>`
      + `<th scope="col" class="ui-table__selection"><input type="checkbox" aria-label="Select all"></th>`
      + `<th scope="col">Name</th><th scope="col" class="ui-table__num">Amount</th></tr></thead><tbody>`
      + ['Aster Systems', 'Birch Energy', 'Cedar Foods', 'Dune Retail'].map((n, i) => `<tr>`
        + `<td class="ui-table__selection"><input type="checkbox" aria-label="Select ${n}"></td>`
        + `<td>${n}</td><td class="ui-table__num">${(i + 1) * 120}</td></tr>`).join('')
      + `</tbody></table>`)),

    // Two a consumer would write. Nothing opens these, so nothing may grow
    // into them: the zones have to stay inside the drawn boxes.
    row('packed-row', `${btn('Cancel', 'secondary', 'sm')}${btn('Continue', 'primary', 'sm')}`,
      'display:flex;gap:8px;flex-wrap:wrap'),
    row('packed-stack', `${btn('Cancel', 'secondary', 'sm')}${btn('Continue', 'primary', 'sm')}`,
      'display:flex;flex-direction:column;align-items:flex-start;gap:8px'),
  ];
}

/**
 * The measurement, run inside the page by page.evaluate, so it closes over
 * nothing and every number it needs arrives as an argument.
 *
 * Three questions per target, all asked of `elementFromPoint` rather than read
 * off the CSS, so overlap, stacking, clipping, `pointer-events` and a scroll
 * container answer for themselves: the control's drawn box, whether the whole
 * `size`x`size` square centred on it is this control's, and which points ON its
 * drawn box belong to somebody else. The third is kept as points rather than a
 * count so the gate can ask whether a control LOST one it used to own.
 *
 * why: docs/foundations.md#a-tap-reaches-the-floor-on-a-touch-screen
 */
export const PROBE = ({ html, size, interior, families, within }) => {
  document.body.innerHTML = html;
  // A story's own <script> does not run from innerHTML; nothing here needs one.

  const SELECTOR = [
    'a[href]', 'button', 'input', 'select', 'textarea', 'summary',
    '[tabindex]:not([tabindex="-1"])',
    '[role="button"]', '[role="tab"]', '[role="menuitem"]', '[role="menuitemradio"]',
    '[role="option"]', '[role="switch"]', '[role="checkbox"]', '[role="radio"]',
    '[role="link"]',
    // The switch's own input is 0x0 and visually hidden; the label is the target.
    '.ui-switch',
    // A field's layer sits on its wrapper, a plain div with no role.
    '.ui-tap',
  ].join(',');

  // The part of a box that the ancestors which clip it leave drawn. A row a scroll panel
  // hides is not drawn there, so a tap on that point runs whatever is under the panel.
  // An ancestor clips only a box whose containing block chain passes through it, so an
  // absolute box skips static ancestors and a fixed box skips all of them.
  // Limit: clip-path, contain: paint, a transform that holds a fixed box, and the clip of
  // the body or the root are not read. #902
  const drawnBox = (el) => {
    let { left, top, right, bottom } = el.getBoundingClientRect();
    let mode = getComputedStyle(el).position;
    for (let a = el.parentElement; a && a !== document.body && mode !== 'fixed'; a = a.parentElement) {
      const c = getComputedStyle(a);
      if (mode === 'absolute' && c.position === 'static') continue;
      mode = c.position;
      const r = a.getBoundingClientRect();
      if (c.overflowX !== 'visible') {
        left = Math.max(left, r.left + a.clientLeft);
        right = Math.min(right, r.left + a.clientLeft + a.clientWidth);
      }
      if (c.overflowY !== 'visible') {
        top = Math.max(top, r.top + a.clientTop);
        bottom = Math.min(bottom, r.top + a.clientTop + a.clientHeight);
      }
    }
    return new DOMRect(left, top, Math.max(right - left, 0), Math.max(bottom - top, 0));
  };

  // How each ancestor that cuts the box across clips it: 'scroll' where the ancestor
  // scrolls on the inline axis, so a scroll reaches the rest, and 'clip' where it does
  // not. The same chain as drawnBox. Security review of PR 1015, finding 1 (#1009)
  const inlineCuts = (el) => {
    const out = [];
    const box = el.getBoundingClientRect();
    let mode = getComputedStyle(el).position;
    for (let a = el.parentElement; a && a !== document.body && mode !== 'fixed'; a = a.parentElement) {
      const c = getComputedStyle(a);
      if (mode === 'absolute' && c.position === 'static') continue;
      mode = c.position;
      if (c.overflowX === 'visible') continue;
      const r = a.getBoundingClientRect();
      const lo = r.left + a.clientLeft; const hi = lo + a.clientWidth;
      if (box.left >= lo - 0.5 && box.right <= hi + 0.5) continue;
      const scrolls = /^(auto|scroll)$/.test(c.overflowX) && a.scrollWidth > a.clientWidth;
      out.push(scrolls ? 'scroll' : 'clip');
    }
    return out;
  };

  const visible = (el) => {
    const c = getComputedStyle(el);
    if (c.display === 'none' || c.visibility === 'hidden') return false;
    if (Number.parseFloat(c.opacity || '1') === 0) return false;
    if (c.pointerEvents === 'none') return false;
    if (el.disabled || el.getAttribute('aria-disabled') === 'true') return false;
    if (el.closest('[hidden], [aria-hidden="true"]')) return false;
    const r = drawnBox(el);
    return r.width >= 1 && r.height >= 1;
  };

  const els = [...document.body.querySelectorAll(SELECTOR)].filter(visible);
  const index = new Map(els.map((el, i) => [el, i]));
  const boxes = els.map((el) => el.getBoundingClientRect());
  const drawn = els.map(drawnBox);

  /** Which target owns a point — the control a tap there would run. */
  const owner = (x, y) => {
    let el = document.elementFromPoint(x, y);
    while (el && !index.has(el)) el = el.parentElement;
    return el ? index.get(el) : -1;
  };

  // A control inside a control (a button in a menu row, an input in its label)
  // is not a neighbour: activating either runs the outer one, so the outer
  // taking the inner's pixels is the markup working, not a zone misfiring.
  const related = (a, b) => els[a].contains(els[b]) || els[b].contains(els[a]);
  /** The nearest ancestor that scrolls its content, or null. */
  const scroller = (el) => {
    for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) {
      if (getComputedStyle(a).overflowY !== 'visible') return a;
    }
    return null;
  };

  const out = [];
  for (let i = 0; i < els.length; i++) {
    const el = els[i];
    const b = boxes[i];

    // -- floor: the square the rule asks for, centred on the drawn box --------
    const cx = b.x + b.width / 2;
    const cy = b.y + b.height / 2;
    const half = size / 2;
    let reachX = Math.min(b.width, size);
    let reachY = Math.min(b.height, size);
    const missing = [];
    const blockers = new Map();
    // A row that its scroll box cuts is reached after a scroll, so a point that box hides at an
    // end with more content past it is left out, as one past the viewport is. The band is the
    // end's round corner deep. A box at the start of its scroll still cuts a zone there, and a
    // panel that clips across and scrolls down still cuts a zone at its side (#970).
    const scrolled = [];
    for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
      const c = getComputedStyle(p);
      const r = p.getBoundingClientRect();
      const top = r.top + p.clientTop;
      const left = r.left + p.clientLeft;
      const round = (...corners) => Math.max(...corners.map((k) => parseFloat(c[k]) || 0));
      // The box's own border and its round corner hold such a point, or nothing in it does.
      const hidden = (x, y) => { const e = document.elementFromPoint(x, y); return !e || e === p || !p.contains(e); };
      if (c.overflowY !== 'visible' && p.scrollHeight > p.clientHeight + 1) {
        const rt = round('borderTopLeftRadius', 'borderTopRightRadius');
        const rb = round('borderBottomLeftRadius', 'borderBottomRightRadius');
        if (p.scrollTop > 0) scrolled.push((x, y) => y < top + rt && hidden(x, y));
        if (p.scrollTop < p.scrollHeight - p.clientHeight - 1) scrolled.push((x, y) => y >= top + p.clientHeight - rb && hidden(x, y));
      }
      if (c.overflowX !== 'visible' && p.scrollWidth > p.clientWidth + 1) {
        const rs = round('borderTopLeftRadius', 'borderBottomLeftRadius');
        const re = round('borderTopRightRadius', 'borderBottomRightRadius');
        if (p.scrollLeft > 0) scrolled.push((x, y) => x < left + rs && hidden(x, y));
        if (p.scrollLeft < p.scrollWidth - p.clientWidth - 1) scrolled.push((x, y) => x >= left + p.clientWidth - re && hidden(x, y));
      }
    }
    for (let dy = -half + 0.5; dy < half; dy += 2) {
      for (let dx = -half + 0.5; dx < half; dx += 2) {
        const x = cx + dx;
        const y = cy + dy;
        if (x < 0 || y < 0 || x >= window.innerWidth) continue;
        if (scrolled.some((away) => away(x, y))) continue;
        const o = owner(x, y);
        if (o === i) continue;
        missing.push([Math.round(dx), Math.round(dy)]);
        // Which side the square is short on, and who holds it there. Diagnostic
        // only; the gate asserts on the count.
        const side = Math.abs(dx) / (b.width / 2) > Math.abs(dy) / (b.height / 2)
          ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'top' : 'bottom');
        const key = `${side}:${o === -1 ? 'nothing' : (typeof els[o].className === 'string' && els[o].className ? els[o].className.trim().split(/\s+/)[0] : els[o].tagName.toLowerCase())}`;
        blockers.set(key, (blockers.get(key) || 0) + 1);
      }
    }
    // How far the control actually wins outside its own edge, on the two centre
    // lines. Not the pass/fail number — `floorMiss` above is — but the one a
    // reader of the report wants beside a miss.
    // A side the viewport edge stopped is marked: its reach is a lower bound,
    // and the shrink check reads it as one. A point that a control inside this one
    // owns is this one's too, as related() says: a tap there runs a control in it.
    // A card's checkbox whose layer reached the card's edge read as the card's loss
    // (#1009).
    const edges = [];
    const walk = (dx, dy) => {
      let n = 0;
      for (; n < size; n++) {
        const x = dx === 0 ? cx : (dx < 0 ? b.x - 0.5 - n : b.right - 0.5 + n);
        const y = dy === 0 ? cy : (dy < 0 ? b.y - 0.5 - n : b.bottom - 0.5 + n);
        if (x < 0 || y < 0 || x >= window.innerWidth) { edges.push(true); return n; }
        const o = owner(x, y);
        if (o !== i && !(o !== -1 && el.contains(els[o]))) break;
      }
      edges.push(false);
      return n;
    };
    const sides = [walk(-1, 0), walk(1, 0), walk(0, -1), walk(0, 1)];
    reachX = b.width + sides[0] + sides[1];
    reachY = b.height + sides[2] + sides[3];

    // -- lost: somebody else on this control's own drawn pixels ---------------
    // Read on the drawn box `d`: the part of the layout box that no ancestor clips.
    const d = drawn[i];
    // Targets whose own drawn box already overlaps this one. Two controls drawn
    // on top of each other is a layout defect that predates any of this — a
    // showcase grid at 390 where a nowrap label overflows its column, a rail
    // that has not folded — and between two controls that already overlap,
    // which one wins a given pixel is undetermined before anybody adds a layer.
    // Losses to such a control are left out rather than counted as damage this
    // sheet did; the limit is stated beside the gate.
    const overlapping = new Set();
    for (let j = 0; j < boxes.length; j++) {
      if (j === i || related(i, j)) continue;
      const o = drawn[j];
      if (o.right > d.left && o.left < d.right && o.bottom > d.top && o.top < d.bottom) overlapping.add(j);
    }
    // A scroll panel drawn over this control, such as an open menu, already covers it with
    // its rows. Chromium hit-tests the rows of a panel on a fractional offset up to 1px from
    // their layout boxes, so the row after the last overlapping one can win the edge pixel.
    // That row is the same panel, so it is left out too. #987
    const covers = [...overlapping].map((j) => scroller(els[j])).filter((p) => p && !p.contains(els[i]));
    if (covers.length) {
      for (let j = 0; j < boxes.length; j++) {
        if (j !== i && !related(i, j) && covers.includes(scroller(els[j]))) overlapping.add(j);
      }
    }

    // Points are packed into one integer each, and never capped: a truncated
    // list of lost points compares two different windows and reports a
    // difference that is the truncation. Who took each one is kept for the
    // first few only, which is all a failure message can use.
    const lost = [];
    const lostTo = [];
    const describe = (j) => (j === -1 ? 'nothing'
      : els[j].tagName.toLowerCase()
        + (typeof els[j].className === 'string' && els[j].className
          ? `.${els[j].className.trim().split(/\s+/).join('.')}` : '')
        + ((els[j].textContent || '').trim()
          ? ` “${(els[j].textContent || '').replace(/\s+/g, ' ').trim().slice(0, 32)}”` : ''));
    // The one pixel two boxes' own edges meet inside. Chromium awards it to one side by
    // rounding, which answers the same with this sheet off and flips with the sub-pixel
    // offset a panel happens to land on — so a neighbour whose own DRAWN box reaches into
    // that same pixel is not read as having overreached there. A layer reaching from a box
    // that does not share the pixel is, however small the reach: that is the fractional-edge
    // collision a whole-pixel sampling hid. #496, #518
    const cuts = (lo, hi, p) => (lo > p && lo < p + 1) || (hi > p && hi < p + 1);
    const over = (lo, hi, p) => hi > p && lo < p + 1;
    const shared = (j, x, y) => {
      if (j < 0) return false;
      const px = Math.floor(x);
      const py = Math.floor(y);
      // Only a pixel this control itself does not wholly cover can be a shared one.
      if (!cuts(d.x, d.right, px) && !cuts(d.y, d.bottom, py)) return false;
      const o = drawn[j];
      return over(o.left, o.right, px) && over(o.top, o.bottom, py);
    };
    const ask = (x, y) => {
      if (x < 0 || y < 0 || x >= window.innerWidth) return;
      const o = owner(x, y);
      // -1 — no target at all there — counts as lost. The question this answers
      // is "did the control keep the point", and a point that was already some
      // card's or some track's is not one the control had to give away.
      if (o === i || (o !== -1 && related(i, o))) return;
      if (overlapping.has(o)) return;
      if (shared(o, x, y)) return;
      const key = Math.round(x) * 100000 + Math.round(y);
      lost.push(key);
      // One entry per DISTINCT thief, and never a slot spent on `nothing`.
      // Capping by first-seen point instead hid a real collision behind eight
      // points of empty card: the gate reads this list, not `lost`.
      if (o === -1) return;
      const who = describe(o);
      if (lostTo.length < 8 && !lostTo.some(([, w]) => w === who)) lostTo.push([key, who]);
    };
    // Pixel CENTRES on the integer grid, never offsets from the box's own edge:
    // a tap lands on a pixel, and a box whose edge falls at 249.56 would
    // otherwise be sampled at 249.06 — half inside a pixel the browser's own
    // hit test resolves at 1/64 of one, which flaps between runs that differ
    // nowhere else.
    //
    // Every pixel centre the box holds, including one in a pixel it only partly
    // covers: a point 0.3px inside a fractional edge is a point a tap lands on,
    // and ownership of it changing is the defect this reads. Reading only the
    // wholly covered pixels hid a layer reaching 8.2px into the box next door.
    // The one pixel two abutting boxes share is answered by shared() below
    // instead, which asks WHO took the point rather than dropping the point.
    // #496, #518
    const centres = (lo, hi) => {
      const first = Math.floor(lo) + 0.5 < lo ? Math.ceil(lo) + 0.5 : Math.floor(lo) + 0.5;
      const last = Math.ceil(hi) - 0.5 > hi ? Math.floor(hi) - 0.5 : Math.ceil(hi) - 0.5;
      // A box covering no whole pixel is sampled at its centre: an unsampled
      // target reads exactly like a clean one.
      return first <= last ? [first, last] : [(lo + hi) / 2, (lo + hi) / 2];
    };
    const [x0, x1] = centres(d.x, d.right);
    const [y0, y1] = centres(d.y, d.bottom);
    for (let x = x0; x <= x1; x += 1) { ask(x, y0); ask(x, y1); }
    for (let y = y0; y <= y1; y += 1) { ask(x0, y); ask(x1, y); }
    for (let y = y0; y <= y1; y += interior) {
      for (let x = x0; x <= x1; x += interior) ask(x, y);
    }

    // -- stolen: a point nearer this control than the one that took it ---------
    // The drawn pixels above ask whether a control kept its own box. This asks the other
    // half of "an overlay must not reach its neighbours": walking out from each edge along
    // the centre lines, a point closer to this control's box than to the box of the control
    // that owns it was this control's to keep. Two layers that overlap each give the other
    // the pixels nearest its box, and a tap there runs the wrong row. A point on a box
    // drawn against this one is distance zero from it, so abutting rows never read here.
    const gapTo = (r, x, y) => Math.hypot(
      Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom));
    const stolen = [];
    for (const side of ['top', 'bottom', 'left', 'right']) {
      for (let n = 0.5; n < size; n += 1) {
        const x = side === 'left' ? b.x - n : side === 'right' ? b.right + n : cx;
        const y = side === 'top' ? b.y - n : side === 'bottom' ? b.bottom + n : cy;
        if (x < 0 || y < 0 || x >= window.innerWidth) break;
        const o = owner(x, y);
        if (o === i || o === -1 || related(i, o) || overlapping.has(o)) continue;
        if (n < gapTo(boxes[o], x, y) - 0.5) {
          stolen.push(`${side} ${n}px: ${describe(o)}`);
          break;
        }
      }
    }

    out.push({
      tag: el.tagName.toLowerCase(),
      cls: typeof el.className === 'string' ? el.className : '',
      // Which of the sheet's carrier selectors this target is, asked of the
      // element rather than guessed from its class text — `.ui-seg button`
      // names a control that carries no class of its own.
      fam: (families || []).filter((sel) => { try { return el.matches(sel); } catch { return false; } }),
      // Which opened containers this target sits inside, so the gate can ask
      // whether an opening bought anything at all.
      within: (within || []).filter((sel) => { try { return el.closest(sel); } catch { return false; } }),
      text: (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 32),
      label: el.getAttribute('aria-label') || '',
      // The ancestors that cut it across, each 'scroll' or 'clip'. Only a cut by a
      // scroll region lets a scroll reach the rest. See cutAtScroll.
      cuts: d.width < b.width - 0.5 ? inlineCuts(el) : [],
      drawn: [Math.round(b.width * 100) / 100, Math.round(b.height * 100) / 100],
      reach: [Math.round(reachX * 100) / 100, Math.round(reachY * 100) / 100],
      sides,
      edges,
      // Each side whose edge lies off the whole-pixel grid, in the order of `sides`.
      offGrid: [b.x, b.right, b.y, b.bottom].map((v) => Math.abs(v - Math.round(v)) > 0.01),
      floorMiss: missing.length,
      blockers: [...blockers].sort((a, b2) => b2[1] - a[1]).slice(0, 4),
      box: [Math.round(b.x), Math.round(b.y)],
      lost,
      lostTo,
      stolen,
    });
  }
  return out;
};

/**
 * The viewport one story settles to: grow the box to the page until the two agree,
 * at most `rounds` times. `full` is the viewport, capped at VIEW_CAP. `content` is the
 * last page height read, so a story taller than the cap is `cut` by its content.
 * Limit: a `max-height: 70vh` region grows with the box, so its page never agrees with
 * it and the loop stops at `rounds` with the region's lower edge where the last round
 * left it.
 */
async function settleStory(page, s, width, rounds) {
  const theme = s.theme || 'dark';
  let full = 900;
  let content = 900;
  for (let round = 0; round < rounds; round++) {
    const measured = await page.evaluate(({ html, theme }) => {
      document.documentElement.dataset.theme = theme;
      document.body.innerHTML = html;
      return document.documentElement.scrollHeight;
    }, { html: s.html, theme });
    content = measured;
    const next = Math.min(Math.max(measured, 900), VIEW_CAP);
    if (next === full) break;
    full = next;
    await page.setViewportSize({ width, height: full });
  }
  return { full, content };
}

/**
 * The settled viewport of each subject under one sheet, as a Map from story id to
 * height. Two of these, merged to the taller per story, give `pass` one shared
 * viewport for both sheets.
 */
export async function settle(browser, { subjects, css, width, coarse, rounds = 6 }) {
  const ctx = await browser.newContext({ viewport: { width, height: 900 }, deviceScaleFactor: 1, hasTouch: coarse, reducedMotion: 'reduce' });
  try {
    const page = await ctx.newPage();
    await page.setContent(
      '<!doctype html><html lang="en" data-theme="dark"><head><style>'
      + 'html,body{margin:0;padding:0}' + css
      + '</style></head><body></body></html>',
    );
    const heights = new Map();
    for (const s of subjects) {
      await page.setViewportSize({ width, height: 900 });
      heights.set(s.id, (await settleStory(page, s, width, rounds)).full);
    }
    return heights;
  } finally {
    await ctx.close();
  }
}

/**
 * One pass: one browser context at one viewport and one pointer kind, every
 * subject measured in it.
 *
 * `coarse` is Playwright's `hasTouch`, which is what moves Chromium's
 * `(pointer: coarse)` and `(hover: none)` — checked by the gate before it
 * believes a pass, because a rig that quietly ran as a mouse would report the
 * kit untouched and call that a green.
 */
/** The tallest page the rig lays out. A control below it has no reach to measure. */
export const VIEW_CAP = 20000;

export async function pass(browser, { subjects, css, width, coarse, size, interior = 8, families = [], within = [], rounds = 6, viewportHeight }) {
  const ctx = await browser.newContext({
    viewport: { width, height: 900 },
    deviceScaleFactor: 1,
    hasTouch: coarse,
    reducedMotion: 'reduce',
  });
  try {
    const page = await ctx.newPage();
    await page.setContent(
      '<!doctype html><html lang="en" data-theme="dark"><head><style>'
      + 'html,body{margin:0;padding:0}' + css
      + '</style></head><body></body></html>',
    );
    const media = await page.evaluate(() => ({
      coarse: matchMedia('(pointer: coarse)').matches,
      hover: matchMedia('(hover: hover)').matches,
      width: window.innerWidth,
    }));
    const rows = [];
    for (const s of subjects) {
      // Measure each story's height from the same fixed 900px box: a story sized
      // in viewport units (min-height: 100vh) has to read its own height, not the
      // previous story's grown viewport, or a tall neighbour makes it look cut.
      await page.setViewportSize({ width, height: 900 });
      // The viewport has to hold the whole story before anything is asked of
      // it: elementFromPoint answers about the VIEWPORT, and returns null below
      // the fold. Measured with a fixed 900px box, every control on the lower
      // half of a long story reported a reach of exactly its drawn size and no
      // owner at all — a rig artefact that reads identically to a layer that
      // was never applied. A story taller than the cap is reported as `cut`:
      // at 6000 a filter bar that the sheet moved across the fold read as a
      // shrink (#814).
      //
      // A `max-height: 70vh` scroll region reads its cap on a short box, so its
      // height and the story's height chase each other: settle the pair before
      // the PROBE resets the innerHTML and reads the region a different size.
      //
      // The viewport `full` is clamped to VIEW_CAP, so it never exceeds the cap.
      // The measured content height is kept apart from it: `content` is the last
      // scrollHeight the page reported, and an oversized story is `cut` by its
      // content, not by the capped viewport it was read through.
      // A subject may name its theme. The rest are measured in the dark theme.
      const theme = s.theme || 'dark';
      const shared = viewportHeight instanceof Map ? viewportHeight.get(s.id) : viewportHeight;
      let full;
      let content;
      if (shared != null) {
        // A caller settled this story already and asks for one shared viewport,
        // so a 70vh-capped scroll region reads the same cap in both passes.
        full = shared;
        await page.setViewportSize({ width, height: full });
        content = await page.evaluate(({ html, theme }) => {
          document.documentElement.dataset.theme = theme;
          document.body.innerHTML = html;
          return document.documentElement.scrollHeight;
        }, { html: s.html, theme });
      } else {
        ({ full, content } = await settleStory(page, s, width, rounds));
      }
      const height = full;
      const targets = await page.evaluate(PROBE, { html: s.html, size, interior, families, within });
      if (targets.length) rows.push({ story: s.id, targets, height, cut: content > VIEW_CAP });
    }
    return { media, rows };
  } finally {
    await ctx.close();
  }
}

/** Playwright, or null when this host has none. Never a dependency; see AGENTS.md. */
export async function playwright() {
  try {
    return await import(process.env.UI_PLAYWRIGHT || 'playwright');
  } catch {
    return null;
  }
}

/** Every target in a pass, flattened, with the story it came from. */
export const flatten = (rows) =>
  rows.flatMap((r) => r.targets.map((t) => ({ ...t, story: r.story })));

/**
 * Whether target `b` reaches less than `a`, the same target without the sheet,
 * with half a pixel of slack. An edge-stopped side measures a lower bound. So
 * where the viewport edge stopped `b`, that side loses nothing to `a`. Where it
 * stopped only `a`, `b` must still reach what `a` measured. Limit: a loss past
 * the edge of `a` is not seen.
 * A side whose edge lies off the pixel grid in either pass may read one sample
 * less: the pixel it cuts is shared, as it is for a lost pixel, and its owner
 * flips with the fraction (#979, an input group at y 13479.5). An axis takes
 * that sample once, even when both its sides are off the grid. Limit: a real
 * loss of one pixel on such an axis is not seen. Two pixels are.
 */
export const shrinks = (b, a, size) => {
  const offGrid = (k) => Boolean(b.offGrid?.[k] || a.offGrid?.[k]);
  const side = (k) => (b.edges[k] ? Math.max(b.sides[k], a.sides[k]) : b.sides[k]);
  // What a cut pixel may give back on side k: one sample at most, and only what `a` had there.
  const shared = (k) => (offGrid(k) && !b.edges[k] ? Math.min(1, Math.max(0, a.sides[k] - b.sides[k])) : 0);
  const axis = (k) => b.drawn[k / 2] + side(k) + side(k + 1) + Math.min(1, shared(k) + shared(k + 1))
    - (a.drawn[k / 2] + a.sides[k] + a.sides[k + 1]);
  return [0, 2].some((k) => axis(k) < -0.5);
};

/** True when every ancestor that cuts the target across scrolls on the inline axis. */
export const cutAtScroll = (t) => (t.cuts ?? []).length > 0 && t.cuts.every((c) => c === 'scroll');

/**
 * The two passes' targets, paired by story, name, label and order. A target only in
 * the pass without the sheet is allowed when that pass already shows it cut across by
 * a scroll region: a control half under the region's inline edge, which the sheet's
 * wider gap pushes fully under it (#1009). Its pair is dropped from both lists, so
 * the size and reach checks compare like with like. Any other unpaired target is
 * returned in `lost`, also a cut one only in the pass with the sheet, because no
 * floor check would measure it (security review of PR 1015, finding 2).
 * Limits: a control the sheet pushes from half drawn to hidden is not measured in
 * either pass. A cut by an `overflow: hidden` or `clip` ancestor is never allowed,
 * even where a script would scroll it. clip-path and contain: paint are not read.
 */
export const pairPasses = (A, B) => {
  const keyed = (list) => {
    const seen = new Map();
    return list.map((t) => {
      const base = `${t.story}|${name(t)}|${t.label ?? ''}`;
      const n = (seen.get(base) ?? 0) + 1;
      seen.set(base, n);
      return [`${base}|${n}`, t];
    });
  };
  const ka = keyed(A); const kb = keyed(B);
  const inB = new Map(kb); const inA = new Map(ka);
  const onlyA = ka.filter(([k]) => !inB.has(k)).map(([, t]) => t);
  const onlyB = kb.filter(([k]) => !inA.has(k)).map(([, t]) => t);
  return {
    A: ka.filter(([k]) => inB.has(k)).map(([, t]) => t),
    B: kb.filter(([k]) => inA.has(k)).map(([, t]) => t),
    edge: onlyA.filter(cutAtScroll),
    lost: [...onlyA.filter((t) => !cutAtScroll(t)), ...onlyB],
  };
};

/** A one-line name for a target, for a failure message somebody has to act on. */
export const name = (t) =>
  `${t.tag}${t.cls ? `.${t.cls.trim().split(/\s+/).join('.')}` : ''}`
  + `${t.text ? ` “${t.text}”` : ''}`;
