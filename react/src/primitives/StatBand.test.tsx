// Shape gate for <StatBand>. Every case below was compared with the vanilla statBand()
// until #429 removed it. The shape both agreed on is stored as a snapshot, written in the
// commit where the comparison last passed, so a change to any of it fails here.
import { act, render, cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';
import { StatBand, type StatBandProps } from './StatBand';
import { classesOfEl } from '../test/classlist';

afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

/** The shape the band is held to, read off a rendered band. */
function shape(root: Element) {
  const doc = root.ownerDocument;
  return {
    classes: classesOfEl(root),
    role: root.getAttribute('role'),
    label: root.getAttribute('aria-label'),
    list: root.querySelector(':scope > dl')?.className,
    basis: root.querySelector('.ui-stats__basis')?.textContent ?? null,
    // Whether the caption leads the band.
    captionLeads: root.firstElementChild?.className === 'ui-stats__basis',
    figures: [...root.querySelectorAll('.ui-stat')].map((f) => {
      const d = f.querySelector('.ui-stat__delta');
      const ref = d?.getAttribute('aria-describedby');
      return {
        classes: classesOfEl(f).join(' '),
        tags: [...f.children].map((c) => `${c.tagName}.${c.className}`),
        label: f.querySelector('dt')?.textContent,
        value: f.querySelector('.ui-stat__value')?.textContent,
        caption: f.querySelector('.ui-stat__caption')?.textContent ?? null,
        delta: d && d.textContent?.replace(/\s+/g, ' ').trim(),
        // The order of the words inside the row, so a caption that moved past the
        // change, or a basis drawn beside one, is a change to the shape.
        rowParts: [...(d?.querySelectorAll('.ui-stat__caption, .ui-stat__change, .ui-stat__basis') ?? [])]
          .map((c) => c.className),
        glyph: d?.querySelector('svg')?.innerHTML ?? null,
        describedBy: ref ? doc.getElementById(ref)?.textContent ?? `missing #${ref}` : null,
        trend: !!f.querySelector('.ui-stat__trend svg'),
      };
    }),
  };
}

const TREND = <svg width="200" height="32" aria-hidden="true" />;
// The four verdicts a caller can give — good, bad, undeclared, good on a fall —
// so the cases cover each of them rather than only the ones that paint green.
const FOUR: StatBandProps['stats'] = [
  { label: 'Income', value: '€ 6,459,401', delta: { value: '+47.1%', tone: 'good' }, trend: TREND },
  { label: 'Cost', value: '€ 4,127,880', delta: { value: '+12.4%', tone: 'bad' } },
  { label: 'Net cashflow', value: '+€ 2,331,521', delta: { value: '+168.0%' }, trend: TREND },
  { label: 'Unclassified', value: '€ 84,210', delta: { value: '−61.8%', tone: 'good' } },
];

const CASES: [string, StatBandProps][] = [
  ['the default layout, with a shared basis', { stats: FOUR, basis: 'Change against the previous 12 months', id: 'kpi' }],
  ['band', { stats: FOUR, variant: 'band', basis: 'x', id: 'b' }],
  ['tiles', { stats: FOUR, variant: 'tiles', basis: 'x', id: 't' }],
  ['open, named', { stats: FOUR, variant: 'open', label: 'Cashflow', id: 'o' }],
  // Context that is not a change. The band is mixed on purpose: `tags` carries
  // each figure's rows and `rowParts` the order inside one, so a caption that
  // opened a second row — the defect #512's review measured — fails here.
  ['a mixed band: captions, changes, and both at once', {
    id: 'c',
    basis: 'Against last year',
    stats: [
      { label: 'Gross margin', value: '36.1%', caption: 'of revenue' },
      { label: 'Income', value: '€ 6,459,401', delta: { value: '+47.1%', tone: 'good' }, trend: TREND },
      { label: 'Operating margin', value: '12.4%', caption: 'of revenue', delta: { value: '+1.2 pts', tone: 'good' } },
      // The caption takes the basis's place, and the change points at the band.
      { label: 'Net margin', value: '8.0%', caption: 'of revenue', delta: { value: '−3.9 pts', tone: 'bad', basis: 'against the 40% target' } },
      // Nothing to compare: the caption stays, and nothing is added after it.
      { label: 'Refunds', value: '€ 0', caption: 'of revenue', delta: { value: null } },
      { label: 'Fees', value: '€ 0', delta: { value: null } },
    ],
  }],
  // A band with no caption of its own: the branch where the kit has nothing to
  // point a change at, which is where a caption used to cost the caller their
  // basis. The band must print it.
  ['a captioned figure in a band with no caption of its own', {
    id: 'n',
    stats: [
      { label: 'Operating margin', value: '12.4%', caption: 'of revenue', delta: { value: '+1.2 pts', tone: 'good', basis: 'against the 40% target' } },
      { label: 'Net margin', value: '8.0%', delta: { value: '−3.9 pts', tone: 'bad', basis: 'against the 40% target' } },
    ],
  }],
  ['every kind of change', {
    id: 'k',
    basis: 'Against last year',
    stats: [
      { label: 'Margin', value: '36%', delta: { value: '−3.9 pts', tone: 'bad', basis: 'against the 40% target' } },
      { label: 'New', value: '€ 1', delta: { value: null } },
      { label: 'Toned, but nothing to compare', value: '€ 1', delta: { value: null, tone: 'bad' } },
      { label: 'Empty', value: '€ 1', delta: { value: '' } },
      { label: 'Flat', value: '€ 1', delta: { value: '0.0%' } },
      { label: 'Forced', value: '€ 1', delta: { value: '4%', direction: 'down' } },
      { label: 'Hyphen', value: '€ 1', delta: { value: '-4%', tone: 'neutral' } },
      { label: 'Bare', value: '€ 1' },
    ],
  }],
];

describe('StatBand keeps the shape the vanilla statBand() agreed on', () => {
  for (const [name, props] of CASES) {
    it(name, () => {
      const { container } = render(<StatBand {...props} />);
      expect(shape(container.firstElementChild as Element)).toMatchSnapshot();
    });
  }
});

it('a figure can be a link, and two unnamed bands never share a caption id', () => {
  const { container } = render(<>
    <StatBand basis="a" stats={[{ label: 'Income', value: <a href="/income">€ 1</a>, delta: { value: '+1%' } }]} />
    <StatBand basis="b" stats={[{ label: 'Cost', value: '€ 2', delta: { value: '+2%' } }]} />
  </>);
  expect(container.querySelector('.ui-stat__value a')?.getAttribute('href')).toBe('/income');
  const ids = [...container.querySelectorAll('.ui-stats__basis')].map((p) => p.id);
  expect(new Set(ids).size).toBe(2);
});

// React-only composition: several views can share one caption without duplicating it.
it('references a shared caption, with a local basis taking precedence', () => {
  const { container } = render(<>
    <p id="shared-basis">Compared with August 2026</p>
    <StatBand stats={FOUR} basisId="shared-basis" />
    <StatBand stats={FOUR} basisId="shared-basis" basis="Compared with last year" id="local-band" />
  </>);
  const bands = container.querySelectorAll('.ui-stats');
  expect(bands[0].querySelector('.ui-stats__basis')).toBeNull();
  expect([...bands[0].querySelectorAll('.ui-stat__delta')].every(delta => delta.getAttribute('aria-describedby') === 'shared-basis')).toBe(true);
  expect([...bands[1].querySelectorAll('.ui-stat__delta')].every(delta => delta.getAttribute('aria-describedby') === 'local-band-basis')).toBe(true);
});

it('a meter reads its value, its limit and its text, and stops full over the limit', () => {
  const { getAllByRole } = render(<StatBand stats={[
    { label: 'Spend', value: '€3,120', caption: '62% of €5,000', meter: { value: 3120, limit: 5000 } },
    { label: 'Storage', value: '47.5 GB', meter: { value: 47.5, limit: 50, tone: 'warn' } },
    { label: 'Seats', value: '27', caption: '2 over 25', meter: { value: 27, limit: 25, tone: 'bad' } },
    { label: 'Calls', value: <a href="/calls">0</a>, meter: { value: -4, limit: 100 } },
    { label: 'Trial', value: '3', caption: '3 over none', meter: { value: 3, limit: 0 } },
  ]} />);
  const read = (m: HTMLElement) => ({
    name: m.getAttribute('aria-label'),
    range: [m.getAttribute('aria-valuemin'), m.getAttribute('aria-valuenow'), m.getAttribute('aria-valuemax')].join(' '),
    text: m.getAttribute('aria-valuetext'),
    classes: m.className,
    fill: (m.querySelector('.ui-meter__fill') as HTMLElement).style.inlineSize,
    row: m.parentElement?.className,
  });
  expect(getAllByRole('meter').map(read)).toEqual([
    { name: 'Spend', range: '0 3120 5000', text: '€3,120, 62% of €5,000', classes: 'ui-meter', fill: '62%', row: 'ui-stat__trend' },
    { name: 'Storage', range: '0 47.5 50', text: '47.5 GB', classes: 'ui-meter ui-meter--warn', fill: '95%', row: 'ui-stat__trend' },
    { name: 'Seats', range: '0 25 25', text: '27, 2 over 25', classes: 'ui-meter ui-meter--bad', fill: '100%', row: 'ui-stat__trend' },
    { name: 'Calls', range: '0 0 100', text: null, classes: 'ui-meter', fill: '0%', row: 'ui-stat__trend' },
    { name: 'Trial', range: '0 0 0', text: '3, 3 over none', classes: 'ui-meter', fill: '100%', row: 'ui-stat__trend' },
  ]);
});

// jsdom lays nothing out, so each figure's top comes from `layout`, by its place in the list,
// and `share` is the flex-basis a fold would give it. A stacked list gives each figure its own
// row. A stand-in ResizeObserver lets a test give the band a new width. #944
function laidOut(layout: { tops: number[]; share: string; width: number }) {
  const notify = new Set<() => void>();
  vi.stubGlobal('ResizeObserver', class {
    constructor(callback: () => void) { notify.add(callback); }
    observe() {}
    disconnect() {}
  });
  const place = (el: Element) => [...(el.parentElement?.children ?? [])].indexOf(el);
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
    const top = !this.classList.contains('ui-stat') ? 0
      : this.parentElement?.hasAttribute('data-stack') ? place(this) * 100 : layout.tops[place(this)] ?? 0;
    return { width: 0, height: 0, top, left: 0, right: 0, bottom: top, x: 0, y: top, toJSON: () => ({}) } as DOMRect;
  });
  const style = window.getComputedStyle;
  vi.spyOn(window, 'getComputedStyle').mockImplementation((el, pseudo) => (
    (el as Element).classList.contains('ui-stat') ? { flexBasis: layout.share } as CSSStyleDeclaration : style(el, pseudo)));
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(function (this: HTMLElement) {
    return this.classList.contains('ui-stats') ? layout.width : 0;
  });
  return () => act(() => notify.forEach((callback) => callback()));
}

const LONG: StatBandProps['stats'] = [
  { label: 'Revenue', value: '€25,088,516' },
  { label: 'Expenses', value: '€62,059,681' },
  { label: 'Net', value: '−€36,971,165' },
];

describe('a band whose figures do not fit on one row stacks them all', () => {
  const cases: [string, StatBandProps['stats'], number[], string, boolean][] = [
    ['three on one row stay in the row', LONG, [0, 0, 0], '0px', false],
    ['the third wraps alone, so all three stack', LONG, [0, 0, 120], '0px', true],
    ['two by two is the fold, so it stays', FOUR, [0, 0, 120, 120], '34%', false],
    ['the fourth wraps out of its pair, so all four stack', FOUR, [0, 0, 120, 240], '34%', true],
    ['a stacked fold stays as it is', LONG, [0, 120, 240], '100%', false],
    ['one figure has no row to share', LONG.slice(0, 1), [0], '0px', false],
  ];
  for (const [name, stats, tops, share, stacked] of cases) {
    it(name, () => {
      laidOut({ tops, share, width: 1000 });
      const { container } = render(<StatBand variant="open" stats={stats} />);
      expect(container.querySelector('.ui-stats__list')!.hasAttribute('data-stack')).toBe(stacked);
    });
  }

  it('reads the rows again when the band changes width, and not when only its height changes', () => {
    const layout = { tops: [0, 0, 0], share: '0px', width: 1000 };
    const resize = laidOut(layout);
    const { container } = render(<StatBand variant="open" stats={LONG} />);
    const list = container.querySelector('.ui-stats__list')!;
    expect(list.hasAttribute('data-stack')).toBe(false);
    layout.tops = [0, 0, 120];
    resize();
    expect(list.hasAttribute('data-stack'), 'the same width started a new read').toBe(false);
    layout.width = 830;
    resize();
    expect(list.hasAttribute('data-stack')).toBe(true);
    layout.tops = [0, 0, 0];
    layout.width = 1200;
    resize();
    expect(list.hasAttribute('data-stack')).toBe(false);
  });

  // jsdom runs no transitions, so a stand-in list of them says when the size is still moving.
  it('waits for a move of the value size to end before it reads the rows', () => {
    const layout = { tops: [0, 0, 0], share: '0px', width: 1000 };
    const resize = laidOut(layout);
    let moves: object[] = [];
    Object.defineProperty(HTMLElement.prototype, 'getAnimations', { configurable: true, value: () => moves });
    try {
      const { container } = render(<StatBand variant="open" stats={LONG} />);
      const list = container.querySelector('.ui-stats__list')!;
      expect(list.hasAttribute('data-stack')).toBe(false);
      // The band changes width while the sizes move, so the rows of that moment say nothing.
      moves = [{ transitionProperty: 'font-size' }];
      layout.tops = [0, 0, 120];
      layout.width = 900;
      resize();
      expect(list.hasAttribute('data-stack'), 'it read the rows during the move').toBe(false);
      // The move ends, and the third figure still wraps: now the band stacks.
      moves = [];
      act(() => { list.firstElementChild!.dispatchEvent(new Event('transitionend', { bubbles: true })); });
      expect(list.hasAttribute('data-stack')).toBe(true);
    } finally {
      delete (HTMLElement.prototype as { getAnimations?: unknown }).getAnimations;
    }
  });

  it('reads the rows after the longest move when the move sends no end event', () => {
    vi.useFakeTimers();
    const layout = { tops: [0, 0, 0], share: '0px', width: 1000 };
    const resize = laidOut(layout);
    let moves: object[] = [];
    Object.defineProperty(HTMLElement.prototype, 'getAnimations', { configurable: true, value: () => moves });
    try {
      const { container } = render(<StatBand variant="open" stats={LONG} />);
      const list = container.querySelector('.ui-stats__list')!;
      moves = [{ transitionProperty: 'font-size' }];
      layout.tops = [0, 0, 120];
      layout.width = 900;
      resize();
      // The move is cut short, as when the band is hidden, so no transitionend comes.
      moves = [];
      act(() => { vi.advanceTimersByTime(399); });
      expect(list.hasAttribute('data-stack')).toBe(false);
      act(() => { vi.advanceTimersByTime(1); });
      expect(list.hasAttribute('data-stack')).toBe(true);
    } finally {
      vi.useRealTimers();
      delete (HTMLElement.prototype as { getAnimations?: unknown }).getAnimations;
    }
  });

  it('reads the rows at once under reduced motion, with no move to wait on', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    try {
      const layout = { tops: [0, 0, 0], share: '0px', width: 1000 };
      const resize = laidOut(layout);
      const { container } = render(<StatBand variant="open" stats={LONG} />);
      const list = container.querySelector('.ui-stats__list')!;
      expect(list.hasAttribute('data-stack')).toBe(false);
      layout.tops = [0, 0, 120];
      layout.width = 900;
      resize();
      expect(list.hasAttribute('data-stack')).toBe(true);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
