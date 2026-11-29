// The Balance cards on the Dashboards and reports guideline (#870). The switch and the
// chart are optional parts of a chart card, and a card owns its range only when the
// page has no period control for the same data.
//
// Limits: JSDOM lays nothing out, so the card's keys, clicks and taps at each size are
// the browser half's question, in stories/dashboard-card.test.js.
import { fireEvent, render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import * as stories from '../../stories/guidelines/DashboardsAndReports.stories';
// @ts-expect-error -- plain JS story module
import { SPEC_CSS } from '../../stories/guidelines/_dashboards-and-reports.js';

const half = (rule: string, side: 'do' | 'dont') => {
  const section = render(stories.DashboardsAndReports.render!({}, {} as never)).container.querySelector(`[data-rule="${rule}"]`);
  expect(section, `no rule "${rule}" on the page: the gate is checking nothing`).toBeTruthy();
  return section!.querySelector(`[data-specimen="${side}"]`)!;
};
const switchOf = (card: Element) => card.querySelector('[role="tablist"], [role="toolbar"][aria-label$=", view"]');
const rangeOf = (card: Element) => card.querySelector<HTMLElement>('[aria-haspopup="listbox"][aria-label*=", range"]');

describe('the Balance cards on Dashboards and reports', () => {
  it('the switch Do shows a card with the chart alone and a card with the table alone', () => {
    const cards = [...half('chart-table-switch', 'do').querySelectorAll('.ui-card')];
    expect(cards.map(card => [!!switchOf(card), !!card.querySelector('.ui-chart svg'), !!card.querySelector('table')]),
      'switch, chart and table of each card').toEqual([[true, true, false], [false, true, false], [false, false, true]]);
    // A chart with no switch keeps each value in its keyboard readout (docs/components.md, Chart).
    const alone = cards[1].querySelector('[role="group"][aria-label^="Balance, chart alone"]');
    expect(alone?.getAttribute('tabindex'), 'the chart alone is a Tab stop').toBe('0');
    expect([!!rangeOf(cards[1]), !!rangeOf(cards[2])], 'each Balance card keeps its period menu').toEqual([true, true]);
    // The table alone takes the width of its content (Dense tables, "Size the table to its content").
    expect(cards[2].querySelector('.ui-table-scroll')).toHaveClass('gd-fit');
    expect(SPEC_CSS).toMatch(/\.gd-fit \{ width: fit-content; max-width: 100%; \}/);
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
