// Shape gate for <Dropdown>, and the keyboard model under real key presses.
//
// Every shape case was compared with the vanilla dropdown() until #429 removed it: the
// container's class list plus the shape read off the DOM. The shape both agreed on is
// stored as a snapshot, written in the commit where the comparison last passed. The one
// thing never compared is `data-dropdown` on the container, which is deliberate — see
// the test that asserts its absence, at the foot of the shape block.
import { render, screen, cleanup, within, fireEvent, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, vi } from 'vitest';
import { dropdownMatch, filterPanelFit } from '@apliteni/apliteni-ui';
import { Dropdown, type DropdownProps, type DropdownEntry } from './Dropdown';
import { Field } from './Field';
import { classesOfEl } from './test/classlist';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import {
  leafRules, inNet,
  // stories/lib/motion-css.js is plain JS outside this workspace's tsconfig, and is
  // shared for its CSS reading exactly as stories/lib/contrast.js is.
  // @ts-expect-error -- untyped JS module, deliberately shared across the two gates.
} from '../../stories/lib/motion-css.js';
import {
  desugar, kitCssFor, parseColour, substitute,
  // @ts-expect-error -- untyped JS module, the same borrow the line above makes.
} from '../../stories/lib/contrast.js';

afterEach(cleanup);
/* The ResizeObserver chipRow({ observer: true }) installs is global, so a later test
 * would otherwise take the observed path by accident. */
afterEach(() => { delete (window as unknown as { ResizeObserver?: unknown }).ResizeObserver; });
/* phone() below spies on window.innerHeight and the trigger's own rect; restored
 * here rather than per test, so a later test cannot inherit either by accident. */
afterEach(() => { vi.restoreAllMocks(); });

/* jsdom has no ResizeObserver, which is why the `resize` cases below reach the
 * fallback path at all. This one reports on demand, so the path a browser actually
 * takes can be driven: observe() hands back the current box at once, as the real one
 * does, and the harness's settleRow() is the row changing afterwards — the shell's
 * rail finishing its 250ms. */
class FakeObserver {
  targets: Element[] = [];

  constructor(readonly cb: (entries: { target: Element }[], self: FakeObserver) => void) {
    FakeObserver.live.push(this);
  }

  observe(target: Element) { this.targets.push(target); this.cb([{ target }], this); }

  unobserve() { /* the component disconnects instead */ }

  disconnect() { this.targets.length = 0; }

  static live: FakeObserver[] = [];
}

const ROWS = '.ui-dropdown__item, .ui-dropdown__sep';

/** What both implementations have to agree on, read off a rendered container. */
function shape(dd: Element) {
  const trigger = dd.querySelector('.ui-dropdown__trigger')!;
  const panel = dd.querySelector('.ui-dropdown__panel')!;
  return {
    classes: classesOfEl(dd),
    trigger: {
      tag: trigger.tagName,
      cls: classesOfEl(trigger).join(' '),
      type: trigger.getAttribute('type'),
      haspopup: trigger.getAttribute('aria-haspopup'),
      expanded: trigger.getAttribute('aria-expanded'),
      label: trigger.getAttribute('aria-label'),
      value: trigger.querySelector('.ui-dropdown__value')?.textContent ?? null,
      chevron: trigger.querySelectorAll('.ui-dropdown__chevron').length,
      // The native attribute, which is what takes the stop out of the tab order
      // and what the sheet's disabled rule keys on. #580
      off: (trigger as HTMLButtonElement).disabled,
    },
    panel: {
      cls: classesOfEl(panel).join(' '),
      role: panel.getAttribute('role'),
      label: panel.getAttribute('aria-label'),
      maxHeight: (panel as HTMLElement).style.maxHeight || null,
    },
    sections: [...dd.querySelectorAll('.ui-dropdown__section')].map((s) => ({
      role: s.getAttribute('role'),
      hidden: (s as HTMLElement).hidden,
      label: s.getAttribute('aria-label'),
      head: s.querySelector('.ui-dropdown__group')?.textContent ?? null,
      headRole: s.querySelector('.ui-dropdown__group')?.getAttribute('role') ?? null,
      rows: s.querySelectorAll(ROWS).length,
    })),
    rows: [...dd.querySelectorAll(ROWS)].map((el) => ({
      // The tag is compared, not assumed: the factory renders an <a> for a menu row
      // carrying an href, and a shape that read only classes would call a strip of
      // <div>s identical to a list of links.
      tag: el.tagName,
      cls: classesOfEl(el).join(' '),
      role: el.getAttribute('role'),
      tabindex: el.getAttribute('tabindex'),
      value: el.getAttribute('data-value'),
      selected: el.getAttribute('aria-selected'),
      disabled: el.getAttribute('aria-disabled'),
      href: el.getAttribute('href'),
      target: el.getAttribute('target'),
      hook: el.hasAttribute('data-dd-item'),
      hidden: (el as HTMLElement).hidden,
      label: el.querySelector('.ui-dropdown__label')?.textContent ?? null,
      desc: el.querySelector('.ui-dropdown__desc')?.textContent ?? null,
      badge: el.querySelector('.ui-dropdown__badge')?.textContent ?? null,
      badgeCls: classesOfEl(el.querySelector('.ui-dropdown__badge') ?? el).join(' '),
      icons: [...el.querySelectorAll('.ui-dropdown__ic svg, .ui-dropdown__tick svg')]
        .map((svg) => (svg.parentElement as HTMLElement).className),
    })),
  };
}

/** The field, the list and the no-match region — the parts `search` adds. */
function searchShape(dd: Element) {
  const field = dd.querySelector('.ui-dropdown__search-input') as HTMLInputElement | null;
  const list = dd.querySelector('.ui-dropdown__list');
  const none = dd.querySelector('.ui-dropdown__none');
  const active = dd.querySelector('[data-dd-item].is-active');
  return {
    field: field && {
      role: field.getAttribute('role'),
      autocomplete: field.getAttribute('aria-autocomplete'),
      expanded: field.getAttribute('aria-expanded'),
      label: field.getAttribute('aria-label'),
      placeholder: field.placeholder,
      value: field.value,
      off: field.getAttribute('autocomplete'),
      spellcheck: field.getAttribute('spellcheck'),
      hook: field.hasAttribute('data-dd-search'),
      // The ids are React's own, so what is held is what they point AT.
      controlsTheList: field.getAttribute('aria-controls') === list?.id,
      namesTheActiveRow: (field.getAttribute('aria-activedescendant') ?? null) === (active?.id ?? null),
    },
    list: list && {
      role: list.getAttribute('role'),
      label: list.getAttribute('aria-label'),
      maxHeight: (list as HTMLElement).style.maxHeight || null,
    },
    glyph: dd.querySelectorAll('.ui-dropdown__search-ic svg').length,
    none: none && {
      role: none.getAttribute('role'),
      empty: none.getAttribute('data-dd-empty'),
      hint: none.getAttribute('data-dd-hint'),
      text: none.textContent,
    },
    // What the query did: which rows are left, and which one Enter would pick.
    showing: [...dd.querySelectorAll('[data-dd-item]')]
      .filter((el) => !(el as HTMLElement).hidden)
      .map((el) => el.querySelector('.ui-dropdown__label')?.textContent),
    active: active?.querySelector('.ui-dropdown__label')?.textContent ?? null,
    seps: [...dd.querySelectorAll('.ui-dropdown__sep')].map((el) => (el as HTMLElement).hidden),
    groups: [...dd.querySelectorAll('.ui-dropdown__section')]
      .filter((el) => !(el as HTMLElement).hidden)
      .map((el) => el.querySelector('.ui-dropdown__group')?.textContent),
    value: dd.querySelector('.ui-dropdown__value')?.textContent ?? null,
  };
}

/** Render one case and hold its classes and shape. Returns the container. */
function held(opts: DropdownProps) {
  const { container } = render(<Dropdown {...opts} />);
  const dd = container.querySelector('.ui-dropdown')!;
  expect({ classes: classesOfEl(dd), shape: shape(dd), search: searchShape(dd) }).toMatchSnapshot();
  return dd;
}

const MENU: DropdownEntry[] = [
  { label: 'Rename', icon: 'edit' },
  { label: 'Duplicate' },
  '---',
  { label: 'Archive', disabled: true },
  { label: 'Delete', danger: true },
];

const SELECT: DropdownEntry[] = [
  { label: 'v1.2.0', value: '1.2.0', selected: true, badge: 'Live' },
  { label: 'v1.1.0', value: '1.1.0' },
  { label: 'v1.0.0', value: '1.0.0', description: 'Last year’s release', badge: { text: 'EOL', tone: 'warn' } },
];

// The list #283 was reported on, cut to seven: accents, a disabled row, a separator.
const CURRENCIES: DropdownEntry[] = [
  { label: 'US dollar (USD)', value: 'USD', selected: true },
  { label: 'Canadian dollar (CAD)', value: 'CAD' },
  { label: 'Euro (EUR)', value: 'EUR' },
  { label: 'Polish złoty (PLN)', value: 'PLN' },
  '---',
  { label: 'Australian dollar (AUD)', value: 'AUD' },
  { label: 'Swiss franc (CHF)', value: 'CHF', disabled: true },
  { label: 'Japanese yen (JPY)', value: 'JPY' },
];

const SECTIONS = [
  { label: 'This project', items: [{ label: 'Settings', href: '/settings' }, { label: 'Members', href: '/members' }] },
  { label: 'Account', items: [{ label: 'Billing', href: '/billing' }, { separator: true } as const, { label: 'Sign out', danger: true }] },
];

const CASES: [string, DropdownProps][] = [
  ['an empty dropdown', {}],
  ['a menu', { items: MENU, ariaLabel: 'Row actions' }],
  ['a menu, inferred from items carrying no value', { items: [{ label: 'Rename' }, { label: 'Delete', danger: true }] }],
  ['a menu with links', { items: [{ label: 'Docs', href: '/docs' }, { label: 'Support', href: 'https://x.test', target: '_blank' }] }],
  ['a select, inferred from a selected item', { items: SELECT }],
  ['a select, named as one', { variant: 'select', items: [{ label: 'One' }, { label: 'Two' }] }],
  // SELECT sets `selected` on its first row only, so since #1079 that row is a radio item, and every row keeps the check's slot.
  ['a menu, named as one over items that carry values', { variant: 'menu', items: SELECT }],
  ['a select with a name and a value', { ariaLabel: 'Version', value: '1.2.0', items: SELECT }],
  ['a select with a placeholder and nothing picked', { variant: 'select', items: [{ label: 'One' }, { label: 'Two' }], placeholder: 'Pick one…' }],
  ['a link row inside a select is a plain option', { variant: 'select', items: [{ label: 'Docs', href: '/docs' }] }],
  ['a disabled row carrying an href is not a link', { items: [{ label: 'Docs', href: '/docs', disabled: true }] }],
  ['sections', { sections: SECTIONS }],
  ['a section with no label', { sections: [{ items: [{ label: 'One' }] }] }],
  ['a separator written as the shorthand', { items: ['---', { label: 'One' }] }],
  ['badges: a live one, a named tone, a neutral one', {
    items: [{ label: 'A', badge: 'live' }, { label: 'B', badge: { text: 'Beta', tone: 'warn' } }, { label: 'C', badge: 'New' }],
  }],
  ['the end edge', { items: MENU, align: 'end' }],
  ['opening upward', { items: MENU, direction: 'up' }],
  ['a capped, scrolling panel', { items: MENU, scroll: true }],
  ['a capped panel with a height', { items: MENU, scroll: 240 }],
  ['a panel class of its own', { items: MENU, panelClass: 'app-menu' }],
  ['a trigger class of its own', { items: MENU, triggerClass: 'app-trigger' }],
  ['no chevron', { items: MENU, chevron: false }],
  ['a trigger that is off', { items: MENU, ariaLabel: 'Row actions', disabled: true }],
  ['an id of its own', { items: MENU, id: 'row-actions' }],
  ['a named panel', { items: MENU, ariaLabel: 'Row actions' }],
  ['an icon in a row', { items: [{ label: 'Rename', icon: 'edit' }] }],
  ['a description under a label', { items: [{ label: 'Rename', description: 'Give it another name' }] }],
  ['a numeric value', { variant: 'select', items: [{ label: '25 rows', value: 25 }] }],
  // ---- search: the static render, before anything is wired or typed ----------
  ['a search field', { items: CURRENCIES, search: true, ariaLabel: 'Currency' }],
  ['a search field on a menu, whose rows become options', { items: MENU, search: true, ariaLabel: 'Actions' }],
  ['a search field with every line reworded', {
    items: CURRENCIES,
    ariaLabel: 'Currency',
    search: { placeholder: 'Find a currency', label: 'Search currencies', empty: 'Nothing called “{q}”', hint: 'Try the code.' },
  }],
  ['a preset query, filtered before any wiring runs', { items: CURRENCIES, ariaLabel: 'Currency', search: { query: 'dollar' } }],
  ['a preset query nothing matches, showing the empty state', { items: CURRENCIES, ariaLabel: 'Currency', search: { query: 'xyzzy' } }],
  ['a preset query of spaces, which narrows nothing', { items: CURRENCIES, ariaLabel: 'Currency', search: { query: '   ' } }],
  ['a search field over sections', { sections: SECTIONS, ariaLabel: 'Go to', search: { query: 'bill' } }],
  ['a capped, scrolling search panel', { items: CURRENCIES, ariaLabel: 'Currency', search: true, scroll: 240 }],
  ['a search field on a select', { variant: 'select', items: SELECT, search: true, ariaLabel: 'Version' }],
];

for (const [name, opts] of CASES) {
  it(`keeps the shape the vanilla dropdown agreed on: ${name}`, () => {
    held(opts);
  });
}

/* #888: the ghost trigger. JSDOM ranks the kit's own rules, with each state stamped as the
 * attribute desugar() writes for it. Light theme, default accent. Limits: the winning
 * declarations, not pixels, and no media query. */
describe('a ghost trigger', () => {
  const { css, vars } = kitCssFor('light');
  const sheet = document.createElement('style');
  beforeAll(() => { sheet.textContent = css; document.head.appendChild(sheet); });
  afterAll(() => sheet.remove());
  const paint = (props: Partial<DropdownProps>, state = '') => {
    render(<Dropdown variant="select" ariaLabel="Category" items={[{ label: 'Groceries', value: 'g' }]} {...props} />);
    const el = document.querySelector<HTMLElement>('.ui-dropdown__trigger')!;
    if (state) el.setAttribute('data-ui-state', state);
    const style = getComputedStyle(el);
    return { el, background: style.backgroundColor, edge: style.borderTopColor };
  };
  const clear = ['transparent', 'rgba(0, 0, 0, 0)'];

  it('is off by default, so a trigger keeps its edge and its ground', () => {
    const { el, edge } = paint({});
    expect(el).not.toHaveClass('ui-dropdown__trigger--ghost');
    expect(clear).not.toContain(edge);
  });
  it('draws no edge and no ground at rest', () => {
    const { el, background, edge } = paint({ ghost: true });
    expect(el).toHaveClass('ui-dropdown__trigger--ghost');
    expect(el.querySelector('.ui-dropdown__chevron')).not.toBeNull();
    expect(clear).toContain(background);
    expect(clear).toContain(edge);
  });
  it('takes the hovered row fill under the pointer, with no accent edge', () => {
    const { background, edge } = paint({ ghost: true }, 'hover');
    expect(parseColour(background)).toEqual(parseColour(substitute('var(--surface-3)', vars)));
    expect(clear).toContain(edge);
  });
  // #915: pressed and open keep the hover answer, so a ghost keeps the fill and takes no edge.
  it('keeps the hovered row fill, with no accent edge, while pressed and while open', () => {
    const pressed = paint({ ghost: true }, 'active');
    cleanup();
    const open = paint({ ghost: true });
    open.el.closest('.ui-dropdown')!.classList.add('open');
    const opened = getComputedStyle(open.el);
    for (const { background, edge } of [pressed, { background: opened.backgroundColor, edge: opened.borderTopColor }]) {
      expect(parseColour(background)).toEqual(parseColour(substitute('var(--surface-3)', vars)));
      expect(clear).toContain(edge);
    }
  });
  it('keeps the invalid edge and draws none when it is off', () => {
    expect(clear).not.toContain(paint({ ghost: true, 'aria-invalid': true }).edge);
    cleanup();
    const off = paint({ ghost: true, disabled: true });
    expect(clear).toContain(off.edge);
    expect(clear).toContain(off.background);
  });
});

/* #979: a trigger has a quiet button's look, so it answers as a quiet button does. Under the
 * pointer, pressed and open it takes the grey fill and keeps its own edge, with no accent. An off
 * trigger takes no fill. Same limits as above, in both themes. */
describe.each(['light', 'dark'] as const)('a trigger with the button look, in %s', (theme) => {
  const { css, vars } = kitCssFor(theme);
  const sheet = document.createElement('style');
  beforeAll(() => { sheet.textContent = css; document.head.appendChild(sheet); });
  afterAll(() => sheet.remove());
  const ink = (token: string) => parseColour(substitute(`var(${token})`, vars));
  const paint = (props: Partial<DropdownProps>, state = '', open = false) => {
    render(<Dropdown variant="select" ariaLabel="Category" items={[{ label: 'Groceries', value: 'g' }]} {...props} />);
    const el = document.querySelector<HTMLElement>('.ui-dropdown__trigger')!;
    if (state) el.setAttribute('data-ui-state', state);
    if (open) el.closest('.ui-dropdown')!.classList.add('open');
    const style = getComputedStyle(el);
    return { background: parseColour(style.backgroundColor), edge: parseColour(style.borderTopColor) };
  };

  // The edge takes a field's hover edge, so a trigger answers as the search field beside it. #1079
  it('takes the grey fill and the field hover edge under the pointer, pressed and open', () => {
    const rest = paint({});
    expect(rest.background).toEqual(ink('--surface'));
    for (const [state, open] of [['hover', false], ['active', false], ['', true]] as const) {
      cleanup();
      const { background, edge } = paint({}, state, open);
      expect(background).toEqual(ink('--surface-3'));
      expect(edge).toEqual(ink('--field-edge-hover'));
      expect(edge).not.toEqual(rest.edge);
      expect(edge).not.toEqual(ink('--accent'));
    }
  });
  it('takes no fill when it is off', () => {
    expect(paint({ disabled: true }, 'hover').background).toEqual(ink('--surface'));
  });
  it('sees the accent edge when a sheet puts it back', () => {
    const accent = '.ui-dropdown__trigger:enabled:hover:not(:focus-visible) { border-color: var(--accent); }';
    sheet.textContent = `${css}\n${desugar(substitute(accent, vars))}`;
    try {
      expect(paint({}, 'hover').edge).toEqual(ink('--accent'));
    } finally {
      sheet.textContent = css;
    }
  });
});

/* #915: an off ghost trigger draws no box in any state, also pressed with the pointer dragged
 * off it, in both themes. React sets `disabled`; kit markup can set `aria-disabled`, which keeps
 * the stop. Same limits as above: the winning declarations, not pixels. */
describe.each(['light', 'dark'] as const)('an off ghost trigger in %s', (theme) => {
  const { css } = kitCssFor(theme);
  const sheet = document.createElement('style');
  beforeAll(() => { sheet.textContent = css; document.head.appendChild(sheet); });
  afterAll(() => sheet.remove());
  const clear = ['transparent', 'rgba(0, 0, 0, 0)'];
  it.each(['disabled', 'aria-disabled'].flatMap((off) => ['', 'hover', 'active', 'hover active'].map((state) => [off, state])))(
    'draws no edge and no fill when %s at state "%s"', (off, state) => {
    render(<Dropdown variant="select" ariaLabel="Category" ghost items={[{ label: 'Groceries', value: 'g' }]} />);
    const el = document.querySelector<HTMLElement>('.ui-dropdown__trigger')!;
    el.setAttribute(off, off === 'disabled' ? '' : 'true');
    if (state) el.setAttribute('data-ui-state', state);
    const style = getComputedStyle(el);
    expect(clear).toContain(style.borderTopColor);
    expect(clear).toContain(style.backgroundColor);
  });
});

// #580: off is the button's own state. React Testing Library's pointer and
// keyboard model refuses a disabled control the way a browser does, so both
// halves of "no stop, no panel" are read here rather than asserted from markup.
it('an off trigger takes no keyboard stop and opens nothing', async () => {
  const user = userEvent.setup();
  const { container } = render(<Dropdown items={MENU} ariaLabel="Row actions" disabled />);
  const dd = container.querySelector('.ui-dropdown')!;
  const trigger = dd.querySelector('.ui-dropdown__trigger') as HTMLButtonElement;

  await user.click(trigger);
  expect(dd.classList.contains('open')).toBe(false);
  expect(trigger.getAttribute('aria-expanded')).toBe('false');

  await user.tab();
  expect(document.activeElement).not.toBe(trigger);
});

// #580 round two: the refusal is the component's own, not the browser's. Each
// event below is dispatched straight at the off trigger, which is what a page
// outside the pointer and keyboard model can still do — and what the vanilla
// face had to answer, where a hand-written `aria-disabled` trigger keeps its
// keyboard stop and no browser refuses anything. Enter on a <button> is a
// keydown whose default action is a click, so the pair is fired the way
// Chromium fires it; the arrows are the wiring's own way in.
// why: src/components/dropdown.test.js
it('an off trigger refuses the events a page can still dispatch at it', () => {
  const { container } = render(<Dropdown items={MENU} ariaLabel="Row actions" disabled />);
  const dd = container.querySelector('.ui-dropdown')!;
  const trigger = dd.querySelector('.ui-dropdown__trigger') as HTMLButtonElement;

  const shut = (how: string) => {
    expect(dd.classList.contains('open'), `${how} opened the panel`).toBe(false);
    expect(trigger.getAttribute('aria-expanded'), `${how} marked it expanded`).toBe('false');
  };

  fireEvent.click(trigger);
  shut('a click');

  if (fireEvent.keyDown(trigger, { key: 'Enter' })) fireEvent.click(trigger);
  shut('Enter');

  fireEvent.keyDown(trigger, { key: 'ArrowDown' });
  shut('ArrowDown');

  fireEvent.keyDown(trigger, { key: 'ArrowUp' });
  shut('ArrowUp');
});

it('renders open when it is told to, the way `open: true` does', () => {
  const opts: DropdownProps = { items: MENU, ariaLabel: 'Row actions' };
  const { container } = render(<Dropdown {...opts} defaultOpen />);
  const react = container.querySelector('.ui-dropdown')!;
  expect({ classes: classesOfEl(react), shape: shape(react) }).toMatchSnapshot();
});

it('leaves the container hook wireDropdown() looks for off, and keeps the row contract', () => {
  const { container } = render(<Dropdown items={MENU} />);
  const dd = container.querySelector('.ui-dropdown')!;
  expect(dd.hasAttribute('data-dropdown'), 'a vanilla wiring pass must not adopt this').toBe(false);
  expect(dd.querySelector('[data-dropdown-trigger]')).not.toBeNull();
  expect(dd.querySelector('[data-dropdown-panel]')).not.toBeNull();
  expect(dd.querySelectorAll('[data-dd-item]')).toHaveLength(4);
});

// ---- the keyboard and the pointer -------------------------------------------

const rowsOf = (dd: Element) => [...dd.querySelectorAll<HTMLElement>('[data-dd-item]')];
const openMenu = () => {
  const { container } = render(<Dropdown items={MENU} ariaLabel="Row actions" />);
  return container.querySelector('.ui-dropdown')!;
};

it('a click on the trigger opens and a second click closes', async () => {
  const user = userEvent.setup();
  const dd = openMenu();
  const trigger = within(dd as HTMLElement).getByRole('button');
  await user.click(trigger);
  expect(dd.classList.contains('open')).toBe(true);
  expect(trigger).toHaveAttribute('aria-expanded', 'true');
  await user.click(trigger);
  expect(dd.classList.contains('open')).toBe(false);
  expect(trigger).toHaveAttribute('aria-expanded', 'false');
});

it('ArrowDown on the trigger opens onto the first row, ArrowUp onto the selected one', async () => {
  const user = userEvent.setup();
  const { container } = render(<Dropdown variant="select" items={SELECT} />);
  const dd = container.querySelector('.ui-dropdown')!;
  const trigger = within(dd as HTMLElement).getByRole('button');
  trigger.focus();
  await user.keyboard('{ArrowDown}');
  expect(dd.classList.contains('open')).toBe(true);
  expect(document.activeElement).toBe(rowsOf(dd)[0]);
  await user.keyboard('{Escape}');
  expect(document.activeElement).toBe(trigger);
  await user.keyboard('{ArrowUp}');
  // v1.2.0 is the selected row here, and it is also the first; the case where the two
  // differ is the test below.
  expect(document.activeElement).toBe(rowsOf(dd)[0]);
});

it('ArrowUp on a closed select opens onto the row that is selected', async () => {
  const user = userEvent.setup();
  const { container } = render(<Dropdown variant="select" items={[
    { label: 'One', value: '1' }, { label: 'Two', value: '2', selected: true },
  ]} />);
  const dd = container.querySelector('.ui-dropdown')!;
  within(dd as HTMLElement).getByRole('button').focus();
  await user.keyboard('{ArrowUp}');
  expect(document.activeElement).toBe(rowsOf(dd)[1]);
});

it('the arrows walk the rows, wrap at both ends and step over a disabled row', async () => {
  const user = userEvent.setup();
  const dd = openMenu();
  within(dd as HTMLElement).getByRole('button').focus();
  await user.keyboard('{ArrowDown}');
  const rows = rowsOf(dd);
  const [rename, duplicate, archive, remove] = rows;
  expect(archive).toHaveAttribute('aria-disabled', 'true');
  expect(document.activeElement).toBe(rename);
  await user.keyboard('{ArrowDown}');
  expect(document.activeElement).toBe(duplicate);
  await user.keyboard('{ArrowDown}');
  expect(document.activeElement, 'the disabled row is not in the ring').toBe(remove);
  await user.keyboard('{ArrowDown}');
  expect(document.activeElement, 'and it wraps').toBe(rename);
  await user.keyboard('{ArrowUp}');
  expect(document.activeElement).toBe(remove);
});

it('Home and End go to the first and last rows', async () => {
  const user = userEvent.setup();
  const dd = openMenu();
  within(dd as HTMLElement).getByRole('button').focus();
  await user.keyboard('{ArrowDown}{End}');
  expect(document.activeElement).toBe(rowsOf(dd)[3]);
  await user.keyboard('{Home}');
  expect(document.activeElement).toBe(rowsOf(dd)[0]);
});

it('Enter and Space pick the row focus is on', async () => {
  const user = userEvent.setup();
  const picks: unknown[] = [];
  const { container } = render(
    <Dropdown variant="select" items={SELECT} onSelect={(v) => picks.push(v)} />);
  const dd = container.querySelector('.ui-dropdown')!;
  const trigger = within(dd as HTMLElement).getByRole('button');
  trigger.focus();
  await user.keyboard('{ArrowDown}{ArrowDown}{Enter}');
  expect(picks).toEqual(['1.1.0']);
  expect(dd.classList.contains('open'), 'picking closes the panel').toBe(false);
  expect(document.activeElement, 'and focus comes back to the trigger').toBe(trigger);
  await user.keyboard('{ArrowDown}{ }');
  expect(picks).toEqual(['1.1.0', '1.2.0']);
});

// #899: a trigger shows only its value or its placeholder. The name moves out of the
// trigger's text and into its accessible name. DOM text and names only.
it('the trigger shows only its value, and its name and value name it', () => {
  render(<>
    <Dropdown ariaLabel="Version" variant="select" items={SELECT} />
    <Dropdown ariaLabel="Owner" variant="select" items={[{ label: 'One' }, { label: 'Two' }]} placeholder="Choose an owner" />
  </>);
  const shown = (name: string) => screen.getByRole('button', { name }).querySelector(':scope > .ui-dropdown__line')!.textContent;
  expect(shown('Version: v1.2.0')).toBe('v1.2.0');
  expect(shown('Owner: Choose an owner')).toBe('Choose an owner');
});

// The review of #905: a menu trigger kept only "Select…" as its name. ariaLabel reaches a
// menu's accessible name, and a value that is the name is not said twice.
it('a menu trigger keeps the name it is given in ariaLabel', () => {
  render(<>
    <Dropdown variant="menu" ariaLabel="Row actions" items={MENU} />
    <Dropdown variant="menu" ariaLabel="Invoice actions" value="Invoice actions" items={MENU} />
  </>);
  const names = screen.getAllByRole('button').map((b) => b.getAttribute('aria-label'));
  expect(names).toEqual(['Row actions: Select…', 'Invoice actions']);
});

it('a pick writes itself into the trigger and moves the tick, the way selectOption() does', async () => {
  const user = userEvent.setup();
  const { container } = render(<Dropdown ariaLabel="Version" variant="select" items={SELECT} />);
  const dd = container.querySelector('.ui-dropdown')!;
  expect(dd.querySelector('.ui-dropdown__value')!.textContent).toBe('v1.2.0');
  await user.click(within(dd as HTMLElement).getByRole('button'));
  await user.click(screen.getByText('v1.1.0'));
  expect(dd.querySelector('.ui-dropdown__value')!.textContent).toBe('v1.1.0');
  const rows = rowsOf(dd);
  expect(rows.map((el) => el.getAttribute('aria-selected'))).toEqual(['false', 'true', 'false']);
  expect(rows.map((el) => el.classList.contains('is-selected'))).toEqual([false, true, false]);
});

// #1079: a chosen row paints no fill, so in a menu too the check marks it, and a screen reader hears
// it as checked. Without them the row's only mark is its label ink, which is colour alone.
it('a menu with a chosen row gives it the check and aria-checked, and keeps the other rows unchecked', () => {
  const items = [{ label: 'Payout', value: 'payout' }, { label: 'Report', value: 'report' }, { label: 'Invite', value: 'invite' }];
  const { container } = render(<Dropdown variant="menu" ariaLabel="Notifications" defaultOpen selectedValue="report" items={items} />);
  const rows = rowsOf(container.querySelector('.ui-dropdown')!);
  expect(rows.map((el) => el.getAttribute('role'))).toEqual(['menuitemradio', 'menuitemradio', 'menuitemradio']);
  expect(rows.map((el) => el.getAttribute('aria-checked'))).toEqual(['false', 'true', 'false']);
  expect(rows.map((el) => el.classList.contains('is-selected'))).toEqual([false, true, false]);
  expect(rows.map((el) => Boolean(el.querySelector('.ui-dropdown__tick')))).toEqual([true, true, true]);
});

it('keeps the full text as a title only while its label or description is cut', () => {
  const sw = vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockReturnValue(240);
  const cw = vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(120);
  const { container } = render(<Dropdown variant="menu" ariaLabel="Row actions" defaultOpen
    items={[{ label: 'Rename this row to something longer than the panel', description: 'Give the row a name that another person reads out loud' }]} />);
  sw.mockRestore();
  cw.mockRestore();
  const row = rowsOf(container.querySelector('.ui-dropdown')!)[0];
  expect(row.querySelector('.ui-dropdown__label')!.getAttribute('title')).toBeNull();
  expect(row.querySelector('.ui-dropdown__desc')!.getAttribute('title')).toBeNull();
  expect(row.getAttribute('title')).toBe('Rename this row to something longer than the panel — Give the row a name that another person reads out loud');
});

it('leaves a row without a title while its lines fit the panel', () => {
  // Why: jsdom lays nothing out, so both widths read 0 and no line overflows.
  const { container } = render(<Dropdown variant="menu" ariaLabel="Row actions" defaultOpen
    items={[{ label: 'Rename this row to something longer than the panel', description: 'Give the row a name that another person reads out loud' }]} />);
  const row = rowsOf(container.querySelector('.ui-dropdown')!)[0];
  expect(row.getAttribute('title')).toBeNull();
});

it('a menu with a chosen row with parts checks its title, ticks the row and keeps Archive a menu item', () => {
  const items = ['payout', 'report'].map((value) => ({ label: value, value, href: `#${value}`, onArchive: () => {} }));
  const { container } = render(<Dropdown variant="menu" ariaLabel="Notifications" defaultOpen selectedValue="report" items={items} />);
  const [plain, chosen] = [...container.querySelectorAll<HTMLElement>('.ui-dropdown__item.has-parts')];
  expect(chosen.classList.contains('is-selected')).toBe(true);
  for (const [row, checked] of [[plain, 'false'], [chosen, 'true']] as const) {
    const title = row.querySelector('.ui-dropdown__open')!;
    expect(title.getAttribute('role')).toBe('menuitemradio');
    expect(title.getAttribute('aria-checked')).toBe(checked);
    expect(title.getAttribute('title')).toBeNull();
    expect(row.querySelector('.ui-dropdown__tick')).not.toBeNull();
    expect(within(row).getByRole('menuitem', { name: 'Archive' })).toBeTruthy();
  }
});

// #1079 round 2: the check stands at the row's end, after the text, the status word and the time,
// and before Archive. Limit: the DOM order; src/styles/dropdown-panel.test.js holds the margins.
it('draws the check after the row\'s text, status word and time, and before Archive', () => {
  const { container } = render(<Dropdown variant="select" ariaLabel="Version" defaultOpen selectedValue="1"
    items={[{ label: 'v1', value: '1', description: 'Current', badge: 'Live' }]} />);
  const kids = (row: Element) => [...row.children].map((el) => el.className.split(' ')[0]);
  expect(kids(rowsOf(container.querySelector('.ui-dropdown')!)[0])).toEqual(['ui-dropdown__main', 'ui-dropdown__badge', 'ui-dropdown__tick']);
  cleanup();
  const parts = render(<Dropdown variant="menu" ariaLabel="Notifications" defaultOpen selectedValue="a"
    items={[{ label: 'A', value: 'a', href: '#a', icon: 'user', aside: '1 h', onArchive: () => {} }]} />);
  const row = parts.container.querySelector('.ui-dropdown__item.has-parts')!;
  expect(kids(row)).toEqual(['ui-dropdown__ic', 'ui-dropdown__main', 'ui-dropdown__aside', 'ui-dropdown__tick', 'ui-btn']);
});

// #1079 review: a menu that marks only its chosen row with `selected` still keeps one layout.
// Every row keeps the check's room at its end, so the status words line up.
it('a menu with one choice row gives every row the check slot, and the check shows only on the chosen row', () => {
  const { container } = render(<Dropdown variant="menu" ariaLabel="Projects" defaultOpen
    items={[{ label: 'Name', value: 'name' }, { label: 'Date', value: 'date', selected: true }]} />);
  const rows = rowsOf(container.querySelector('.ui-dropdown')!);
  expect(rows.map((el) => Boolean(el.querySelector(':scope > .ui-dropdown__tick')))).toEqual([true, true]);
  expect(rows.map((el) => el.classList.contains('is-selected'))).toEqual([false, true]);
  expect(rows.map((el) => [el.getAttribute('role'), el.getAttribute('aria-checked')])).toEqual([['menuitem', null], ['menuitemradio', 'true']]);
});

it('a menu with no chosen row keeps plain menu items and draws no check', () => {
  const { container } = render(<Dropdown variant="menu" ariaLabel="Row actions" defaultOpen items={[{ label: 'Edit' }, { label: 'Delete' }]} />);
  const rows = rowsOf(container.querySelector('.ui-dropdown')!);
  expect(rows.map((el) => [el.getAttribute('role'), el.getAttribute('aria-checked')])).toEqual([['menuitem', null], ['menuitem', null]]);
  expect(container.querySelector('.ui-dropdown__tick')).toBeNull();
});

it('a multiple dropdown checks rows in place, stays open and names every chosen value', async () => {
  const user = userEvent.setup();
  const MISSING = ['Missing unit', 'Missing category', 'Missing date'];
  function Host() {
    const [on, setOn] = useState<string[]>([]);
    return <Dropdown multiple ariaLabel="Missing" placeholder="Missing" items={MISSING.map((label) => ({ label, value: label, selected: on.includes(label) }))}
      onSelect={(v) => setOn((now) => (now.includes(String(v)) ? now.filter((x) => x !== v) : [...now, String(v)]))} />;
  }
  const { container } = render(<Host />);
  const dd = container.querySelector('.ui-dropdown')!;
  const trigger = within(dd as HTMLElement).getByRole('button');
  expect(trigger.getAttribute('aria-haspopup')).toBe('menu');
  await user.click(trigger);
  const rows = () => rowsOf(dd);
  expect(rows().map((el) => [el.getAttribute('role'), el.getAttribute('aria-checked')])).toEqual(MISSING.map(() => ['menuitemcheckbox', 'false']));
  expect(rows().every((el) => el.firstElementChild?.classList.contains('ui-dropdown__box') && !el.querySelector('.ui-dropdown__tick'))).toBe(true);
  await user.click(screen.getByText('Missing category'));
  expect(dd.classList.contains('open'), 'a choice keeps the menu open').toBe(true);
  expect(dd.querySelector('.ui-dropdown__value')!.textContent).toBe('Missing category');
  await user.keyboard('{ArrowDown}{ArrowDown}');
  expect(document.activeElement).toBe(rows()[0]);
  await user.keyboard('{ }');
  expect(document.activeElement, 'Space leaves the focus on its row').toBe(rows()[0]);
  expect(rows().map((el) => el.getAttribute('aria-checked'))).toEqual(['true', 'true', 'false']);
  expect(dd.querySelector('.ui-dropdown__value')!.textContent).toBe('Missing unit +1');
  expect(trigger.getAttribute('aria-label')).toBe('Missing: Missing unit +1, Missing category');
  await user.keyboard('{ }');
  expect(rows().map((el) => el.getAttribute('aria-checked'))).toEqual(['false', 'true', 'false']);
  await user.keyboard('{Escape}');
  expect(dd.classList.contains('open')).toBe(false);
  expect(document.activeElement).toBe(trigger);
});

describe('the box of a multiple row', () => {
  const { vars } = kitCssFor('light');
  const sheetOf = (kept: (condition: string) => boolean, source = readFileSync(join(dirname(expect.getState().testPath!), '../../src/styles/dropdown.css'), 'utf8')) => {
    const css = source.replace(/\/\*[\s\S]*?\*\//g, ' ');
    let out = '';
    let from = 0;
    for (let at = css.indexOf('@'); at >= 0; at = css.indexOf('@', from)) {
      const open = css.indexOf('{', at);
      let end = open + 1;
      for (let depth = 1; depth; end++) depth += css[end] === '{' ? 1 : css[end] === '}' ? -1 : 0;
      out += css.slice(from, at) + (kept(css.slice(at, open).trim()) ? css.slice(open + 1, end - 1) : '');
      from = end;
    }
    return desugar(out + css.slice(from)).replace(/::after/g, ' > .tick');
  };
  const rows = (css: string, state = '') => {
    const sheet = document.createElement('style');
    sheet.textContent = css;
    document.head.appendChild(sheet);
    const { container } = render(<Dropdown multiple ariaLabel="Missing" open onOpenChange={() => {}} items={[
      { label: 'Missing unit', value: 'unit', selected: true }, { label: 'Missing category', value: 'category' },
      { label: 'Missing receipt', value: 'receipt', disabled: true }, { label: 'Missing date', value: 'date', disabled: true, selected: true }]} />);
    const read = rowsOf(container).map((row) => {
      if (state) row.setAttribute('data-ui-state', state);
      const box = row.querySelector('.ui-dropdown__box')!;
      box.appendChild(document.createElement('i')).className = 'tick';
      const tick = getComputedStyle(box.querySelector('.tick')!);
      return { row, box: getComputedStyle(box), tick };
    }).map(({ row, box, tick }) => ({ row: getComputedStyle(row).minHeight, band: getComputedStyle(row).backgroundColor, ink: getComputedStyle(row.querySelector('.ui-dropdown__label')!).color,
      ground: box.backgroundColor, edge: box.borderTopColor, tick: tick.borderRightColor }));
    sheet.remove();
    cleanup();
    return read;
  };
  const forced = (source?: string) => {
    const read = rows(sheetOf((condition) => condition === '@media (forced-colors: active)', source).replace(/var\(--[\w-]+\)/g, 'rgb(1, 2, 3)'));
    return read.map(({ band, ink, ground, edge, tick }) => ({ band: band === 'rgba(0, 0, 0, 0)' ? 'Canvas' : band, ink: ink === 'rgb(1, 2, 3)' ? 'CanvasText' : ink,
      ground: ground === 'rgb(1, 2, 3)' ? 'Canvas' : ground, edge: edge === 'rgb(1, 2, 3)' ? 'CanvasText' : edge, tick: tick === 'rgb(1, 2, 3)' ? 'CanvasText' : tick }));
  };

  const archives = (css: string) => {
    const sheet = document.head.appendChild(document.createElement('style'));
    sheet.textContent = css;
    const { container } = render(<Dropdown ariaLabel="Missing" open onOpenChange={() => {}} items={[
      { label: 'Missing unit', value: 'unit', selected: true, onArchive: () => {} },
      { label: 'Missing date', value: 'date', disabled: true, selected: true, onArchive: () => {} }]} />);
    const read = [...container.querySelectorAll('.ui-dropdown__archive')].map((el) => getComputedStyle(el)).map((s) => [s.color, s.backgroundColor, s.borderTopColor]);
    sheet.remove();
    cleanup();
    return read;
  };

  it('keeps its tick on a system pair in forced colours, and goes GrayText when off', () => {
    const probe = document.body.appendChild(document.createElement('i'));
    const colour = (name: string) => { probe.style.color = name; return getComputedStyle(probe).color; };
    const [highlight, highlightText, grayText, canvas] = ['Highlight', 'HighlightText', 'GrayText', 'Canvas'].map(colour);
    probe.remove();
    const pairs = forced().map(({ ground, edge, tick }) => [ground, edge, tick].map((c) => (c === 'Canvas' ? canvas : c)));
    expect(pairs).toEqual([[highlight, highlightText, highlightText], expect.anything(), [canvas, grayText, expect.anything()], [canvas, grayText, grayText]]);
    expect(forced().map(({ band, ink }) => [band === 'Canvas' ? canvas : band, ink]), 'only an enabled chosen row takes the Highlight band; an off row is GrayText on Canvas')
      .toEqual([[highlight, highlightText], [canvas, 'CanvasText'], [canvas, grayText], [canvas, grayText]]);
    expect(archives(sheetOf((condition) => condition === '@media (forced-colors: active)')), 'Archive of an off chosen row is GrayText on Canvas, not HighlightText')
      .toEqual([[highlightText, 'rgba(0, 0, 0, 0)', highlightText], [grayText, canvas, grayText]]);
    const old = forced(readFileSync(join(dirname(expect.getState().testPath!), '../../src/styles/dropdown.css'), 'utf8')
      .replace('\n  .ui-dropdown__item.is-selected:not(.is-disabled) > .ui-dropdown__box { background: Highlight; }', ''));
    expect(old[0].ground, 'a Canvas box under a HighlightText tick is the defect this rule fixes').toBe('Canvas');
    expect(old[0].tick).toBe(highlightText);
  });

  it('takes the strong edge under the pointer, and is a tap tall on a coarse pointer', () => {
    const hovered = rows(substitute(sheetOf((condition) => condition === '@media (hover: hover)'), vars), 'hover');
    const strong = parseColour(substitute('var(--strong)', vars));
    expect(parseColour(hovered[1].edge)).toEqual(strong);
    expect(parseColour(hovered[2].edge)).not.toEqual(strong);
    expect(parseColour(rows(substitute(sheetOf(() => false), vars), 'hover')[1].edge)).not.toEqual(strong);
    expect(rows(substitute(sheetOf((condition) => condition === '@media (pointer: coarse)'), vars)).map(({ row }) => row)).toEqual(['44px', '44px', '44px', '44px']);
    expect(rows(substitute(sheetOf(() => false), vars))[0].row).not.toBe('44px');
  });
});

it('selectedValue controls both the trigger and the tick when a parent retains it', async () => {
  const user = userEvent.setup();
  const picks: unknown[] = [];
  const { container } = render(<Dropdown variant="select" ariaLabel="Version" selectedValue="1.1.0"
    items={SELECT} onSelect={(value) => picks.push(value)} />);
  const dd = container.querySelector('.ui-dropdown')!;
  expect(dd.querySelector('.ui-dropdown__value')).toHaveTextContent('v1.1.0');
  expect(rowsOf(dd).map((row) => row.getAttribute('aria-selected'))).toEqual(['false', 'true', 'false']);
  await user.click(within(dd as HTMLElement).getByRole('button'));
  await user.click(screen.getByText('v1.2.0'));
  expect(picks).toEqual(['1.2.0']);
  expect(dd.querySelector('.ui-dropdown__value')).toHaveTextContent('v1.1.0');
  expect(rowsOf(dd).map((row) => row.getAttribute('aria-selected'))).toEqual(['false', 'true', 'false']);
});

it('a pick survives a caller that rebuilds its items on every render', async () => {
  const user = userEvent.setup();
  // The ordinary call site: `items` is a fresh array of fresh objects each render, so
  // the row picked a moment ago is an equal object and not the same one.
  const Rebuilt = () => {
    const [n, setN] = useState(0);
    return (
      <>
        <button type="button" onClick={() => setN(n + 1)}>Re-render {n}</button>
        <Dropdown variant="select" ariaLabel="Version"
          items={['1.2.0', '1.1.0'].map((v) => ({ label: `v${v}`, value: v }))} />
      </>
    );
  };
  render(<Rebuilt />);
  const dd = document.querySelector('.ui-dropdown')!;
  await user.click(within(dd as HTMLElement).getByRole('button'));
  await user.click(screen.getByText('v1.1.0'));
  expect(rowsOf(dd).map((el) => el.getAttribute('aria-selected'))).toEqual(['false', 'true']);
  await user.click(screen.getByText(/Re-render/));
  expect(dd.querySelector('.ui-dropdown__value')!.textContent).toBe('v1.1.0');
  expect(rowsOf(dd).map((el) => el.getAttribute('aria-selected')),
    'the tick is on the row that was picked, not gone with the objects').toEqual(['false', 'true']);
});

it('two rows that share a label are told apart by their values', async () => {
  // A real list has these: two accounts called "Main", two regions called "Frankfurt"
  // under different providers. The pick is keyed on the value when there is one, so the
  // row that takes the tick is the row that was clicked and not its namesake.
  const user = userEvent.setup();
  const picks: unknown[] = [];
  const { container } = render(
    <Dropdown variant="select" ariaLabel="Account" onSelect={(v) => picks.push(v)} items={[
      { label: 'Main', value: 'eu-main' },
      { label: 'Main', value: 'us-main' },
      { label: 'Spare', value: 'spare' },
    ]} />);
  const dd = container.querySelector('.ui-dropdown')!;
  await user.click(within(dd as HTMLElement).getByRole('button'));
  await user.click(rowsOf(dd)[1]);
  expect(picks).toEqual(['us-main']);
  expect(rowsOf(dd).map((el) => el.getAttribute('aria-selected')),
    'the namesake above it keeps its own state').toEqual(['false', 'true', 'false']);
  expect(rowsOf(dd).map((el) => el.classList.contains('is-selected'))).toEqual([false, true, false]);
});

it('a caller that moves the selection itself takes the pick back', async () => {
  const user = userEvent.setup();
  const Held = () => {
    const [at, setAt] = useState('1.2.0');
    return (
      <>
        <button type="button" onClick={() => setAt('1.0.0')}>Elsewhere</button>
        <Dropdown variant="select" ariaLabel="Version"
          items={['1.2.0', '1.1.0', '1.0.0'].map((v) => ({ label: `v${v}`, value: v, selected: v === at }))} />
      </>
    );
  };
  render(<Held />);
  const dd = document.querySelector('.ui-dropdown')!;
  await user.click(within(dd as HTMLElement).getByRole('button'));
  await user.click(screen.getByText('v1.1.0'));
  expect(dd.querySelector('.ui-dropdown__value')!.textContent).toBe('v1.1.0');
  // The owner of the rows moves the selection for its own reasons — a refetch, another
  // control on the same query. What it says goes.
  await user.click(screen.getByText('Elsewhere'));
  expect(dd.querySelector('.ui-dropdown__value')!.textContent).toBe('v1.0.0');
  expect(rowsOf(dd).map((el) => el.getAttribute('aria-selected'))).toEqual(['false', 'false', 'true']);
});

it('a pick the caller took back does not come back when the caller returns to where it was', async () => {
  // A pick is taken back by the caller moving its selection, and taken back for good: a
  // list that goes a → b → a is one refetch and one undo, not permission for a pick made
  // three renders ago to reappear over the caller's own answer — silently, because
  // nothing reports it. Comparing the pick against the caller's current selection is not
  // enough for that; the pick has to be dropped when the caller first moves.
  const user = userEvent.setup();
  const Held = () => {
    const [at, setAt] = useState('1.2.0');
    return (
      <>
        <button type="button" onClick={() => setAt('1.1.0')}>To v1.1.0</button>
        <button type="button" onClick={() => setAt('1.2.0')}>Back to v1.2.0</button>
        <Dropdown variant="select" ariaLabel="Version"
          items={['1.2.0', '1.1.0', '1.0.0'].map((v) => ({ label: `v${v}`, value: v, selected: v === at }))} />
      </>
    );
  };
  render(<Held />);
  const dd = document.querySelector('.ui-dropdown')!;
  const value = () => dd.querySelector('.ui-dropdown__value')!.textContent;
  await user.click(within(dd as HTMLElement).getByRole('button', { name: /v1\.2\.0/ }));
  await user.click(screen.getByText('v1.0.0'));
  expect(value(), 'the reader picked it').toBe('v1.0.0');
  await user.click(screen.getByText('To v1.1.0'));
  expect(value(), 'the caller moved, so the caller wins').toBe('v1.1.0');
  await user.click(screen.getByText('Back to v1.2.0'));
  expect(value(), 'and it stays the caller’s when the caller goes back').toBe('v1.2.0');
  expect(rowsOf(dd).map((el) => el.getAttribute('aria-selected'))).toEqual(['true', 'false', 'false']);
});

it('a menu row reports its pick and does not move a tick', async () => {
  const user = userEvent.setup();
  const picks: string[] = [];
  const { container } = render(
    <Dropdown items={[{ label: 'Rename' }, { label: 'Delete', danger: true }]}
      onSelect={(_v, item) => picks.push(item.label)} />);
  const dd = container.querySelector('.ui-dropdown')!;
  await user.click(within(dd as HTMLElement).getByRole('button'));
  await user.click(screen.getByText('Delete'));
  expect(picks).toEqual(['Delete']);
  expect(dd.querySelectorAll('.ui-dropdown__tick')).toHaveLength(0);
});

it('a disabled row picks nothing and leaves the panel open', async () => {
  const user = userEvent.setup();
  const picks: string[] = [];
  const { container } = render(
    <Dropdown items={MENU} onSelect={(_v, item) => picks.push(item.label)} defaultOpen />);
  const dd = container.querySelector('.ui-dropdown')!;
  await user.click(screen.getByText('Archive'));
  expect(picks).toEqual([]);
  expect(dd.classList.contains('open')).toBe(true);
});

it('Escape closes and returns focus to the trigger; Tab closes and does not', async () => {
  const user = userEvent.setup();
  const dd = openMenu();
  const trigger = within(dd as HTMLElement).getByRole('button');
  trigger.focus();
  await user.keyboard('{ArrowDown}{Escape}');
  expect(dd.classList.contains('open')).toBe(false);
  expect(document.activeElement).toBe(trigger);
  await user.keyboard('{ArrowDown}');
  expect(dd.classList.contains('open')).toBe(true);
  await user.tab();
  expect(dd.classList.contains('open')).toBe(false);
});

it('a click outside closes it, and a click inside the panel does not', async () => {
  const user = userEvent.setup();
  render(<><button type="button">Elsewhere</button><Dropdown items={MENU} defaultOpen /></>);
  const dd = document.querySelector('.ui-dropdown')!;
  await user.click(dd.querySelector('.ui-dropdown__panel')!);
  expect(dd.classList.contains('open')).toBe(true);
  await user.click(screen.getByText('Elsewhere'));
  expect(dd.classList.contains('open')).toBe(false);
});

it('opening one dropdown closes another, as closeAllDropdowns() does', async () => {
  const user = userEvent.setup();
  render(
    <>
      <Dropdown items={MENU} ariaLabel="First" triggerContent="First" />
      <Dropdown items={MENU} ariaLabel="Second" triggerContent="Second" />
    </>,
  );
  const [first, second] = [...document.querySelectorAll('.ui-dropdown')];
  await user.click(screen.getByText('First'));
  expect(first.classList.contains('open')).toBe(true);
  await user.click(screen.getByText('Second'));
  expect(second.classList.contains('open')).toBe(true);
  expect(first.classList.contains('open')).toBe(false);
});

// ---- controlled, and the row a consumer draws --------------------------------

it('a controlled `open` is the host’s, and every close reports through onOpenChange', async () => {
  const user = userEvent.setup();
  const seen: boolean[] = [];
  const Held = () => {
    const [open, setOpen] = useState(false);
    return (
      <Dropdown items={MENU} open={open} onOpenChange={(next) => { seen.push(next); setOpen(next); }} />
    );
  };
  render(<Held />);
  const dd = document.querySelector('.ui-dropdown')!;
  await user.click(within(dd as HTMLElement).getByRole('button'));
  expect(seen).toEqual([true]);
  await user.keyboard('{Escape}');
  expect(seen).toEqual([true, false]);
  expect(dd.classList.contains('open')).toBe(false);
});

it('a host that refuses the change keeps the panel open', async () => {
  const user = userEvent.setup();
  render(<Dropdown items={MENU} open onOpenChange={() => {}} />);
  const dd = document.querySelector('.ui-dropdown')!;
  await user.keyboard('{Escape}');
  expect(dd.classList.contains('open'), 'the prop decides, not the component').toBe(true);
});

it('a row drawn by the caller keeps the row’s classes, role, tab stop and keyboard', async () => {
  const user = userEvent.setup();
  const picks: string[] = [];
  // Standing in for a router <Link>: a plain <a> with a prop of its own.
  const Link = ({ to, ...rest }: { to: string } & React.ComponentPropsWithoutRef<'a'>) => (
    <a data-to={to} href={to} {...rest} />
  );
  const items: DropdownEntry[] = [
    { label: 'Settings', href: '/settings' },
    { label: 'Members', href: '/members' },
  ];
  const { container } = render(
    <Dropdown items={items} onSelect={(_v, item) => picks.push(item.label)}
      row={(item, props) => <Link to={item.href!} {...props} />} />);
  const dd = container.querySelector('.ui-dropdown')!;
  const rows = rowsOf(dd);
  expect(rows.map((el) => el.tagName)).toEqual(['A', 'A']);
  expect(rows.map((el) => el.getAttribute('data-to'))).toEqual(['/settings', '/members']);
  // The same shape its own rows carry without a router link.
  const plain = render(<Dropdown items={items} />).container.querySelectorAll('.ui-dropdown')[0];
  expect(shape(dd).rows).toEqual(shape(plain).rows);
  within(dd as HTMLElement).getByRole('button').focus();
  await user.keyboard('{ArrowDown}');
  expect(document.activeElement).toBe(rows[0]);
  await user.keyboard('{ArrowDown}');
  expect(document.activeElement, 'the arrows still move').toBe(rows[1]);
  await user.keyboard('{Enter}');
  expect(picks).toEqual(['Members']);
});

// ---- search: typed into the component --------------------------------------------
//
// The same items and the same query, typed with real key presses, leave the rows and
// the picked row stored below. Each case was compared with the vanilla factory and its
// wiring until #429 removed them; the panel both agreed on is the snapshot. Nothing here
// re-implements the match: the component calls dropdownMatch(), held next.

/** Open the component, type, then read the panel back. */
async function typed(opts: DropdownProps, query: string) {
  const user = userEvent.setup();
  const { container, unmount } = render(<Dropdown {...opts} />);
  const dd = container.querySelector('.ui-dropdown')!;
  await user.click(dd.querySelector('.ui-dropdown__trigger')!);
  if (query) await user.type(dd.querySelector('.ui-dropdown__search-input')!, query);
  const read = searchShape(dd);
  unmount();
  return read;
}

const SEARCHABLE: DropdownProps = {
  ariaLabel: 'Currency', items: CURRENCIES, search: true,
};

const QUERIES: [string, string, DropdownProps][] = [
  ['nothing typed', '', SEARCHABLE],
  ['a word in the middle of the label', 'dollar', SEARCHABLE],
  ['the code at the end', 'usd', SEARCHABLE],
  ['a capital query against lowercase rows', 'DOLLAR', SEARCHABLE],
  ['a query that finds one row', 'yen', SEARCHABLE],
  ['an accent the row has and the query does not', 'zloty', SEARCHABLE],
  ['a query that finds the disabled row and nothing else', 'franc', SEARCHABLE],
  ['a query nothing matches', 'xyzzy', SEARCHABLE],
  ['a query of spaces, which narrows nothing', '   ', SEARCHABLE],
  ['one letter', 'a', SEARCHABLE],
  ['sections, where a whole group goes', 'bill', { sections: SECTIONS, ariaLabel: 'Go to', search: true }],
  ['sections, where both groups keep a row', 'e', { sections: SECTIONS, ariaLabel: 'Go to', search: true }],
];

for (const [name, query, opts] of QUERIES) {
  it(`hides what the vanilla wiring hid: ${name}`, async () => {
    expect(await typed(opts, query)).toMatchSnapshot();
  });
}

it('the rows it leaves showing are the ones the published matcher keeps', async () => {
  // The gate above holds stored panels; this one compares the result against the rule
  // itself, so a stored panel that was wrong all along still fails.
  const mine = await typed(SEARCHABLE, 'dollar');
  const byRule = CURRENCIES.filter((it) => typeof it !== 'string' && !('separator' in it))
    .filter((it) => dropdownMatch((it as { label: string }).label, 'dollar'))
    .map((it) => (it as { label: string }).label);
  expect(mine.showing).toEqual(byRule);
  expect(byRule.length).toBe(3);
});

// ---- search: the keyboard ----------------------------------------------------

const openSearch = async (props: Partial<DropdownProps> = {}) => {
  const user = userEvent.setup();
  const { container } = render(<Dropdown {...SEARCHABLE} {...props} />);
  const dd = container.querySelector('.ui-dropdown')!;
  await user.click(dd.querySelector('.ui-dropdown__trigger')!);
  return { user, dd, field: dd.querySelector('.ui-dropdown__search-input') as HTMLInputElement };
};

it('opening puts focus in the field, on the selected row, however it was opened', async () => {
  const { dd, field } = await openSearch();
  expect(document.activeElement).toBe(field);
  expect(searchShape(dd).active).toBe('US dollar (USD)');
  expect(field.getAttribute('aria-activedescendant')).toBe(dd.querySelector('.is-active')!.id);
});

it('the arrows walk the rows still showing and leave focus in the field', async () => {
  const { user, dd, field } = await openSearch();
  await user.type(field, 'dollar');
  expect(searchShape(dd).showing).toHaveLength(3);
  expect(searchShape(dd).active, 'the first row still showing').toBe('US dollar (USD)');
  await user.keyboard('{ArrowDown}');
  expect(searchShape(dd).active).toBe('Canadian dollar (CAD)');
  expect(document.activeElement, 'focus never leaves the field').toBe(field);
  await user.keyboard('{ArrowDown}{ArrowDown}');
  expect(searchShape(dd).active, 'and it wraps at the end').toBe('US dollar (USD)');
  await user.keyboard('{ArrowUp}');
  expect(searchShape(dd).active).toBe('Australian dollar (AUD)');
});

it('a disabled row is never the row Enter would pick', async () => {
  const { user, dd, field } = await openSearch();
  await user.type(field, 'franc');
  expect(searchShape(dd).showing, 'it is shown').toEqual(['Swiss franc (CHF)']);
  expect(searchShape(dd).active, 'and it is not picked').toBe(null);
  await user.keyboard('{ArrowDown}');
  expect(searchShape(dd).active).toBe(null);
});

it('Enter picks the active row, writes it into the trigger and closes', async () => {
  const picks: unknown[] = [];
  const { user, dd, field } = await openSearch({ variant: 'select', onSelect: (v) => picks.push(v) });
  await user.type(field, 'yen');
  await user.keyboard('{Enter}');
  expect(picks).toEqual(['JPY']);
  expect(dd.classList.contains('open')).toBe(false);
  expect(dd.querySelector('.ui-dropdown__value')!.textContent).toBe('Japanese yen (JPY)');
});

it('Enter with nothing showing does nothing', async () => {
  const picks: unknown[] = [];
  const { user, dd, field } = await openSearch({ onSelect: (v) => picks.push(v) });
  await user.type(field, 'xyzzy');
  await user.keyboard('{Enter}');
  expect(picks).toEqual([]);
  expect(dd.classList.contains('open')).toBe(true);
});

it('Home and End belong to the caret, not to the list', async () => {
  const { user, dd, field } = await openSearch();
  await user.type(field, 'dollar');
  await user.keyboard('{ArrowDown}');
  const active = searchShape(dd).active;
  await user.keyboard('{Home}');
  expect(searchShape(dd).active, 'Home moved the caret and not the pick').toBe(active);
  await user.keyboard('{End}');
  expect(searchShape(dd).active).toBe(active);
  expect(document.activeElement).toBe(field);
  expect(dd.classList.contains('open')).toBe(true);
});

it('Escape closes and returns focus to the trigger; Tab closes', async () => {
  const { user, dd, field } = await openSearch();
  await user.type(field, 'euro');
  await user.keyboard('{Escape}');
  expect(dd.classList.contains('open')).toBe(false);
  expect(document.activeElement).toBe(dd.querySelector('.ui-dropdown__trigger'));
  await user.keyboard('{ArrowDown}');
  expect(dd.classList.contains('open')).toBe(true);
  await user.tab();
  expect(dd.classList.contains('open')).toBe(false);
});

it('every open starts from the whole list', async () => {
  const { user, dd, field } = await openSearch();
  await user.type(field, 'yen');
  expect(searchShape(dd).showing).toHaveLength(1);
  await user.keyboard('{Escape}');
  await user.click(dd.querySelector('.ui-dropdown__trigger')!);
  expect((dd.querySelector('.ui-dropdown__search-input') as HTMLInputElement).value).toBe('');
  expect(searchShape(dd).showing).toHaveLength(7);
});

it('the pointer moves the pick, so Enter never takes a row other than the one under it', async () => {
  const { user, dd } = await openSearch();
  const row = [...dd.querySelectorAll('[data-dd-item]')][2];
  await user.hover(row);
  expect(searchShape(dd).active).toBe('Euro (EUR)');
});

it('a search dropdown whose rows the caller draws is still filtered and still picked', async () => {
  // The case #304 reports: a search dropdown whose rows must be router links. A plain
  // <a> with a prop of its own stands in for the router's <Link>.
  const user = userEvent.setup();
  const picks: string[] = [];
  const Link = ({ to, ...rest }: { to: string } & React.ComponentPropsWithoutRef<'a'>) => (
    <a data-to={to} {...rest} />
  );
  const items: DropdownEntry[] = [
    { label: 'Invoices', value: 'inv', href: '/invoices' },
    { label: 'Payouts', value: 'pay', href: '/payouts' },
    { label: 'Customers', value: 'cus', href: '/customers' },
  ];
  const { container } = render(
    <Dropdown ariaLabel="Go to" triggerContent="Jump to…" items={items} search
      onSelect={(_v, item) => picks.push(item.label)}
      row={(item, props) => <Link to={item.href!} {...props} />} />);
  const dd = container.querySelector('.ui-dropdown')!;
  await user.click(dd.querySelector('.ui-dropdown__trigger')!);
  const field = dd.querySelector('.ui-dropdown__search-input') as HTMLInputElement;
  expect([...dd.querySelectorAll('[data-dd-item]')].map((el) => el.tagName)).toEqual(['A', 'A', 'A']);
  await user.type(field, 'pay');
  expect(searchShape(dd).showing).toEqual(['Payouts']);
  expect(searchShape(dd).active).toBe('Payouts');
  // Enter clicks the row itself, which is what makes a router link navigate.
  await user.keyboard('{Enter}');
  expect(picks).toEqual(['Payouts']);
});

test('a status word is plain text, whatever its string or tone', () => {
  const cases: Array<string | { text: string; tone: string }> = [
    'Off', 'UNSET', 'Disabled', 'Archive', 'Archived',
    { text: 'Off', tone: 'neutral' }, { text: 'Archivado', tone: 'state' },
    { text: 'Off', tone: 'accent' }, '12 records', 'Archive guide', 'Live',
  ];
  const { container } = render(<Dropdown items={cases.map((badge, i) => ({ label: `Option ${i}`, badge }))} />);
  expect([...container.querySelectorAll('.ui-dropdown__badge')].map(el => el.className))
    .toEqual(cases.map(() => 'ui-dropdown__badge'));
});

// A muted row (#852): an item that is no longer current and can still be picked, under
// a category label. The word is text, so a reader without colour and a screen reader get it.
const UNITS = [
  { label: 'Studios', items: [
    { label: 'Birch Studio', value: 'birch' },
    { label: 'Cedar Studio', value: 'cedar', muted: 'Archived', badge: 'New' },
  ] },
  { label: 'Consultancies', items: [
    { label: 'Harbour Consulting', value: 'harbour' },
    { label: 'Kestrel Consulting', value: 'kestrel', muted: '  ' },
  ] },
];

it('a muted row carries its word as plain text, and the arrows and Enter still pick it', async () => {
  const user = userEvent.setup();
  const picks: unknown[] = [];
  const { container } = render(<Dropdown variant="select" ariaLabel="Unit" sections={UNITS} onSelect={(v) => picks.push(v)} />);
  const dd = container.querySelector('.ui-dropdown')! as HTMLElement;
  const trigger = within(dd).getByRole('button');
  const cedar = rowsOf(dd)[1];
  // The muted word takes the badge slot, in place of a badge the row also names.
  expect([...cedar.querySelectorAll('.ui-dropdown__badge')].map((el) => [el.className, el.textContent]))
    .toEqual([['ui-dropdown__badge', 'Archived']]);
  expect(cedar.getAttribute('aria-disabled')).toBeNull();
  expect(cedar.textContent).toBe('Cedar StudioArchived');
  // A blank word mutes nothing.
  expect(rowsOf(dd)[3].querySelector('.ui-dropdown__badge')).toBeNull();
  trigger.focus();
  await user.keyboard('{ArrowDown}{ArrowDown}');
  expect(document.activeElement).toBe(cedar);
  await user.keyboard('{Enter}');
  expect(picks).toEqual(['cedar']);
  // The closed trigger keeps the word after the name; a blank word adds nothing.
  expect(trigger.textContent).toBe('Cedar Studio (Archived)');
  await user.click(trigger);
  await user.click(rowsOf(dd)[3]);
  expect(trigger.textContent).toBe('Kestrel Consulting');
});

it('a caller-owned selection shows a muted row with its word in the trigger', () => {
  const { container } = render(<Dropdown variant="select" ariaLabel="Unit" sections={UNITS} selectedValue="cedar" />);
  expect(within(container as HTMLElement).getByRole('button').textContent).toBe('Cedar Studio (Archived)');
});

// The panel in a Field is as wide as its trigger, and the trigger is as wide as its widest
// hidden row. So a hidden row holds what its panel row draws after the label: the badge, or
// a muted row's state word. A muted row also measures its words as the trigger shows them. #888
// why: docs/components/forms.md#fields
// LIMITS: JSDOM lays nothing out, so this reads neither the room each line keeps for the
// check nor the widths.
it('in a Field, each hidden row holds its panel row\'s badge', () => {
  const items = [...UNITS[0].items, { label: 'v1.2.0', value: '1.2.0', badge: { text: 'Beta', tone: 'accent' as const } }];
  const { container } = render(<Field label="Unit">{(control) => <Dropdown {...control} variant="select" items={items} />}</Field>);
  const lines = [...container.querySelectorAll('.ui-dropdown__fit > .ui-dropdown__line')];
  expect(lines.map((line) => [line.textContent, line.querySelector('.ui-dropdown__badge')?.className ?? null])).toEqual([
    ['Select…', null],
    ['Birch Studio', null],
    ['Cedar StudioArchived', 'ui-dropdown__badge'],
    ['Cedar Studio (Archived)', null],
    ['v1.2.0Beta', 'ui-dropdown__badge'],
  ]);
});

// ---- A filter chip's menu -----------------------------------------------------
// Inside `.ui-filter-bar__chip` an open menu takes the kit's menu floor and slides
// back along the row. The arithmetic is the kit's, held by
// src/logic/dropdown-placement.test.js; what this half owns is writing the
// numbers the stylesheet reads, writing them again when the viewport moves, and
// giving a search panel's inline pin back on close. Each of the three was a defect
// this component shipped while the vanilla wiring did not.
// why: docs/components/bars.md#filter-bar
//
// LIMITS: JSDOM lays nothing out, so the row and the dropdown are given rects and
// the panel the width a browser would have bounded it to. That a rendered menu
// obeys the properties is scripts/evidence/filter-bar-fit.mjs's measurement.
// Left-to-right rows only.

const PANEL_PROPS = ['room', 'shift', 'floor'];
const SECTORS: DropdownEntry[] = [
  { label: 'All', value: 'All', selected: true },
  { label: 'Consumer Discretionary', value: 'cons' },
];

/** One <Dropdown> in a filter row, with the two rects filterPanelFit() reads and
 *  the width the stylesheet would have left the panel at. `resize()` moves the row
 *  the way a rotation does: new numbers, then the event. */
function chipRow({ rowWidth = 1200, left = 146, search = false, panelWidth = 240,
  observer = false } = {}) {
  // Installed before the render, because the open effect reads it. Taken off in afterEach.
  FakeObserver.live = [];
  if (observer) (window as unknown as { ResizeObserver?: unknown }).ResizeObserver = FakeObserver;
  const observers = FakeObserver.live;
  const { container } = render(
    <fieldset className="ui-filter-bar" data-filter-bar="">
      <legend className="ui-filter-bar__legend">Filters</legend>
      <fieldset className="ui-filter-bar__chip" data-filter-id="sector">
        <legend className="ui-filter-bar__legend">Sector</legend>
        <Dropdown variant="select" ariaLabel="Sector" items={SECTORS} search={search || undefined} />
      </fieldset>
    </fieldset>);
  const bar = container.querySelector('.ui-filter-bar')!;
  const dd = container.querySelector('.ui-dropdown')!;
  const panel = dd.querySelector('.ui-dropdown__panel') as HTMLElement;
  const at = { rowWidth, left, panelWidth };
  vi.spyOn(bar, 'getBoundingClientRect').mockImplementation(
    () => ({ left: 0, right: at.rowWidth, width: at.rowWidth }) as DOMRect);
  vi.spyOn(dd, 'getBoundingClientRect').mockImplementation(
    () => ({ left: at.left, right: at.left + 60, width: 60 }) as DOMRect);
  vi.spyOn(panel, 'offsetWidth', 'get').mockImplementation(() => at.panelWidth);
  vi.spyOn(panel, 'getBoundingClientRect').mockImplementation(
    () => ({ left: 0, right: at.panelWidth, width: at.panelWidth }) as DOMRect);
  return {
    user: userEvent.setup(), dd, panel, bar, observers,
    trigger: dd.querySelector('.ui-dropdown__trigger') as HTMLElement,
    fit: () => PANEL_PROPS.map((p) => panel.style.getPropertyValue(`--ui-filter-panel-${p}`)),
    resize: (next: Partial<typeof at>) => {
      Object.assign(at, next);
      window.dispatchEvent(new Event('resize'));
    },
    /** The row's own box changing, which is what a ResizeObserver reports. */
    settleRow: (next: Partial<typeof at>) => {
      Object.assign(at, next);
      for (const ro of observers) for (const target of ro.targets) ro.cb([{ target }], ro);
    },
    /** The panel's fade reaching its end. */
    endFade: () => {
      const e = new Event('transitionend') as TransitionEvent & { propertyName: string };
      e.propertyName = 'opacity';
      panel.dispatchEvent(e);
    },
  };
}

it('an open chip menu carries every number the kit measured', async () => {
  // Derived from the fit rather than listed, so a number the kit starts returning
  // and this component does not write fails here. React wrote two of the three,
  // which left the published `floor` argument unable to change a rendered width.
  const row = chipRow();
  await row.user.click(row.trigger);
  const fit = filterPanelFit(row.dd)!;
  const numbers = Object.entries(fit).filter(([, value]) => typeof value === 'number');
  expect(numbers).toHaveLength(3);
  for (const [key, value] of numbers) {
    expect(row.panel.style.getPropertyValue(`--ui-filter-panel-${key}`), key).toBe(`${value}px`);
  }
  expect(row.fit()).toEqual(['1054px', '0px', '240px']);
});

it('a viewport change re-measures a menu that is still open', async () => {
  // Opened in a 1200px row and left open in a 358px one — a rotation. Holding the
  // room it was fitted to put the menu 14px off the page.
  const row = chipRow();
  await row.user.click(row.trigger);
  expect(row.fit()).toEqual(['1054px', '0px', '240px']);
  row.resize({ rowWidth: 358 });
  expect(row.fit()).toEqual(['240px', '28px', '240px']);
});

it('a shut menu is given no numbers, and a resize does not start measuring', () => {
  // Shut, the panel keeps the trigger's width from the stylesheet alone, which is
  // what holds #467 on a page where nothing ran.
  const row = chipRow();
  expect(row.fit()).toEqual(['', '', '']);
  row.resize({ rowWidth: 358 });
  expect(row.fit()).toEqual(['', '', '']);
});

it('a searchable chip gives its pinned width back when its fade ends', async () => {
  const row = chipRow({ search: true });
  await row.user.click(row.trigger);
  expect(row.panel.style.getPropertyValue('--ui-dropdown-option-width')).toBe('240px');
  await row.user.keyboard('{Escape}');
  expect(row.dd.classList.contains('open')).toBe(false);
  expect(row.panel.style.getPropertyValue('--ui-dropdown-option-width')).toBe('240px');
  row.endFade();
  expect(row.panel.style.getPropertyValue('--ui-dropdown-option-width')).toBe('');
});

it('the boxes an open menu is fitted from are the ones that are watched', async () => {
  /* Not the viewport. `resize` fires before a row whose width is animating has
   * settled — the shell's rail transitions over --dur-med — so the handler read a
   * row 70px narrower than it ends up and the menu kept that number.
   *
   * The row, and every box laid out in it: the row's width is one half of the fit
   * and the chip's offset along the row is the other, and what moves that offset
   * is the size of the boxes in front of it. */
  const row = chipRow({ observer: true });
  await row.user.click(row.trigger);
  expect(row.observers.map((observer) => observer.targets)).toEqual([
    [row.bar, ...Array.from(row.bar.children), row.panel], [row.panel],
  ]);
});

it('a row that settles after the event is measured again', async () => {
  // A filter row opened at a wide viewport, then narrowed: the column under the
  // menu keeps moving. The menu has to end up at the row it settles at.
  const row = chipRow({ observer: true });
  await row.user.click(row.trigger);
  expect(row.fit()).toEqual(['1054px', '0px', '240px']);
  row.settleRow({ rowWidth: 143.625, left: 5 });
  expect(row.fit()).toEqual(['143.625px', '5px', '143.625px']);
  row.settleRow({ rowWidth: 214, left: 5 });
  expect(row.fit()).toEqual(['214px', '5px', '214px']);
});

it('the row is let go when the menu closes', async () => {
  const row = chipRow({ observer: true });
  await row.user.click(row.trigger);
  await row.user.keyboard('{Escape}');
  expect(row.observers[0].targets).toEqual([]);
});

it('where a row is watched, a resize does not measure as well', async () => {
  /* Two answers to one change, and the worse of them arrives second: the `resize`
   * handler reads the row mid-animation. It is the fallback for a view with no
   * ResizeObserver, not a second opinion. */
  const row = chipRow({ observer: true });
  await row.user.click(row.trigger);
  row.settleRow({ rowWidth: 214, left: 5 });
  expect(row.fit()).toEqual(['214px', '5px', '214px']);
  row.resize({ rowWidth: 143.625, left: 5 });
  expect(row.fit()).toEqual(['214px', '5px', '214px']);
});

/* A MutationObserver delivers in a microtask, and the click that opened the menu
 * mutated the trigger's aria-expanded. Drained before each case measures, so the
 * open's own record cannot be the one that answers the move. */
const flush = () => new Promise<void>((done) => { setTimeout(done, 0); });

const COUNTRIES: DropdownEntry[] = [
  { label: 'Worldwide EU', value: 'ww' },
  { label: 'Global marketwide', value: 'gm' },
];

/** Two chips in one row, the second one's offset along the row following the
 *  first one's width — the arithmetic a flex row does and jsdom does not. The
 *  row's own box never changes, which is the point: it is the second chip that
 *  moves, and it moves because a REAL prop update re-rendered the first. */
function chipPair({ rowWidth = 358, firstWidth = 150, panelWidth = 240 } = {}) {
  FakeObserver.live = [];
  (window as unknown as { ResizeObserver?: unknown }).ResizeObserver = FakeObserver;
  const observers = FakeObserver.live;
  const Bar = ({ first }: { first: string }) => (
    <fieldset className="ui-filter-bar" data-filter-bar="">
      <legend className="ui-filter-bar__legend">Filters</legend>
      <fieldset className="ui-filter-bar__chip" data-filter-id="country">
        <Dropdown variant="select" ariaLabel="Country" value={first} items={COUNTRIES} />
      </fieldset>
      <fieldset className="ui-filter-bar__chip" data-filter-id="sector">
        <Dropdown variant="select" ariaLabel="Sector" items={SECTORS} />
      </fieldset>
    </fieldset>);
  const { container, rerender } = render(<Bar first="Worldwide EU" />);
  const bar = container.querySelector('.ui-filter-bar')!;
  const chips = Array.from(container.querySelectorAll('.ui-filter-bar__chip'));
  const dd = chips[1].querySelector('.ui-dropdown')!;
  const panel = dd.querySelector('.ui-dropdown__panel') as HTMLElement;
  const at = { rowWidth, firstWidth, panelWidth };
  const GAP = 8;
  vi.spyOn(bar, 'getBoundingClientRect').mockImplementation(
    () => ({ left: 0, right: at.rowWidth, width: at.rowWidth }) as DOMRect);
  vi.spyOn(chips[0], 'getBoundingClientRect').mockImplementation(
    () => ({ left: GAP, right: GAP + at.firstWidth, width: at.firstWidth }) as DOMRect);
  vi.spyOn(dd, 'getBoundingClientRect').mockImplementation(() => {
    const left = GAP + at.firstWidth + GAP;
    return { left, right: left + 60, width: 60 } as DOMRect;
  });
  vi.spyOn(panel, 'offsetWidth', 'get').mockImplementation(() => at.panelWidth);
  return {
    user: userEvent.setup(), dd, panel, bar, chips, observers,
    trigger: chips[1].querySelector('.ui-dropdown__trigger') as HTMLElement,
    fit: () => PANEL_PROPS.map((p) => panel.style.getPropertyValue(`--ui-filter-panel-${p}`)),
    /** The first chip's value re-rendered from props, and the chip wider with it.
     *  No DOM is edited by hand: React replaces the text node. */
    relabel: async (first: string, width: number) => {
      at.firstWidth = width;
      rerender(<Bar first={first} />);
      await flush();
    },
    /** The first chip wider with nothing reporting it: no mutation, no observer
     *  entry. What the next measurement reads, and nothing has asked for one. */
    moveSilently: (width: number) => { at.firstWidth = width; },
    /** The first chip's own box being reported, which is what a ResizeObserver
     *  watching it reports when a font or an animation changes its width. Its box
     *  alone: taking the row's as well would let that entry stand in for this one. */
    growFirst: (width: number) => {
      at.firstWidth = width;
      for (const ro of observers) {
        for (const target of ro.targets) if (target === chips[0]) ro.cb([{ target }], ro);
      }
    },
  };
}

it('a chip that slides along an unchanged row is measured again', async () => {
  /* The row's width and height both stay the same while the chip in front of this
   * one grows, so the box the fit is measured from reports nothing. Measured at
   * 390px: re-rendering `Worldwide EU` as `Global marketwide` held the row at
   * 358 × 73.66px and carried this menu's right edge from 374px to 401.97px — a
   * 390px page 402px wide, with the menu over the edge. A prop update, which is
   * the half of #549 only this component can be shown. */
  const row = chipPair();
  await row.user.click(row.trigger);
  await flush();
  expect(row.fit()).toEqual(['240px', '48px', '240px']);
  await row.relabel('Global marketwide', 178);
  expect(row.fit()).toEqual(['240px', '76px', '240px']);
  const box = row.bar.getBoundingClientRect();
  expect([box.width, box.right]).toEqual([358, 358]);
});

it('a chip whose own box grows moves the menu beside it', async () => {
  /* The other way the chip in front can grow: its box changing size with no
   * mutation at all — a font arriving, or a width animating. */
  const row = chipPair();
  await row.user.click(row.trigger);
  await flush();
  expect(row.fit()).toEqual(['240px', '48px', '240px']);
  row.growFirst(178);
  expect(row.fit()).toEqual(['240px', '76px', '240px']);
});

it('a chip added in front of an open menu is measured and then watched', async () => {
  // A chip arriving brings a box nothing was watching yet.
  const row = chipPair();
  await row.user.click(row.trigger);
  await flush();
  const watched = row.observers[0].targets.length;
  const extra = document.createElement('fieldset');
  extra.className = 'ui-filter-bar__chip';
  row.bar.insertBefore(extra, row.chips[0]);
  await row.relabel('Worldwide EU', 178);
  expect(row.fit()).toEqual(['240px', '76px', '240px']);
  expect(row.observers[0].targets.length).toBeGreaterThan(watched);
});

it('a fit that lands on the same numbers writes nothing', async () => {
  /* Every write the fit makes lands on the panel, and the panel is inside the row
   * the observers watch. A fit that changed nothing must therefore write nothing,
   * or each answer is itself the next question — two <Dropdown>s in one row each
   * own an observer. */
  const row = chipPair();
  await row.user.click(row.trigger);
  await flush();
  const real = row.panel.style.setProperty.bind(row.panel.style);
  const spy = vi.fn(real);
  row.panel.style.setProperty = spy as typeof real;
  /* A chip wide enough for both values prints the new one without changing
   * width, so the chip beside it has not moved and the fit lands where it was. */
  await row.relabel('Global marketwide', 150);
  expect(row.fit()).toEqual(['240px', '48px', '240px']);
  expect(spy).not.toHaveBeenCalled();
  await row.relabel('Worldwide EU', 178);
  expect(spy).toHaveBeenCalled();
});

it('a change inside a panel is not a reason to measure again', async () => {
  /* A panel is `position: absolute`: nothing inside one can move a chip along its
   * row, so a mutation there is never news — and it is where every write the fit
   * makes lands. Driven by moving the chip with no mutation at all, so the
   * measurement would change if the panel's own class were taken as a reason. */
  const row = chipPair();
  await row.user.click(row.trigger);
  await flush();
  row.moveSilently(178);
  row.panel.classList.add('is-open');
  await flush();
  expect(row.fit()).toEqual(['240px', '48px', '240px']);
  row.chips[0].classList.add('is-wide');
  await flush();
  expect(row.fit()).toEqual(['240px', '76px', '240px']);
});

it('a closing chip menu keeps its open geometry until the fade ends', async () => {
  /* `.ui-dropdown.open` stops matching in the frame the menu closes; the panel goes
   * on being painted for --dur-med. Dropping the fit there collapsed an opaque 240px
   * menu to its 48px trigger and jumped it 67px sideways — #549, on the way out. */
  const row = chipRow();
  await row.user.click(row.trigger);
  expect(row.fit()).toEqual(['1054px', '0px', '240px']);
  await row.user.keyboard('{Escape}');
  expect(row.dd.classList.contains('open')).toBe(false);
  expect(row.panel.classList.contains('is-closing')).toBe(true);
  expect(row.fit()).toEqual(['1054px', '0px', '240px']);
  row.endFade();
  expect(row.panel.classList.contains('is-closing')).toBe(false);
  expect(row.fit()).toEqual(['', '', '']);
});

it('a closing chip menu drops its held geometry at once under reduced motion', async () => {
  vi.stubGlobal('matchMedia', () => ({ matches: true }));
  try {
    const row = chipRow();
    await row.user.click(row.trigger);
    expect(row.fit()).toEqual(['1054px', '0px', '240px']);
    await row.user.keyboard('{Escape}');
    expect(row.dd.classList.contains('open')).toBe(false);
    expect(row.panel.classList.contains('is-closing')).toBe(false);
    expect(row.fit()).toEqual(['', '', '']);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('only the panel\'s own fade ends the hold', async () => {
  // A row's background transition bubbles to the panel too, and it finishes first.
  const row = chipRow();
  await row.user.click(row.trigger);
  await row.user.keyboard('{Escape}');
  const other = new Event('transitionend', { bubbles: true }) as TransitionEvent & { propertyName: string };
  other.propertyName = 'background';
  row.dd.querySelector('.ui-dropdown__item')!.dispatchEvent(other);
  expect(row.panel.classList.contains('is-closing')).toBe(true);
  row.endFade();
  expect(row.panel.classList.contains('is-closing')).toBe(false);
});

it('the hold is released on a timer when transitionend never comes', async () => {
  // A fade that did not run fires nothing — and jsdom fires nothing at all, which is
  // the case this timer is written for. The length comes from the sheet.
  const row = chipRow();
  await row.user.click(row.trigger);
  await row.user.keyboard('{Escape}');
  expect(row.panel.classList.contains('is-closing')).toBe(true);
  await new Promise((done) => { setTimeout(done, 120); });
  expect(row.panel.classList.contains('is-closing')).toBe(false);
  expect(row.fit()).toEqual(['', '', '']);
});

it('re-opening mid-fade keeps the new fit and drops the hold', async () => {
  /* The abandoned wait must not fire late: it would clear the geometry the new open
   * has just written, leaving an OPEN menu at its trigger's width. */
  const row = chipRow();
  await row.user.click(row.trigger);
  await row.user.keyboard('{Escape}');
  expect(row.panel.classList.contains('is-closing')).toBe(true);
  await row.user.click(row.trigger);
  expect(row.dd.classList.contains('open')).toBe(true);
  expect(row.panel.classList.contains('is-closing')).toBe(false);
  expect(row.fit()).toEqual(['1054px', '0px', '240px']);
  await new Promise((done) => { setTimeout(done, 120); });
  expect(row.fit()).toEqual(['1054px', '0px', '240px']);
});

it('a chip menu that was never opened is given no geometry to hold', async () => {
  /* The close effect runs on first render too. Giving a never-opened panel the open
   * width is #467 exactly: a hidden box wider than its trigger widens the page. */
  const row = chipRow();
  expect(row.panel.classList.contains('is-closing')).toBe(false);
  expect(row.fit()).toEqual(['', '', '']);
  await new Promise((done) => { setTimeout(done, 120); });
  expect(row.panel.classList.contains('is-closing')).toBe(false);
});

it('a searchable chip caps its pinned width at the new row width', async () => {
  const row = chipRow({ search: true });
  await row.user.click(row.trigger);
  expect(row.panel.style.getPropertyValue('--ui-dropdown-option-width')).toBe('240px');
  row.resize({ rowWidth: 200, panelWidth: 200 });
  expect(row.fit()).toEqual(['200px', '146px', '200px']);
  expect(row.panel.style.getPropertyValue('--ui-filter-panel-span')).toBe('200px');
  expect(row.panel.style.getPropertyValue('--ui-dropdown-option-width')).toBe('240px');
});

/** The add control's menu in the same row (#496). Not a chip's, so what makes it a
 *  subject is the width it asks for; JSDOM loads no stylesheet, so the ask is set on
 *  the panel the way src/styles/filter-bar.css sets it. */
function addRow({ rowWidth = 1200, left = 146, panelWidth = 320, observer = false } = {}) {
  // Installed before the render, for the reason chipRow() gives. Taken off in afterEach.
  FakeObserver.live = [];
  if (observer) (window as unknown as { ResizeObserver?: unknown }).ResizeObserver = FakeObserver;
  const observers = FakeObserver.live;
  const { container } = render(
    <fieldset className="ui-filter-bar" data-filter-bar="">
      <legend className="ui-filter-bar__legend">Filters</legend>
      <div data-filter-add="">
        <Dropdown variant="menu" ariaLabel="Filter" items={SECTORS} />
      </div>
    </fieldset>);
  const bar = container.querySelector('.ui-filter-bar')!;
  const dd = container.querySelector('.ui-dropdown')!;
  const panel = dd.querySelector('.ui-dropdown__panel') as HTMLElement;
  panel.style.setProperty('--ui-filter-panel-ask', '320px');
  const at = { rowWidth, left, panelWidth };
  vi.spyOn(bar, 'getBoundingClientRect').mockImplementation(
    () => ({ left: 0, right: at.rowWidth, width: at.rowWidth }) as DOMRect);
  vi.spyOn(dd, 'getBoundingClientRect').mockImplementation(
    () => ({ left: at.left, right: at.left + 99, width: 99 }) as DOMRect);
  vi.spyOn(panel, 'offsetWidth', 'get').mockImplementation(() => at.panelWidth);
  return {
    user: userEvent.setup(), dd, panel, bar, observers,
    trigger: dd.querySelector('.ui-dropdown__trigger') as HTMLElement,
    fit: () => PANEL_PROPS.map((p) => panel.style.getPropertyValue(`--ui-filter-panel-${p}`)),
    resize: (next: Partial<typeof at>) => {
      Object.assign(at, next);
      window.dispatchEvent(new Event('resize'));
    },
    settleRow: (next: Partial<typeof at>) => {
      Object.assign(at, next);
      for (const ro of observers) for (const target of ro.targets) ro.cb([{ target }], ro);
    },
    endFade: () => {
      const e = new Event('transitionend') as TransitionEvent & { propertyName: string };
      e.propertyName = 'opacity';
      panel.dispatchEvent(e);
    },
  };
}

it("an open add menu carries the width it asks for, not a chip's floor", async () => {
  // 320, not 240: a catalogue with a field over it reads "Searc" at a chip's floor.
  const row = addRow();
  await row.user.click(row.trigger);
  expect(row.fit()).toEqual(['1054px', '0px', '320px']);
});

it('a viewport change re-measures an add menu that is still open', async () => {
  /* The add menu asks for 320px where a chip asks for 240px, so it is the first menu
   * in the row whose stale fit shows on a phone: 240 fits a 288px row and 320 does
   * not. Opened in a 1200px row, then the row a 390px view gives it, then a 320px
   * one — the panel slides back where there is room behind it and takes the row's
   * own width where there is not. */
  const row = addRow();
  await row.user.click(row.trigger);
  expect(row.fit()).toEqual(['1054px', '0px', '320px']);
  row.resize({ rowWidth: 358, left: 250 });
  expect(row.fit(), 'a 358px row still holds the 320px ask').toEqual(['320px', '212px', '320px']);
  row.resize({ rowWidth: 288, left: 16, panelWidth: 288 });
  expect(row.fit(), 'a 288px row decides instead').toEqual(['288px', '16px', '288px']);
});

it("the add menu's own row is the box that is watched", async () => {
  /* The catalogue is not inside a `.ui-filter-bar__chip`, so a watcher keyed on the
   * chip would leave this one menu on the `resize` fallback while every chip beside
   * it took the observer. filterPanelRow() answers for both halves, so the catalogue
   * is watched the way a chip's menu is: the row, and every box laid out in it. */
  const row = addRow({ observer: true });
  await row.user.click(row.trigger);
  expect(row.observers.length, 'one observer for the add menu too').toBe(1);
  expect(row.observers[0].targets, 'the row and what it lays out, not the wrapper and not the view')
    .toEqual([row.bar, ...Array.from(row.bar.children), row.panel]);
  row.settleRow({ rowWidth: 358, left: 250 });
  expect(row.fit(), 'and the ask survives the re-fit').toEqual(['320px', '212px', '320px']);
});

it('a closing add menu keeps its open geometry until the fade ends', async () => {
  // The hold reaches the catalogue as well: 320px of panel collapsing to a 99px
  // trigger is the same repaint on the way out, with 221px more of it.
  const row = addRow();
  await row.user.click(row.trigger);
  expect(row.fit()).toEqual(['1054px', '0px', '320px']);
  await row.user.click(row.trigger);
  expect(row.dd.classList.contains('open')).toBe(false);
  expect(row.panel.classList.contains('is-closing'), 'the hold is on').toBe(true);
  expect(row.fit(), 'and the geometry with it').toEqual(['1054px', '0px', '320px']);
  row.endFade();
  expect(row.panel.classList.contains('is-closing')).toBe(false);
  expect(row.fit(), 'given back once nothing is painted').toEqual(['', '', '']);
});

it('a dropdown outside a filter row is given no numbers at all', async () => {
  const user = userEvent.setup();
  const { container } = render(<Dropdown ariaLabel="Actions" items={SECTORS} />);
  const panel = container.querySelector('.ui-dropdown__panel') as HTMLElement;
  await user.click(container.querySelector('.ui-dropdown__trigger')!);
  window.dispatchEvent(new Event('resize'));
  expect(PANEL_PROPS.map((p) => panel.style.getPropertyValue(`--ui-filter-panel-${p}`))).toEqual(['', '', '']);
});

// #519: under reduced motion `.ui-dropdown__search` held the field hidden for the frame
// the panel opened in, and the focus call below landed nowhere. The cure is one rule in
// src/styles/dropdown.css, which both faces load, keyed on the panel's open markup:
// `.open > [data-dropdown-panel] *`. What this side answers for is that React's panel IS
// that markup — the data hook on a direct child of a container carrying `open`.
//
// Limits: jsdom evaluates no media query and runs no transition, so the rule is read out
// of the sheet and matched against the rendered tree. Chrome's obedience was measured by
// hand; #519 carries the before and after. stories/reveal-focus.test.js asks the same of
// every curtain in the kit.
describe('reduced motion: the panel the keyboard opens', () => {
  /** The sheet both faces load. Located from the test's own path, as Timeline's does. */
  const readKitSheet = (name: string) => readFileSync(
    join(dirname(expect.getState().testPath!), '../../src/styles', name), 'utf8');

  it('is reached by the sheet\'s reduced-motion rule, every element inside it', async () => {
    const rules = leafRules(readKitSheet('dropdown.css')) as Array<
      { selector: string; decls: Array<{ prop: string; value: string; important: boolean }> }>;
    const off = rules
      .filter((r) => inNet(r) && r.decls.some((d) => d.prop === 'transition' && d.important && d.value === 'none'))
      .map((r) => r.selector);
    expect(off).not.toEqual([]);
    const user = userEvent.setup();
    const { container } = render(
      <Dropdown ariaLabel="Country" variant="select" search
        items={[{ label: 'Germany', value: 'de', selected: true }, { label: 'France', value: 'fr' }]} />);
    const trigger = container.querySelector('.ui-dropdown__trigger') as HTMLElement;
    trigger.focus();
    await user.keyboard('{ArrowDown}');
    // The field has the focus the bug took away. Asserted here and not only in the
    // keyboard block, because a panel that never opened would pass the cover check below
    // without measuring anything.
    expect(document.activeElement).toBe(container.querySelector('.ui-dropdown__search-input'));

    const panel = container.querySelector('[data-dropdown-panel]')!;
    expect(panel.parentElement!.classList.contains('open')).toBe(true);
    const inside = [...panel.querySelectorAll('*')];
    expect(inside.length).toBeGreaterThan(3);
    expect(inside.filter((el) => !off.some((s) => el.matches(s)))).toEqual([]);
  });
});

/* #572: the panel stays inside the view it is laid out in, shut as well as open.
 * This half owns WHEN the fit is asked and that its answer lands on the panel; the
 * arithmetic is the kit's own.
 *
 * JSDOM lays nothing out, so the two boxes the fit reads are supplied here. */
function laidOut(where: { panelLeft: number; panelWidth?: number; view?: number }) {
  const spy = vi.spyOn(Element.prototype, 'getBoundingClientRect');
  Object.defineProperty(document.documentElement, 'clientWidth', { value: where.view ?? 375, configurable: true });
  // `where` is read on each call rather than destructured, so a test can move the
  // trigger — the move that resizes nothing is half of this rule.
  spy.mockImplementation(function box(this: Element) {
    const panel = this.classList.contains('ui-dropdown__panel');
    const shift = panel ? parseFloat((this as HTMLElement).style.marginLeft) || 0 : 0;
    const left = panel ? where.panelLeft + shift : 0;
    const width = panel ? (where.panelWidth ?? 240) : 96;
    return {
      left, right: left + width, width, top: 0, bottom: 31, height: 31, x: left, y: 0,
      toJSON: () => ({}),
    } as DOMRect;
  });
  return spy;
}

it('a shut panel over the edge of the view is brought back inside it', () => {
  // align: 'end' near the start of a row: the panel's right edge is the trigger's,
  // so it reaches back past 0. Nothing has been clicked.
  const spy = laidOut({ panelLeft: -136 });
  const { container } = render(<Dropdown items={[{ label: 'Settings' }]} triggerContent="Period" align="end" />);
  const panel = container.querySelector<HTMLElement>('.ui-dropdown__panel')!;
  expect(panel.style.marginLeft).toBe('144px');
  expect(panel.getBoundingClientRect().left).toBe(8);
  spy.mockRestore();
});

it('a panel with room keeps the edge align asked for', () => {
  const spy = laidOut({ panelLeft: 40, view: 1280 });
  const { container } = render(<Dropdown items={[{ label: 'Settings' }]} triggerContent="Actions" />);
  expect(container.querySelector<HTMLElement>('.ui-dropdown__panel')!.style.marginLeft).toBe('');
  spy.mockRestore();
});

it('opening asks again, so a panel opened after a resize is fitted to the view it has', async () => {
  const user = userEvent.setup();
  const spy = laidOut({ panelLeft: 200 });
  const { container } = render(<Dropdown items={[{ label: 'Settings' }]} triggerContent="Actions" />);
  const panel = container.querySelector<HTMLElement>('.ui-dropdown__panel')!;
  expect(panel.style.marginLeft).toBe('-73px');
  Object.defineProperty(document.documentElement, 'clientWidth', { value: 1280, configurable: true });
  await user.click(container.querySelector('.ui-dropdown__trigger')!);
  expect(panel.style.marginLeft).toBe('');
  spy.mockRestore();
});

// A mutation observer's callback is a microtask, so a sweep is one tick away.
const settled = () => new Promise((done) => { setTimeout(done, 0); });

it('a trigger moved by its row, with nothing resized, is followed', async () => {
  const user = userEvent.setup();
  // align: 'end' at the start of a 390px row, then the row holds its children at
  // the other end: every box the same size, and no observer of a size sees it.
  const at = { panelLeft: -136, view: 390 };
  const spy = laidOut(at);
  const { container } = render(
    <div style={{ display: 'flex' }}>
      <Dropdown items={[{ label: 'Settings' }]} triggerContent="Period" align="end" />
    </div>,
  );
  const panel = container.querySelector<HTMLElement>('.ui-dropdown__panel')!;
  await user.click(container.querySelector('.ui-dropdown__trigger')!);
  expect(panel.style.marginLeft).toBe('144px');
  at.panelLeft = 110;
  container.firstElementChild!.setAttribute('style', 'display:flex;justify-content:flex-end');
  await settled();
  expect(panel.style.marginLeft).toBe('');
  expect(panel.getBoundingClientRect().left).toBe(110);
  spy.mockRestore();
});

it('a panel shut after its anchor moved is fitted on the way out', async () => {
  const user = userEvent.setup();
  const at = { panelLeft: -136, view: 390 };
  const spy = laidOut(at);
  const { container } = render(<Dropdown items={[{ label: 'Settings' }]} triggerContent="Period" align="end" />);
  const panel = container.querySelector<HTMLElement>('.ui-dropdown__panel')!;
  const trigger = container.querySelector('.ui-dropdown__trigger')!;
  await user.click(trigger);
  at.panelLeft = 110;
  await user.click(trigger);
  // A shut panel is laid out, so a stale shift goes on widening the page: #572's
  // review measured one left at 237.6…477.6 on a 390px screen with nothing open.
  expect(panel.style.marginLeft).toBe('');
  spy.mockRestore();
});

it('an ancestor scrolled sideways moves the open panel with the trigger', async () => {
  const user = userEvent.setup();
  const at = { panelLeft: 260, view: 390 };
  const spy = laidOut(at);
  const { container } = render(<Dropdown items={[{ label: 'Settings' }]} triggerContent="Period" />);
  const panel = container.querySelector<HTMLElement>('.ui-dropdown__panel')!;
  await user.click(container.querySelector('.ui-dropdown__trigger')!);
  expect(panel.style.marginLeft).toBe('-118px');
  // The scroll changes no style and resizes nothing; only the coordinates move.
  at.panelLeft = 10;
  window.dispatchEvent(new Event('scroll'));
  expect(panel.style.marginLeft).toBe('');
  expect(panel.getBoundingClientRect().left).toBe(10);
  spy.mockRestore();
});

it('a sibling text node that grows moves the trigger, and the panel follows', async () => {
  const user = userEvent.setup();
  const at = { panelLeft: 8, view: 390 };
  const spy = laidOut(at);
  const { container } = render(
    <div style={{ display: 'flex' }}>
      <Dropdown items={[{ label: 'Settings' }]} triggerContent="Period" />
    </div>,
  );
  const row = container.firstElementChild!;
  // The text node goes in before the panel opens, so growing it later is the only
  // change under the open panel — and it is neither a child list nor an attribute.
  const text = document.createTextNode('a');
  row.insertBefore(text, row.firstChild);
  const panel = container.querySelector<HTMLElement>('.ui-dropdown__panel')!;
  await user.click(container.querySelector('.ui-dropdown__trigger')!);
  expect(panel.style.marginLeft).toBe('');
  // A longer run of text pushes the trigger along the row with every box the fit
  // reads the same size.
  at.panelLeft = 234;
  text.data = 'a'.repeat(39);
  await settled();
  expect(panel.style.marginLeft).toBe('-92px');
  expect(panel.getBoundingClientRect().right).toBe(382);
  spy.mockRestore();
});

it('a trigger slid by a transition is fitted where the motion stops', async () => {
  const user = userEvent.setup();
  const at = { panelLeft: 8, view: 390 };
  const spy = laidOut(at);
  const { container } = render(<Dropdown items={[{ label: 'Settings' }]} triggerContent="Period" />);
  const panel = container.querySelector<HTMLElement>('.ui-dropdown__panel')!;
  const dd = container.querySelector<HTMLElement>('.ui-dropdown')!;
  await user.click(container.querySelector('.ui-dropdown__trigger')!);
  /* The style write that starts the motion is a mutation, measured in the frame it
     lands — when the trigger has not moved yet. That reading is right, and it is
     not the one that goes stale. */
  dd.setAttribute('style', 'transition: transform 200ms linear; transform: translateX(220px)');
  await settled();
  expect(panel.style.marginLeft).toBe('');
  // Where the motion leaves it, reported by the end event and by nothing else.
  at.panelLeft = 228;
  dd.dispatchEvent(new Event('transitionend', { bubbles: true }));
  expect(panel.style.marginLeft).toBe('-86px');
  spy.mockRestore();
});

it('a motion whose end event never comes is answered by a timer', async () => {
  const user = userEvent.setup();
  const at = { panelLeft: 8, view: 390 };
  const spy = laidOut(at);
  const { container } = render(<Dropdown items={[{ label: 'Settings' }]} triggerContent="Period" />);
  const panel = container.querySelector<HTMLElement>('.ui-dropdown__panel')!;
  const dd = container.querySelector<HTMLElement>('.ui-dropdown')!;
  await user.click(container.querySelector('.ui-dropdown__trigger')!);
  // A cancelled transition fires no end event, and a trigger carried by one on a
  // box no listener here hears from fires nothing either.
  dd.dispatchEvent(new Event('transitionstart', { bubbles: true }));
  at.panelLeft = 228;
  // SETTLE_MS is 450: past --dur-slow, the longest motion the kit ships.
  await new Promise((done) => { setTimeout(done, 560); });
  expect(panel.style.marginLeft).toBe('-86px');
  spy.mockRestore();
});

it('a menu unmounted mid-motion leaves no timer to answer with', async () => {
  const at = { panelLeft: 8, view: 390 };
  const spy = laidOut(at);
  const { container, unmount } = render(<Dropdown items={[{ label: 'Settings' }]} triggerContent="Period" />);
  const panel = container.querySelector<HTMLElement>('.ui-dropdown__panel')!;
  const dd = container.querySelector<HTMLElement>('.ui-dropdown')!;
  dd.dispatchEvent(new Event('transitionstart', { bubbles: true }));
  unmount();
  // Where the motion would have left it. Nothing is listening for it any more.
  at.panelLeft = 228;
  await new Promise((done) => { setTimeout(done, 560); });
  expect(panel.style.marginLeft).toBe('');
  spy.mockRestore();
});

it('a move is news to every menu once, and no menu answers another menu', async () => {
  /* Each <Dropdown> installs its own observer, so each sees the other's write. A
     filter that skipped only a panel's OWN writes left two menus answering each
     other, a mutation each way, for ever — a page with two of them spun until the
     browser gate timed out at sixteen minutes. Every panel is skipped now.

     Counted by the one property a fit always writes, rather than by mutation
     records: an identical style write produces no record in JSDOM, so records
     would count nothing here. */
  const at = { panelLeft: 8, view: 390 };
  const spy = laidOut(at);
  const { container } = render(
    <div style={{ display: 'flex' }}>
      <Dropdown items={[{ label: 'Settings' }]} triggerContent="Period" align="end" />
      <Dropdown items={[{ label: 'Settings' }]} triggerContent="Actions" />
    </div>,
  );
  const panels = [...container.querySelectorAll<HTMLElement>('.ui-dropdown__panel')];
  expect(panels).toHaveLength(2);
  const writes = vi.spyOn(CSSStyleDeclaration.prototype, 'setProperty');
  const fits = () => writes.mock.calls.filter((c) => c[0] === '--ui-dropdown-ceiling').length;

  // A move outside the panels: each menu answers it, and each answers it once.
  const before = fits();
  container.firstElementChild!.setAttribute('style', 'display:flex;justify-content:flex-end');
  await settled();
  await settled();
  expect(fits()).toBe(before + panels.length);

  // And a write of the shape a fit's own answer has: news to nobody.
  const settledAt = fits();
  panels[0].style.marginLeft = '5px';
  await settled();
  await settled();
  expect(fits()).toBe(settledAt);

  writes.mockRestore();
  spy.mockRestore();
});

it('the panel is told how wide it may be, in the coordinates its box is in', () => {
  const at = { panelLeft: 8, view: 390 };
  const spy = laidOut(at);
  const { container } = render(<Dropdown items={[{ label: 'Settings' }]} triggerContent="Export" />);
  const panel = container.querySelector<HTMLElement>('.ui-dropdown__panel')!;
  // 390 less the 8px gap at each edge. The number comes off the layout viewport
  // and not from 100vw, which counts a scrollbar the panel's own box does not.
  expect(panel.style.getPropertyValue('--ui-dropdown-ceiling')).toBe('374px');
  spy.mockRestore();
});

it('a row longer than the view is bounded, and the shift measured from the bound', () => {
  /* A long filename asked for a 548px panel on a 390px screen, open and shut. The
     bound is the stylesheet's; what this half owns is writing it before the shift,
     because capping a panel changes the width the shift is measured from. */
  const at = { panelLeft: 8, panelWidth: 548, view: 390 };
  const spy = laidOut(at);
  const { container } = render(<Dropdown items={[{ label: 'Invoice_2026.csv' }]} triggerContent="Export" />);
  const panel = container.querySelector<HTMLElement>('.ui-dropdown__panel')!;
  expect(panel.style.getPropertyValue('--ui-dropdown-ceiling')).toBe('374px');
  // JSDOM applies no stylesheet, so the bound is honoured here by hand, and the
  // second measurement is the one that has to answer for the narrowed panel.
  at.panelWidth = 374;
  window.dispatchEvent(new Event('resize'));
  expect(panel.style.marginLeft).toBe('');
  expect(panel.getBoundingClientRect().right).toBe(382);
  spy.mockRestore();
});

it('a panel in a filter row is left to the row that bounds it', () => {
  // #549's own fit slides a chip's menu along its row, and two fits writing one
  // panel's position would be two answers. The kit's function refuses the subject;
  // this half's job is to hand it the dropdown and write nothing of its own.
  const spy = laidOut({ panelLeft: -136 });
  const { container } = render(
    <div className="ui-filter-bar">
      <div className="ui-filter-bar__chip">
        <Dropdown items={[{ label: 'Paid' }]} triggerContent="Status" align="end" />
      </div>
    </div>,
  );
  const panel = container.querySelector<HTMLElement>('.ui-dropdown__panel')!;
  expect(panel.style.marginLeft).toBe('');
  expect(panel.style.getPropertyValue('--ui-dropdown-ceiling')).toBe('');
  spy.mockRestore();
});

describe('a person mark in the rows and the trigger', () => {
  const people: DropdownEntry[] = [
    { label: 'No one', value: '', avatar: { key: '', empty: true } },
    { label: 'Avery Example', value: 'user_1', avatar: { key: 'user_1', name: 'Avery Example' } },
    { label: 'Jordan Okafor', value: 'user_2', avatar: { key: 'user_2', name: 'Jordan Okafor' } },
  ];

  it('shows the chosen row\'s mark in the trigger', () => {
    const { container } = render(<Dropdown variant="select" items={people} value="Jordan Okafor" />);
    expect(container.querySelector('.ui-dropdown__trigger .ui-avatar')!.getAttribute('data-letters')).toBe('JO');
  });

  it('keeps the controlled row and its mark together until the caller changes them', async () => {
    const user = userEvent.setup();
    const picks: unknown[] = [];
    const { container, rerender } = render(<Dropdown variant="select" items={people}
      selectedValue="user_1" onSelect={(value) => picks.push(value)} />);
    const dd = container.querySelector('.ui-dropdown')!;
    const trigger = within(dd as HTMLElement).getByRole('button');
    expect(trigger.querySelector('.ui-avatar')).toHaveAttribute('data-letters', 'AE');
    expect(dd.querySelector('.ui-dropdown__value')).toHaveTextContent('Avery Example');
    await user.click(trigger);
    await user.click(screen.getByText('Jordan Okafor'));
    expect(picks).toEqual(['user_2']);
    expect(trigger.querySelector('.ui-avatar')).toHaveAttribute('data-letters', 'AE');
    expect(dd.querySelector('.ui-dropdown__value')).toHaveTextContent('Avery Example');
    expect(rowsOf(dd).map((row) => row.getAttribute('aria-selected'))).toEqual(['false', 'true', 'false']);
    rerender(<Dropdown variant="select" items={people} selectedValue="user_2" />);
    expect(trigger.querySelector('.ui-avatar')).toHaveAttribute('data-letters', 'JO');
    expect(dd.querySelector('.ui-dropdown__value')).toHaveTextContent('Jordan Okafor');
    expect(rowsOf(dd).map((row) => row.getAttribute('aria-selected'))).toEqual(['false', 'false', 'true']);
  });

  it('shows the dashed ring and the placeholder ink with no value', () => {
    const { container } = render(<Dropdown variant="select" items={people} placeholder="Choose a person" />);
    expect(container.querySelector('.ui-dropdown__trigger .ui-avatar--empty')).not.toBeNull();
    expect(container.querySelector('.ui-dropdown__value')!.classList.contains('is-placeholder')).toBe(true);
  });

  it('puts the set size in the placeholder and the field\'s name', () => {
    const { container } = render(
      <Dropdown variant="select" items={people} search={{ count: 214 }} />,
    );
    const field = container.querySelector('[data-dd-search]')!;
    expect(field.getAttribute('placeholder')).toBe('Search 214 people');
    expect(field.getAttribute('aria-label')).toBe('Search 214 people');
  });

  it('keeps the mark\'s initials out of the trigger\'s accessible name', () => {
    const { container } = render(<Dropdown ariaLabel="Owner" variant="select" items={people} value="Jordan Okafor" />);
    expect(container.querySelector('.ui-dropdown__trigger')!.getAttribute('aria-label')).toBe('Owner: Jordan Okafor');
  });
});

it('scrolls the cut end of a one-line label and description into view on focus, and rests on blur', () => {
  const { container } = render(<Dropdown variant="menu" defaultOpen items={[{
    label: 'A long label the panel clips to one line', value: 'a',
    description: 'A long description the panel clips to one line',
  }]} />);
  const [row] = rowsOf(container.querySelector('.ui-dropdown')!);
  const label = row.querySelector<HTMLElement>('.ui-dropdown__label')!;
  const desc = row.querySelector<HTMLElement>('.ui-dropdown__desc')!;
  // Why: jsdom lays nothing out, so the cut lengths are written here as the browser would report them.
  Object.defineProperties(label, { scrollWidth: { value: 456 } });
  Object.defineProperties(desc, { scrollWidth: { value: 200 } });
  row.focus();
  expect(label.scrollLeft).toBe(456);
  expect(desc.scrollLeft).toBe(200);
  row.blur();
  expect(label.scrollLeft).toBe(0);
  expect(desc.scrollLeft).toBe(0);
});

it('in a search panel the active row reveals its cut line while the focus stays in the field', async () => {
  // Why: jsdom lays nothing out, so each line's cut length is mocked and the reveal is read off scrollLeft.
  vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockImplementation(function (this: HTMLElement) {
    return this.classList.contains('ui-dropdown__label') ? 456 : this.classList.contains('ui-dropdown__desc') ? 200 : 0;
  });
  const user = userEvent.setup();
  const { container } = render(<Dropdown ariaLabel="Owner" variant="select" search defaultOpen items={[
    { label: 'A long first row the panel cuts', value: 'a' },
    { label: 'A long second row the panel cuts', value: 'b' },
  ]} />);
  const field = container.querySelector<HTMLInputElement>('.ui-dropdown__search-input')!;
  const [first, second] = rowsOf(container.querySelector('.ui-dropdown')!);
  expect(document.activeElement).toBe(field);
  expect(first.querySelector<HTMLElement>('.ui-dropdown__label')!.scrollLeft).toBe(456);
  await user.keyboard('{ArrowDown}');
  expect(document.activeElement).toBe(field);
  expect(first.querySelector<HTMLElement>('.ui-dropdown__label')!.scrollLeft).toBe(0);
  expect(second.querySelector<HTMLElement>('.ui-dropdown__label')!.scrollLeft).toBe(456);
});

it('measures new options while a search is open, rounds their width up and keeps the query', () => {
  const widest = (el: Element) => Math.max(0, ...[...el.querySelectorAll('[data-dd-item]:not([hidden])')]
    .map(row => (row.textContent?.length ?? 0) * 10 + 0.05));
  // Why: jsdom has no layout, so each box gets a browser's rounded offsetWidth and its fractional rect width.
  const size = vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function (this: HTMLElement) {
    return Math.round(widest(this));
  });
  const rect = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
    const width = widest(this);
    return { x: 0, y: 0, top: 0, left: 0, bottom: 0, right: width, width, height: 0, toJSON: () => ({}) };
  });
  const { rerender } = render(<Dropdown ariaLabel="Account" search defaultOpen items={[{ label: 'Main' }]} />);
  const panel = screen.getByRole('dialog');
  const search = screen.getByRole('combobox');
  const width = () => panel.style.getPropertyValue('--ui-dropdown-option-width');
  expect(width()).toBe('41px');
  fireEvent.change(search, { target: { value: 'Main' } });
  rerender(<Dropdown ariaLabel="Account" search defaultOpen items={[{ label: 'Main' }, { label: 'Reserve account' }]} />);
  expect(width()).toBe('151px');
  expect(search).toHaveValue('Main');
  expect(search).toHaveFocus();
  expect(screen.queryByRole('option', { name: 'Reserve account' })).toBeNull();
  rerender(<Dropdown ariaLabel="Account" search defaultOpen items={[{ label: 'Main' }]} />);
  expect(width()).toBe('41px');
  size.mockRestore();
  rect.mockRestore();
});
