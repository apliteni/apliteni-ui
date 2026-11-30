// The guideline pages in React (#429, PR 4): the checks the vanilla guideline gates
// make of the page itself, made of the TSX page. Each one names the vanilla gate it
// stands in for, which keeps reading the vanilla page until that page is removed.
//
// Discover subjects from source and check the coverage count.
// Weaken the rule and confirm that its test fails.
//
// Limits, read before trusting a green run:
//  - JSDOM lays nothing out, so where a specimen lands on screen is the pixel
//    comparison's question, recorded on the pull request, and not this file's.
//  - The page's own sheets are read as text. Which colour stands behind the prose
//    is the vanilla reading-surface gate's measurement; this file holds the
//    structure that measurement depends on: the prose is inside the ground, and
//    the ground's sheet paints the surface.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { act, type ReactElement } from 'react';
import { createRoot } from 'react-dom/client';
import { fireEvent, render } from '@testing-library/react';
import { storyNameFromExport, toId } from 'storybook/internal/csf';
import { afterAll, describe, expect, it } from 'vitest';
// @ts-expect-error -- plain JS module
import { splitSelectorList } from '../../scripts/lib/selector-list.js';
// @ts-expect-error -- plain JS story module
import { LINKS } from '../../stories/guidelines/_overview.js';
// @ts-expect-error -- plain JS story module
import { GROUND_CSS, SPEC_CSS } from '../../stories/guidelines/_layout.js';
import { ConfirmPicture, DrawerPicture, TONE_GLYPH } from '../../stories/_guideline';

type Meta_ = { id?: string; title: string };
type StoryModule = { default: Meta_ } & Record<string, { render: (args: unknown, ctx: unknown) => ReactElement }>;

const modules = import.meta.glob<StoryModule>('../../stories/guidelines/*.stories.tsx', { eager: true });
const files = Object.keys(modules).sort();
const read = (rel: string) => readFileSync(fileURLToPath(new URL(rel, import.meta.url)), 'utf8');

const pages = files.map(file => {
  const mod = modules[file];
  const [name, story] = Object.entries(mod).find(([key]) => key !== 'default')!;
  return { file, id: toId(mod.default.id ?? mod.default.title, storyNameFromExport(name)), story };
});
// Every element a page uses as a stage for its specimens.
const STAGE = '.gl-stage, .gp-stage, .gs-stage, .gda-stage, .gc-stage, .gd-frame, .gf-panel, .gf-frame';
const mount = (page: typeof pages[number]) => render(page.story.render({}, {})).container;
// Mounting the pages is this file's slowest part, and four checks only read every page.
// They share one mount of each page, outside the document, so a check that clicks or
// focuses still mounts its own.
const unmounts: (() => void)[] = [];
const mounted = new Map<string, Element>();
const view = (page: typeof pages[number]) => {
  if (!mounted.has(page.file)) {
    const host = document.createElement('div');
    const root = createRoot(host);
    act(() => root.render(page.story.render({}, {})));
    unmounts.push(() => act(() => root.unmount()));
    mounted.set(page.file, host);
  }
  return mounted.get(page.file)!;
};
afterAll(() => unmounts.forEach(unmount => unmount()));

// The words a page shows, without its sheets.
const prose = (root: Element) => {
  const copy = root.cloneNode(true) as Element;
  copy.querySelectorAll('style').forEach(el => el.remove());
  return copy.textContent ?? '';
};

describe('guideline pages in React: the collection', () => {
  it('finds every guideline page, the Overview included', () => {
    expect(files.length, 'update the count when a guideline page is added').toBe(35); // 33: Selection bar added (#902). 34: Toast added (#907). 36: Task list and Notification email added (#866). 35: Charts replaced Stat bands and Hover readouts (#877).
  });

  // Stands in for stories/guidelines/overview.test.js: every page keeps the id its
  // links were built on, and the Overview links each one.
  it('keeps the id of every page the Overview links, and adds none', () => {
    const linked = (LINKS as { href: string }[]).map(link => link.href.split('/story/')[1]);
    const ids = pages.map(page => page.id).filter(id => id !== 'guidelines-overview--overview');
    expect([...ids].sort()).toEqual([...linked].sort());
  });

});

// Stands in for refs.test.js "Storybook renders each Markdown page title".
describe('guideline pages in React: the title of its Markdown document is the one h1', () => {
  const titles = new Set(Object.values(import.meta.glob<string>('../../guidelines/*.md', { eager: true, query: '?raw', import: 'default' }))
    .map(text => /^# (.+)$/m.exec(text)![1]));
  it.each(pages.map(page => [page.file, page] as const))('%s', (_, page) => {
    const root = view(page);
    // A specimen may draw a screen's own h1, as the hero success does; the page's is outside every stage.
    const h1s = [...root.querySelectorAll('h1')].filter(h1 => !h1.parentElement?.closest(STAGE));
    expect(h1s.length, 'one h1').toBe(1);
    expect(titles.has(h1s[0].textContent!), `no Markdown has the title "${h1s[0].textContent}"`).toBe(true);
    // A screen reader goes to the page's content by its main landmark.
    expect(root.querySelectorAll('main').length, 'one main').toBe(1);
    expect(h1s[0].closest('main'), 'the h1 is outside main').toBeTruthy();
  });
});

// Stands in for refs.test.js "all Storybook guideline prose is free of source references".
const SOURCE_REFERENCE = /(?:\b(?:src|stories|react|docs)\/|\b[\w-]+\.(?:css|[cm]?js|tsx?|md)(?::\d+)?\b)/;
describe('guideline pages in React: no source references in what a page shows', () => {
  it.each(pages.map(page => [page.file, page] as const))('%s', (_, page) => {
    expect(prose(view(page))).not.toMatch(SOURCE_REFERENCE);
  });
  it('the check reports a path written into the prose', () => {
    const { container } = render(<p>Read src/styles/confirm.css first.</p>);
    expect(prose(container)).toMatch(SOURCE_REFERENCE);
  });
});

/* Stands in for destructive-actions.test.js "no page-layout rule reaches inside a
 * specimen", and for every page rather than one. The page's own layout lives in the
 * `.gc` namespace and the `.gl` namespace is the specimen furniture, so nothing
 * named `.gc` may match an element inside a stage: `.gc h2` once did, and the page
 * showed its own heading type where it claimed to show the component's. */
const selectorsIn = (css: string) => [...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}@]+)\{[^{}]*\}/g)]
  .flatMap(m => splitSelectorList(m[1]) as string[])
  .map(s => s.trim().replace(/::?(?:before|after|placeholder|marker)\b/g, ''))
  .filter(Boolean);
const reachingIn = (root: Element) => {
  const css = [...root.querySelectorAll('style')].map(el => el.textContent).join('\n');
  const pageRules = selectorsIn(css).filter(sel => /\.gc(?![\w-])|\.gc-(?!stage)[\w-]+/.test(sel));
  const problems: string[] = [];
  for (const sel of pageRules) {
    let found: Element[] = [];
    try { found = [...root.querySelectorAll(sel)]; } catch { continue; }
    // Strictly inside: a page rule may place the stage itself, not what it holds.
    for (const el of found) if (el.parentElement?.closest(STAGE)) problems.push(`${sel} → <${el.localName} class="${el.className}">`);
  }
  return { pageRules, problems };
};
describe('guideline pages in React: page layout stays out of the specimens', () => {
  // The Overview is an index with no rule layout, so it has no .gc rules to hold.
  it.each(pages.filter(page => !page.file.endsWith('/Overview.stories.tsx')).map(page => [page.file, page] as const))('%s', (_, page) => {
    const { pageRules, problems } = reachingIn(view(page));
    expect(pageRules.length, 'no .gc rules found: has the page namespace been renamed?').toBeGreaterThan(0);
    expect(problems).toEqual([]);
  });
  it('the check reports a page rule that styles a heading inside a stage', () => {
    const { container } = render(<div>
      <div style={{ display: 'contents' }} dangerouslySetInnerHTML={{ __html: '<style>.gc h2 { color: red; }</style>' }} />
      <div className="gc"><div className="gl-stage"><h2>Inside</h2></div></div>
    </div>);
    expect(reachingIn(container).problems).toHaveLength(1);
  });
});

/* A readout under a specimen wraps at 390px, so its lines need leading and its dot
 * must sit on the first line. Limit: this reads the declarations, not layout. The
 * wrap itself was measured in a browser at 390px (#766). */
describe('guideline pages in React: a readout that wraps', () => {
  const block = (sel: string) => new RegExp(`${sel} \\{([^}]*)\\}`).exec(SPEC_CSS)?.[1] ?? '';
  it('keeps its dot centred on the first line', () => {
    const cursor = block('\\.gl-cursor'), dot = block('\\.gl-cursor::before');
    expect(cursor, 'no .gl-cursor rule found').not.toBe('');
    expect(cursor).toMatch(/align-items:\s*flex-start/);
    const leading = Number(/font:[^;]*\/([\d.]+)\s/.exec(cursor)?.[1]);
    expect(leading, 'a wrapped readout needs leading').toBeGreaterThan(1);
    expect(dot).toContain(`margin-top: calc((${leading}em - 7px) / 2)`);
  });
});

/* The clipped readout (Prefer above the mark) clamps to its clip's own width,
 * not to 100vw, which counts a vertical scrollbar the clip's box does not. The
 * clip is a size container, so 100cqw is the width behind its inset. Limit: this
 * reads the declarations, not layout; the clip itself was measured in a browser
 * at 360x800 with a classic 15px scrollbar. */
describe('guideline pages in React: the clipped readout clamps to its box', () => {
  const hover = read('../../stories/guidelines/_charts.js');
  it('makes the clip a size container and clamps the readout to its content width', () => {
    expect(hover).toMatch(/\.gh-clip\s*\{[^}]*container-type:\s*inline-size/);
    expect(hover).toMatch(/\.gh-clip\s+\.gh-host\s+\.ui-tip\s*\{[^}]*max-width:\s*100cqw/);
    expect(hover).toMatch(/calc\(100cqw\s*-\s*var\(--ui-tip-x\)\s*-\s*100%\)/);
  });
  it('rejects a clamp read from the viewport instead of the box', () => {
    const clamped = hover.replace(/\bmax-width:\s*100cqw\b/, 'max-width: calc(100vw - var(--space-10) * 2 - var(--space-3) * 2)');
    expect(clamped).not.toBe(hover);
    expect(clamped).not.toMatch(/max-width:\s*100cqw/);
  });
});

/* Stands in for destructive-actions.test.js "the specimen measure is the confirm
 * component's own declared width", which pins the vanilla confirm. The React page
 * draws the React Confirm, which is a Modal, so what is held here is that the
 * picture is drawn from the Modal's own classes: rename one there and this fails. */
describe('guideline pages in React: the confirm picture is the Modal', () => {
  const modal = read('./Modal.tsx');
  const declared = new Set([...modal.matchAll(/\brx-modal(?:__[\w-]+)?\b/g)].map(m => m[0]));
  it('reads the Modal parts it compares against', () => {
    expect([...declared].sort()).toEqual(['rx-modal', 'rx-modal__body', 'rx-modal__foot', 'rx-modal__head', 'rx-modal__title']);
  });
  it('draws only classes the Modal writes, and all of them', () => {
    const { container } = render(<ConfirmPicture title="Delete?" body="It goes." cancelLabel="Keep" confirmLabel="Delete" />);
    const drawn = new Set([...container.querySelectorAll('[class]')].flatMap(el => [...el.classList]).filter(name => name.startsWith('rx-')));
    expect([...drawn].sort()).toEqual([...declared].sort());
  });
});

/* The session-ended pair is a page fragment, not an application shell. The dialog
 * stays over that fragment, so the reader can see where work continues in a cell. */
describe('guideline pages in React: Session expired', () => {
  const page = pages.find(p => p.file.endsWith('/SessionExpired.stories.tsx'))!;
  it('keeps the sign-in dialog over a page-only picture', () => {
    const doSide = mount(page).querySelector('[data-rule="sign-in-same-page"] [data-specimen="do"]')!;
    const picture = doSide.querySelector('.se-page')!;
    const dialog = picture.querySelector('.se-page__dialog .rx-modal');
    expect(picture, 'the session picture has no page area').toBeTruthy();
    expect(picture).toHaveClass('se-page--dialog-tall');
    expect(doSide.querySelector('.ui-app'), 'a specimen must not compress the full application shell').toBeNull();
    expect(picture.querySelector('.se-page__title')?.textContent).toBe('Payouts');
    expect(picture.querySelectorAll('.ui-skel').length).toBeGreaterThan(1);
    expect(picture.querySelector('.se-page__scrim')).toBeTruthy();
    expect(dialog, 'the dialog must be inside the page picture').toBeTruthy();
    expect(dialog).toHaveClass('rx-modal--sm');
    expect([...dialog!.querySelectorAll('button')].some(button => button.textContent?.includes('Continue with Google'))).toBe(true);
    expect(dialog?.querySelector('input[type="email"]')).toBeTruthy();
    expect(dialog?.querySelector('input[type="password"]')).toBeTruthy();
  });
  it('keeps an empty page frame behind the shell-and-title Don\'t dialog', () => {
    const dontSide = mount(page).querySelector('[data-rule="skeleton-behind-dialog"] [data-specimen="dont"]')!;
    const picture = dontSide.querySelector('.se-page')!;
    expect(picture).toBeTruthy();
    expect(picture).toHaveClass('se-page--dialog-tall');
    expect(picture.querySelector('.se-page__scrim')).toBeTruthy();
    expect(picture.querySelector('.se-page__dialog .rx-modal')).toHaveClass('rx-modal--sm');
    expect(picture.querySelector('.se-page__title')).toBeNull();
    expect(picture.querySelector('.ui-skel')).toBeNull();
  });
});

/* The drawer picture's panel is the Drawer's own div: an aside with the group role is
 * a role axe refuses. A body that scrolls is a named keyboard stop, so End scrolls it,
 * and a body that fits is no stop.
 * Limits: JSDOM lays nothing out, so the heights are stubbed. Which bodies scroll at
 * which width is the browser measurement on the pull request. */
describe('guideline pages in React: the drawer picture', () => {
  const picture = () => render(<DrawerPicture title="Northwind Payments">Rows</DrawerPicture>).container;
  it('draws its panel as a div group named by the title', () => {
    const panel = picture().querySelector('.ui-drawer__panel')!;
    expect(panel.localName).toBe('div');
    expect(panel).toHaveAttribute('role', 'group');
    expect(panel).toHaveAccessibleName('Northwind Payments');
  });
  it('makes a body that scrolls a named stop, and a body that fits none', () => {
    const fits = picture().querySelector('.ui-drawer__body')!;
    expect(fits).not.toHaveAttribute('tabindex');
    expect(fits).not.toHaveAttribute('role');
    const proto = HTMLElement.prototype;
    Object.defineProperty(proto, 'scrollHeight', { configurable: true, get: () => 900 });
    Object.defineProperty(proto, 'clientHeight', { configurable: true, get: () => 300 });
    try {
      const scrolls = picture().querySelector('.ui-drawer__body')!;
      expect(scrolls).toHaveAttribute('tabindex', '0');
      expect(scrolls).toHaveAttribute('role', 'group');
      expect(scrolls).toHaveAccessibleName('Northwind Payments, body');
    } finally {
      Reflect.deleteProperty(proto, 'scrollHeight');
      Reflect.deleteProperty(proto, 'clientHeight');
    }
  });
});

/* The menu column in the Component choice drawer fills the panel, as the shell's own menu
 * drawer has it. At its own 216px it was wider than the panel at 360 and 390, and the
 * body scrolled sideways.
 * Limits: the sheets are read as text. The width in a browser is the measurement on the
 * pull request. */
describe('guideline pages in React: Component choice', () => {
  const page = pages.find(p => p.file.endsWith('/ComponentChoice.stories.tsx'))!;
  it('fills the drawer panel with the menu column, as the shell menu does', () => {
    const fill = /\.ui-nav--side\s*,\s*[^{]*\.ui-nav--side\s*>\s*\*\s*\{\s*width:\s*100%;?\s*\}/;
    expect(read('./AppShell.css'), 'the shell menu no longer fills its drawer this way').toMatch(fill);
    const root = mount(page);
    expect(root.querySelector('.gl-component-choice__under .ui-nav--side'), 'no menu in a drawer: the gate is checking nothing').toBeTruthy();
    const sheet = [...root.querySelectorAll('style')].map(el => el.textContent).join('\n');
    expect(sheet).toMatch(/\.gl-component-choice__under \.ui-nav--side,\.gl-component-choice__under \.ui-nav--side>\*\{width:100%;\}/);
  });
});

// The notice picture has no component to read, so its glyphs are held to the Toast's own table.
describe('guideline pages in React: the notice picture is the Toast', () => {
  it('draws each tone with the glyph the Toast draws it with', () => {
    const table = /const glyphs = (\{[^}]*\})/.exec(read('./Toast.tsx'));
    expect(table, 'Toast.tsx no longer names its glyphs in one table').toBeTruthy();
    expect(Object.fromEntries([...table![1].matchAll(/(\w+): '(\w+)'/g)].map(m => [m[1], m[2]]))).toEqual(TONE_GLYPH);
  });
});

/* Stands in for density-and-accents.test.js: the Follow-the-consequence pair keeps
 * one card order and moves only the emphasis. Found by its rule id, so a renamed or
 * removed rule fails here instead of passing by finding nothing. */
describe('guideline pages in React: Density and accents', () => {
  const page = pages.find(p => p.file.endsWith('/DensityAndAccents.stories.tsx'))!;
  const panels = () => {
    const section = mount(page).querySelector('[data-rule="follow-the-consequence"]');
    expect(section, 'no rule "follow-the-consequence" on the page: the gate is checking nothing').toBeTruthy();
    return [...section!.querySelectorAll('[data-specimen]')].map(cell => {
      const grid = cell.querySelector('.gda-panes')!;
      return {
        kind: cell.getAttribute('data-specimen'),
        wide: [...grid.classList].find(c => c.endsWith('-wide')),
        cards: [...grid.children].map(card => ({
          title: card.querySelector('.ui-card__title')?.textContent?.trim(),
          accent: card.classList.contains('gda-pane--accent'),
        })),
      };
    });
  };
  it('the Do accents the saved pane and the Dont accents the source, in one card order', () => {
    const [doSide, dontSide] = panels();
    for (const side of [doSide, dontSide]) {
      expect(side.cards.map(c => c.title)).toEqual(['Extracted fields', 'Document preview']);
      expect(side.cards.filter(c => c.accent)).toHaveLength(1);
    }
    expect([doSide.kind, doSide.wide, doSide.cards.find(c => c.accent)!.title]).toEqual(['do', 'gda-panes--saved-wide', 'Extracted fields']);
    expect([dontSide.kind, dontSide.wide, dontSide.cards.find(c => c.accent)!.title]).toEqual(['dont', 'gda-panes--source-wide', 'Document preview']);
  });
});

/* The selection-accent pair differs only in where the tinted count sits: on the
 * selected tab in the Do, on a tab that is not selected in the Don't. JSDOM
 * applies no sheet, so the tint itself is the contrast walk's question. */
describe('guideline pages in React: Colour and theming', () => {
  const page = pages.find(p => p.file.endsWith('/ColourAndTheming.stories.tsx'))!;
  it('puts the tinted count on the selected tab in the Do and on another tab in the Dont', () => {
    const section = mount(page).querySelector('[data-rule="selection-accent"]');
    expect(section, 'no rule "selection-accent" on the page: the gate is checking nothing').toBeTruthy();
    const sides = [...section!.querySelectorAll('[data-specimen]')].map(cell => {
      const counts = [...cell.querySelectorAll('.ui-nav__tab .ui-nav__badge')];
      expect(counts, 'one count on each side').toHaveLength(1);
      return [cell.getAttribute('data-specimen'), counts[0].closest('.ui-nav__tab')!.classList.contains('is-active')];
    });
    expect(sides).toEqual([['do', true], ['dont', false]]);
  });
});

/* The Chart and Table switch replaces one view with the other, so it is a tab strip:
 * each tab controls a panel that names it back, and only the chosen panel shows.
 * Found by its rule id. JSDOM applies no sheet, so the underline look is the
 * pixel comparison's question, not this file's. */
describe('guideline pages in React: Charts', () => {
  const page = pages.find(p => p.file.endsWith('/Charts.stories.tsx'))!;
  const block = () => {
    const section = mount(page).querySelector('[data-rule="chart-table-switch"]');
    expect(section, 'no rule "chart-table-switch" on the page: the gate is checking nothing').toBeTruthy();
    return section!.querySelector('[data-specimen="do"] .ui-card')!;
  };
  const state = (card: Element) => [...card.querySelectorAll('[role="tab"]')].map(tab => {
    const panel = card.querySelector(`#${CSS.escape(tab.getAttribute('aria-controls') ?? '')}`);
    return {
      tab: tab.textContent, selected: tab.getAttribute('aria-selected'),
      panel: panel?.getAttribute('role'), labelledBy: panel?.getAttribute('aria-labelledby') === tab.id,
      shown: panel ? !panel.hidden : null, table: !!panel?.querySelector('table'), chart: !!panel?.querySelector('svg'),
    };
  });
  it('each tab controls a panel labelled by it, and Chart opens first', () => {
    const card = block();
    expect(card.querySelectorAll('[role="tablist"]')).toHaveLength(1);
    expect(state(card)).toEqual([
      { tab: 'Chart', selected: 'true', panel: 'tabpanel', labelledBy: true, shown: true, table: false, chart: true },
      { tab: 'Table', selected: 'false', panel: 'tabpanel', labelledBy: true, shown: false, table: false, chart: false },
    ]);
  });
  it('choosing Table shows the table panel and hides the chart', () => {
    const card = block();
    fireEvent.click(card.querySelectorAll('[role="tab"]')[1]);
    expect(state(card).map(s => [s.tab, s.selected, s.shown, s.table, s.chart])).toEqual([
      ['Chart', 'false', false, false, false], ['Table', 'true', true, true, false]]);
  });
  it('the arrow key moves the choice and the focus to the next tab', () => {
    const card = block();
    const [chart, table] = card.querySelectorAll<HTMLElement>('[role="tab"]');
    fireEvent.keyDown(chart, { key: 'ArrowRight' });
    expect([table.getAttribute('aria-selected'), document.activeElement === table, table.tabIndex, chart.tabIndex]).toEqual(['true', true, 0, -1]);
  });

  // #867: the block's Chart and Table switch keeps the neutral form, the way the
  // Chart component's own switch draws — the neutral form is the default, so a view
  // switch stays off the page's accent.
  it('the block switch keeps the neutral form, not the accent', () => {
    const strip = block().querySelector('[role="tablist"]');
    expect(strip).not.toHaveClass('ui-seg--accent');
  });

  // #863: the switch rule's cards sit inside the rule's own h2 section, so their
  // titles are h3, one level under it (Labels and titles, heading levels).
  it('the chart-table-switch card titles are headings one level under the rule', () => {
    const section = mount(page).querySelector('[data-rule="chart-table-switch"]');
    expect(section, 'no rule "chart-table-switch" on the page: the gate is checking nothing').toBeTruthy();
    const titles = [...section!.querySelectorAll('[data-specimen] .ui-card__title')];
    expect(titles.map(t => t.tagName.toLowerCase()), 'one card title per specimen block')
      .toEqual(['h3', 'h3', 'h3']);
  });

  // #863: the two new bar-label cards sit inside the rule's own h2 section, so
  // their titles are h3, one level under it (Labels and titles, heading levels).
  it('the bar-labels cards are headings one level under the rule', () => {
    const section = mount(page).querySelector('[data-rule="bar-labels-distinct"]');
    expect(section, 'no rule "bar-labels-distinct" on the page: the gate is checking nothing').toBeTruthy();
    const titles = [...section!.querySelectorAll('[data-specimen] .ui-card__title')];
    expect(titles.map(t => t.tagName.toLowerCase()), 'one card title per specimen half').toEqual(['h3', 'h3']);
  });

  // #863 P3: the repeated bar-label, rows, line and months charts name themselves
  // distinctly, so a reader listing the landmarks can tell one specimen from the next.
  it('names every repeated specimen chart distinctly', () => {
    const names = [...mount(page).querySelectorAll('[role="group"][aria-label]')]
      .map(group => group.getAttribute('aria-label')!);
    const repeats = names.filter(name => /^(Balance(?: against target)?|Cash collected by month|Net by region, six (?:bars|rows)|Net settled by month, first (?:half of the year|four months of the year)), /.test(name));
    // Eleven since #877 gave each Charts rule its own figures: three Balance cards, and a
    // pair each of Balance against target, Cash collected, Net by region and Net settled.
    expect(repeats.length, 'the repeated charts the page draws').toBe(11);
    expect(new Set(repeats).size, 'no two repeated charts share a name').toBe(11);
  });
});

/* The wide ledgers of Dashboards and reports, found by their Reference column. */
describe('guideline pages in React: Dashboards and reports', () => {
  const page = pages.find(p => p.file.endsWith('/DashboardsAndReports.stories.tsx'))!;
  // #863: the four wide ledgers scroll sideways, so each gets the kit's keyboard
  // stop: a named, focusable region (Accessibility minimums, keyboard first).
  // #863 P3: each region also carries a distinct name, so a reader listing the
  // landmarks can tell one Sales ledger from the next (landmark-unique).
  it('gives every wide ledger a distinct named keyboard stop', () => {
    const frames = [...mount(page).querySelectorAll('.ui-table-scroll')]
      .filter(frame => frame.querySelector('table thead th')?.textContent?.trim() === 'Reference');
    expect(frames.length, 'four ledger scroll regions on the page').toBe(4);
    for (const frame of frames) {
      expect(frame.getAttribute('role')).toBe('region');
      expect(frame.getAttribute('tabindex')).toBe('0');
    }
    expect(frames.map(frame => frame.getAttribute('aria-label')).sort(), 'each ledger names itself distinctly')
      .toEqual(['Sales ledger', 'Sales report rows', 'Sales with filters', 'Sales, 2026'].sort());
  });
});

/* The readout specimens of the Charts page stand inside each rule's own h2 section, so
 * their six card titles are h3, one level under it (Labels and titles, heading levels). */
describe('guideline pages in React: the readout cards on Charts', () => {
  const page = pages.find(p => p.file.endsWith('/Charts.stories.tsx'))!;
  it('the specimen cards are headings one level under the rule', () => {
    const titles = [...mount(page).querySelectorAll('[data-rule="overlay"] [data-specimen] .ui-card__title, [data-rule="not-only-hover"] [data-specimen] .ui-card__title')];
    expect(titles.length, 'six specimen cards on the page').toBe(6);
    expect(titles.map(t => t.tagName.toLowerCase()), 'each card title is an h3')
      .toEqual(Array(6).fill('h3'));
  });
});

/* Stands in for the structure reading-surface.test.js measures: every carrier of
 * the page's own prose stands inside the reading surface, and that surface's sheet
 * is on the page and paints it. */
const PROSE = 'h1, .gc-imperative, .gc-why, .gc-cell__cap, .gc-except, .gc-unmet, .gi-pages';
const offGround = (root: Element) => [...root.querySelectorAll(PROSE)]
  .filter(el => !el.closest('.gl-page')).map(el => `<${el.localName} class="${el.className}">`);
describe('guideline pages in React: the prose stands on the reading surface', () => {
  it('the ground sheet paints the reading surface', () => {
    expect(GROUND_CSS).toMatch(/\.gl-page\s*\{[^}]*background:\s*var\(--surface\)/);
  });
  it.each(pages.map(page => [page.file, page] as const))('%s', (_, page) => {
    const root = view(page);
    expect(root.querySelectorAll(PROSE).length, 'the page writes no prose this gate knows').toBeGreaterThan(0);
    expect(offGround(root)).toEqual([]);
    expect([...root.querySelectorAll('style')].some(el => el.textContent === GROUND_CSS.trim() || el.textContent!.includes('.gl-page {')),
      'the ground sheet is not on the page').toBe(true);
  });
  it('the check reports prose that leaves the ground', () => {
    const { container } = render(<div><div className="gl-page" /><h2 className="gc-imperative">Loose</h2></div>);
    expect(offGround(container)).toHaveLength(1);
  });
});

/* The overflow Do promises December in view. The web fonts widen the table after the
 * first scroll, so the frame scrolls to its end again once the fonts are ready.
 * Limits: JSDOM lays nothing out, so the widths are stubbed. Whether December is in
 * view in a real browser is the measurement on the pull request. */
describe('guideline pages in React: Dense tables', () => {
  const page = pages.find(p => p.file.endsWith('/DenseTables.stories.tsx'))!;
  it('scrolls the overflow Do to its end again after the fonts load', async () => {
    let width = 400;
    const left = new WeakMap<Element, number>();
    const proto = HTMLElement.prototype;
    const fonts = Object.getOwnPropertyDescriptor(document, 'fonts');
    let loaded!: () => void;
    Object.defineProperty(document, 'fonts', { configurable: true, value: { ready: new Promise<void>(r => { loaded = r; }) } });
    Object.defineProperty(proto, 'scrollWidth', { configurable: true, get: () => width });
    Object.defineProperty(proto, 'scrollLeft', { configurable: true,
      get() { return left.get(this) ?? 0; }, set(value: number) { left.set(this, value); } });
    try {
      const frame = mount(page).querySelector('[data-rule="overflow"] [data-specimen="do"] .ui-table-scroll');
      expect(frame, 'no scroll frame in the overflow Do: the gate is checking nothing').toBeTruthy();
      expect(frame!.scrollLeft).toBe(400);
      width = 463;
      loaded();
      await document.fonts.ready;
      await Promise.resolve();
      expect(frame!.scrollLeft).toBe(463);
    } finally {
      Reflect.deleteProperty(proto, 'scrollWidth');
      Reflect.deleteProperty(proto, 'scrollLeft');
      Reflect.deleteProperty(document, 'fonts');
      if (fonts) Object.defineProperty(document, 'fonts', fonts);
    }
  });
});

/* Each Motion rule draws one live pair: a kit button and the result it changes. Nothing
 * moves on load, and a press moves the Do with the kit's motion and the Don't with the
 * motion the rule forbids (#877). A motion is read from its class and from the page sheet,
 * because JSDOM resolves no custom property and runs no transition.
 * Limits: whether a motion is smooth, and whether the reduced-motion net stops it, is a
 * browser's question; stories/guideline-interactions.test.js measures both in Chromium. */
describe('guideline pages in React: Motion', () => {
  const page = pages.find(p => p.file.endsWith('/Motion.stories.tsx'))!;
  const sides = (root: Element, id: string) => {
    const section = root.querySelector(`[data-rule="${id}"]`);
    expect(section, `no rule "${id}" on the page: the gate is checking nothing`).toBeTruthy();
    const halves = [...section!.querySelectorAll('[data-specimen]')];
    expect(halves.map(h => h.getAttribute('data-specimen'))).toEqual(['do', 'dont']);
    return halves;
  };
  const press = (side: Element) => fireEvent.click(side.querySelector('.gm-demo > button')!);
  const RULES = ['after-load', 'every-change', 'durations', 'hover-at-once', 'easing', 'reduced'];
  it('draws one live pair for each rule, and nothing moves on load', () => {
    const root = mount(page);
    expect([...root.querySelectorAll('[data-rule]')].map(s => s.getAttribute('data-rule'))).toEqual(RULES);
    for (const id of RULES) for (const side of sides(root, id)) {
      expect(side.querySelectorAll('.gm-demo > button.ui-btn'), `${id}: one kit button`).toHaveLength(1);
      expect(side.querySelector('.m-slide-up, .m-fade-in, .ui-crossfade__out, .is-open'), `${id}: a motion on load`).toBeNull();
    }
    expect(root.querySelectorAll('.gl-stage, .gm-film'), 'a still frame is back').toHaveLength(0);
  });
  it('moves the Do with the kit and the Don\'t without it, after a press', () => {
    const root = mount(page);
    const [noticeDo, noticeDont] = sides(root, 'after-load');
    press(noticeDo); press(noticeDont);
    expect(noticeDo.querySelector('.m-slide-up .ui-toast')).toBeTruthy();
    expect(noticeDont.querySelector('.ui-toast')).toBeTruthy();
    expect(noticeDont.querySelector('.m-slide-up')).toBeNull();
    const [countDo, countDont] = sides(root, 'every-change');
    press(countDo); press(countDont);
    expect(countDo.querySelector('.ui-crossfade__out')?.textContent).toBe('3');
    expect(countDo.querySelector('.ui-crossfade__in')?.textContent).toBe('4');
    expect(countDont.querySelector('.ui-crossfade')).toBeNull();
    expect(countDont.textContent).toContain('4 items');
    const [detailsDo, detailsDont] = sides(root, 'durations');
    press(detailsDo);
    expect(detailsDo.querySelector('button')!.getAttribute('aria-expanded')).toBe('true');
    expect(detailsDo.querySelector('.gm-caret--slow')).toBeNull();
    expect(detailsDont.querySelector('.gm-caret--slow')).toBeTruthy();
    const [hoverDo, hoverDont] = sides(root, 'hover-at-once');
    expect(hoverDo.querySelector('.gm-hover-fade')).toBeNull();
    expect(hoverDont.querySelector('.gm-hover-fade')).toBeTruthy();
    const [panelDo, panelDont] = sides(root, 'easing');
    press(panelDo); press(panelDont);
    expect(panelDo.querySelector('.gm-panel.is-open:not(.gm-panel--ease)')).toBeTruthy();
    expect(panelDont.querySelector('.gm-panel.is-open.gm-panel--ease')).toBeTruthy();
    const [stateDo, stateDont] = sides(root, 'reduced');
    press(stateDo); press(stateDont);
    expect(stateDo.textContent).toContain('Enabled');
    expect(stateDo.querySelector('.m-fade-in')).toBeNull();
    expect(stateDont.querySelector('.m-fade-in')?.textContent).toBe('Enabled');
  });
  it('writes each Do motion with kit tokens and each Don\'t with the value its rule forbids', () => {
    const sheet = read('../../stories/guidelines/_motion.js');
    expect(sheet).toMatch(/\.gm-caret \{[^}]*transition: transform var\(--dur-fast\) var\(--ease\)/);
    expect(sheet).toMatch(/\.gm-caret--slow \{ transition-duration: 300ms; \}/);
    expect(sheet).toMatch(/\.gm-hover-fade\.ui-btn \{ transition: background-color var\(--dur-fast\)/);
    expect(sheet).toMatch(/\.gm-panel \{ transition: opacity var\(--dur-med\) var\(--ease\)[^}]*visibility var\(--dur-med\) linear/);
    expect(sheet).toMatch(/\.gm-panel--ease \{ transition-timing-function: ease; \}/);
  });
});
