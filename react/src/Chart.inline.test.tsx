// Why: JSDOM lays out nothing, so these tests read the drawn geometry and the CSS rules, not the painted pixels.
import { afterEach, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Chart, type ChartProps } from './Chart';
import { eur, hover, markEl, periods, plot, series } from './test/chart-fixtures';

const read = (rel: string) => readFileSync(fileURLToPath(new URL(rel, import.meta.url)), 'utf8');
const css = read('../../src/styles/chart.css');

afterEach(() => { cleanup(); document.head.replaceChildren(); });

it('an inline line draws its line and fill at text size, edge to edge, with no axis, labels, table, casing, cross or scroll stop', () => {
  document.head.append(Object.assign(document.createElement('style'), { textContent: css }));
  const { container } = render(
    <Chart variant="line" look="inline" title="Income" periods={periods} format={eur}
      series={[{ id: 'income', name: 'Income', values: [1200, Number.NaN, 1400, 900] }]} />,
  );
  expect(container.querySelector('.ui-chart')).toHaveClass('ui-chart--line-inline');
  expect(container.querySelector('.ui-chart__axis, .ui-chart__periods, .ui-chart__grid, .ui-chart__zero')).toBeNull();
  expect(screen.queryByRole('radiogroup'), 'no table switch').toBeNull();
  expect(plot()).toHaveAttribute('height', '24');
  expect(container.querySelector('.ui-chart__scroll')).toHaveAttribute('tabindex', '-1');
  expect(container.querySelector('.ui-chart__line-fill')?.getAttribute('d'), 'the fill reaches the plot floor').toMatch(/ 24Z$/);
  expect(container.querySelector('line.ui-chart__line'), 'the last value stands 5px from the edge')
    .toHaveAttribute('x2', String(4 * 48 - 5));
  expect(markEl('column-1'), 'a missing value has no mark').toBeNull();

  hover('column-2');
  const tip = screen.getByRole('tooltip');
  expect(tip.querySelector('.ui-tip__label')).toHaveTextContent('Mar 2026');
  expect(tip.querySelector('.ui-tip__value')).toHaveTextContent(/^€1,400$/);
  for (const part of ['.ui-chart__line-casing', '.ui-chart__cross']) {
    expect(getComputedStyle(container.querySelector(part)!).display, part).toBe('none');
  }
});

it.each([
  ['an inline line', { variant: 'line', look: 'inline', series: [{ id: 'income', name: 'Income', values: [1200, Number.NaN] }] },
    'Income. Jan 2026: €1,200. Feb 2026: No value.'],
  ['a bars chart', { series: series.map((s) => ({ ...s, values: s.values.slice(0, 2) })) },
    'Income. Jan 2026: Income €1,200. Spend €800. Net €400. Feb 2026: Income €1,500. Spend €900. Net €600.'],
])('focusable={false} keeps %s out of the Tab order, with no ring, and names it once with every value', async (_, extra, name) => {
  const user = userEvent.setup();
  const { container } = render(<>
    <button type="button">Before</button>
    <Chart {...{ title: 'Income', periods: periods.slice(0, 2), format: eur, table: false, focusable: false, ...extra } as ChartProps} />
    <button type="button">After</button>
  </>);
  const chartFrame = container.querySelector('.ui-chart__frame')!;
  expect(chartFrame).not.toHaveAttribute('tabindex');
  expect(chartFrame).not.toHaveClass('ui-focusable');
  expect(screen.queryByRole('group')).toBeNull();
  expect(plot()).toHaveAccessibleName(name);
  expect(container.querySelectorAll('[aria-label]'), 'one accessible name').toHaveLength(1);

  await user.tab();
  expect(screen.getByRole('button', { name: 'Before' })).toHaveFocus();
  await user.tab();
  expect(screen.getByRole('button', { name: 'After' }), 'the chart is no Tab stop').toHaveFocus();
  expect(screen.queryByRole('tooltip'), 'no keyboard readout').toBeNull();

  hover(container.querySelector('[data-mark]')!.getAttribute('data-mark')!);
  expect(screen.getByRole('tooltip'), 'a pointer still opens the readout').toBeVisible();
});
