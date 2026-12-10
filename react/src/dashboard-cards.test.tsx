// The Balance cards on the Charts guideline (#870, moved there by #877), and the same
// cards with a card for each chart kind on Dashboards and reports (#870). The period
// menu, the switch and the chart are optional parts of a chart card, and a card owns
// its range only when the page has no period control for the same data.
//
// Limits: JSDOM lays nothing out, so the card's keys, clicks and taps at each size are
// the browser half's question, in stories/dashboard-card.test.js.
import { fireEvent, render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import * as stories from '../../stories/guidelines/Charts.stories';
import * as dashboards from '../../stories/guidelines/DashboardsAndReports.stories';
import { CARD_CSS } from '../../stories/guidelines/_chart-cards';

const half = (rule: string, side: 'do' | 'dont', story = stories.Charts) => {
  const section = render(story.render!({}, {} as never)).container.querySelector(`[data-rule="${rule}"]`);
  expect(section, `no rule "${rule}" on the page: the gate is checking nothing`).toBeTruthy();
  return section!.querySelector(`[data-specimen="${side}"]`)!;
};
const switchOf = (card: Element) => card.querySelector('[role="tablist"], [role="radiogroup"][aria-label$=", view"]');
const MENU = '[aria-haspopup="listbox"][aria-label*=", range"]';
const rangeOf = (card: Element) => card.querySelector<HTMLElement>('[aria-haspopup="listbox"][aria-label*=", range"]');

describe('the Balance cards on Charts', () => {
  // The owner asked for no duplicates (#877, owner round r12 d2). A chart is its card
  // title with its figure. A Do and its Don't may share one, so only another rule counts.
  it('no two rules show the same chart', () => {
    const page = render(stories.Charts.render!({}, {} as never)).container;
    const seen = new Map<string, string>();
    const clashes: string[] = [];
    const cards = [...page.querySelectorAll('[data-rule] .ui-card')];
    expect(cards.length, 'no chart card on the page: the gate is checking nothing').toBeGreaterThan(10);
    for (const card of cards) {
      const rule = card.closest('[data-rule]')!.getAttribute('data-rule')!;
      const figure = card.querySelector('.ui-stat__value')?.textContent;
      if (!figure) continue;
      const key = `${card.querySelector('.ui-card__title, .ui-stat__label')?.textContent} ${figure}`;
      if (seen.has(key) && seen.get(key) !== rule) clashes.push(`${key} in ${seen.get(key)} and ${rule}`);
      if (!seen.has(key)) seen.set(key, rule);
    }
    expect(seen.size, 'no card with a figure: the gate is checking nothing').toBeGreaterThan(2);
    expect(clashes).toEqual([]);
  });


  it('the switch Do shows a card with the chart alone and a card with the table alone', () => {
    const cards = [...half('chart-table-switch', 'do').querySelectorAll('.ui-card')];
    expect(cards.map(card => [!!switchOf(card), !!card.querySelector('.ui-chart svg'), !!card.querySelector('table')]),
      'switch, chart and table of each card').toEqual([[true, true, false], [false, true, false], [false, false, true]]);
    // A chart with no switch keeps each value in its keyboard readout (docs/components.md, Chart).
    const alone = cards[1].querySelector('[role="group"][aria-label^="Savings, chart alone"]');
    expect(alone?.getAttribute('tabindex'), 'the chart alone is a Tab stop').toBe('0');
    expect([!!rangeOf(cards[1]), !!rangeOf(cards[2])], 'each one-view card keeps its period menu').toEqual([true, true]);
    // The table alone takes the width of its content (Dense tables, "Size the table to its content").
    expect(cards[2].querySelector('.ui-table-scroll')).toHaveClass('gd-fit');
    expect(CARD_CSS).toMatch(/\.gd-fit \{ width: fit-content; max-width: 100%; \}/);
  });

  it('the range Do gives the card one period control, and the Dont adds the page period', () => {
    const controls = (side: Element) => [...side.querySelectorAll('[aria-haspopup="listbox"][aria-label*=", range"], [aria-label="Period"]')];
    const doSide = half('no-range-on-chart', 'do');
    expect(controls(doSide), 'one period control in the Do').toHaveLength(1);
    expect(switchOf(doSide), 'the Do card keeps its Chart and Table switch').toBeTruthy();
    expect(controls(half('no-range-on-chart', 'dont')), 'two period controls in the Dont').toHaveLength(2);
  });

  it('a picked range gives the Balance card its own figure and change', () => {
    const doSide = half('no-range-on-chart', 'do');
    const head = () => [doSide.querySelector('.ui-chart__summary .ui-stat__value')?.textContent, doSide.querySelector('.ui-chart__trend')?.textContent];
    expect(head()).toEqual(['25,000 €', '+38.9%']);
    fireEvent.click(rangeOf(doSide)!);
    fireEvent.click([...doSide.querySelectorAll('[role="option"]')].find(option => option.textContent === 'This year')!);
    expect(head(), 'the figure and the change follow the range').toEqual(['25,000 €', '+155.1%']);
    expect(rangeOf(doSide)!.textContent).toBe('This year');
  });
});

describe('the chart cards on Dashboards and reports', () => {
  const side = (rule: string, which: 'do' | 'dont') => half(rule, which, dashboards.DashboardsAndReports);
  const parts = (card: Element) => [!!rangeOf(card), !!switchOf(card), !!card.querySelector('.ui-chart svg'), !!card.querySelector('table')];
  const pagePeriods = (el: Element) => el.querySelectorAll('[aria-label="Period"]').length;

  it('the card-parts Do shows each optional part present and absent', () => {
    const doSide = side('card-parts', 'do');
    const cards = [...doSide.querySelectorAll('.ui-card')];
    expect(cards.map(parts), 'period menu, switch, chart and table of each card').toEqual([
      [true, true, true, false], [false, true, true, false], [true, false, true, false], [true, false, false, true]]);
    // The card with no menu of its own stands under the page period, which sets its range.
    expect(pagePeriods(doSide), 'one page period, for the card with no menu').toBe(1);
    expect(cards[1].querySelector('.ui-chart__summary .ui-stat__value')?.textContent, 'the page period sets the year').toBe('25,000 €');
    expect(cards[1].querySelector('.ui-chart__trend')?.textContent).toBe('+155.1%');
  });

  it('the card-parts Dont puts a card menu under a page period for the same range', () => {
    const dont = side('card-parts', 'dont');
    expect([pagePeriods(dont), dont.querySelectorAll(MENU).length]).toEqual([1, 1]);
  });

  // The kinds are the variants of docs/components/tables-and-figures.md#chart, with the bars chart in both looks.
  const KINDS = ['bars', 'bars rows', 'line', 'area', 'stacked', 'donut', 'bridge', 'spark'];
  const kindOf = (chart: Element) => {
    const variant = [...chart.classList].find(c => /^ui-chart--[a-z]+$/.test(c))!.slice('ui-chart--'.length);
    return chart.querySelector('[aria-label*=" rows."]') ? `${variant} rows` : variant;
  };

  it('the chart-kind Do draws one card for each chart kind of the kit', () => {
    const charts = [...side('chart-kind', 'do').querySelectorAll('.ui-chart')];
    expect(charts.map(kindOf)).toEqual(KINDS);
  });

  it('each kind takes the period menu and the switch, and the spark takes neither', () => {
    const doSide = side('chart-kind', 'do');
    const cards = [...doSide.querySelectorAll('.ui-chart')].map(chart => chart.closest('.ui-card, .ui-stat')!);
    expect(cards.map(card => [!!rangeOf(card), !!switchOf(card)])).toEqual(KINDS.map(kind => kind === 'spark' ? [false, false] : [true, true]));
  });

  it('a picked half gives each kind card its own figure and change', () => {
    const doSide = side('chart-kind', 'do');
    const cards = [...doSide.querySelectorAll('.ui-card')].filter(card => rangeOf(card));
    expect(cards.length, 'no kind card with a period menu: the gate is checking nothing').toBe(KINDS.length - 1);
    const head = (card: Element) => [card.querySelector('.ui-chart__summary .ui-stat__value')?.textContent, card.querySelector('.ui-chart__trend')?.textContent];
    for (const card of cards) {
      const first = head(card);
      fireEvent.click(rangeOf(card)!);
      fireEvent.click([...card.querySelectorAll('[role="option"]')].find(option => option.textContent === 'Second half of 2025')!);
      expect(head(card), `${card.querySelector('.ui-card__title')?.textContent}: the figure follows the half`).not.toEqual(first);
      expect(rangeOf(card)!.textContent).toBe('Second half of 2025');
    }
  });

  it('the chart-kind Dont draws the months of net settled as a donut', () => {
    expect([...side('chart-kind', 'dont').querySelectorAll('.ui-chart')].map(kindOf)).toEqual(['donut']);
  });
});
