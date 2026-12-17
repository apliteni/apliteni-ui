// The Charts guideline page in React: its Chart and Table switch, its repeated
// specimen charts and its readout cards. It shares the page list of guidelines.test.tsx.
//
// Limits: JSDOM lays nothing out and applies no sheet, so how a switch or a card
// looks is the pixel comparison's question, recorded on the pull request.
import { fireEvent } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { mount, pages } from './test/guideline-pages';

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
    const repeats = names.filter(name => /^(Balance(?: against target)?|Savings|Cash collected by month|Net by region, six (?:bars|rows)|Net settled by month, first (?:half of the year|four months of the year)), /.test(name));
    // Why: two Balance cards, one Savings card, the Net settled report and a pair each of Balance against target, Cash collected, Net by region and Net settled.
    expect(repeats.length, 'the repeated charts the page draws').toBe(12);
    expect(new Set(repeats).size, 'no two repeated charts share a name').toBe(12);
  });

  it('the report page Do is a page: its title, its filters and export, then its chart and a table of the same periods', () => {
    const report = mount(page).querySelector('[data-rule="chart-table-switch"] [data-specimen="do"] .gd-report')!;
    const [title, toolbar, chart, table] = [...report.children];
    expect([title.tagName.toLowerCase(), title.className, title.textContent, report.getAttribute('aria-labelledby') === title.id])
      .toEqual(['h3', 'ui-page-title', 'Net settled', true]);
    expect([toolbar.querySelector('.ui-filter-bar__legend')?.textContent, toolbar.lastElementChild?.getAttribute('aria-label') ?? toolbar.lastElementChild?.textContent])
      .toEqual(['Net settled filters', 'Export rows']);
    expect([chart, table].map(card => [card.classList.contains('ui-card'), !!card.querySelector('[role="tablist"]'), !!card.querySelector('svg'), !!card.querySelector('table')]))
      .toEqual([[true, false, true, false], [true, false, false, true]]);
    const periods = [...chart.querySelectorAll('.ui-chart__period')].map(period => period.textContent);
    expect(periods).toEqual(['Jan', 'Feb', 'Mar', 'Apr']);
    expect([...table.querySelectorAll('tbody tr td:first-child')].map(cell => cell.textContent)).toEqual(periods);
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
