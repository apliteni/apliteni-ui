/* Rule: the dashboard's spend-by-category block is the kit Chart, drawn after the
 * figures and beside the exceptions table, with its legend on so the four
 * fabricated categories are named, and its chart-and-table switch present. The
 * page fits one desktop screen: the period stands in the title row, and the chart
 * keeps the six recent months.
 * why: #850 round 42, #870 option A — the owner approved both as rendered
 * Limit: JSDOM lays out no grid, so "beside" is read from the order of the blocks;
 * the captures on #870 hold the position and the 800px height. */
import type { ReactElement } from 'react';
import { createRoot } from 'react-dom/client';
import { act } from 'react';
import { test } from 'vitest';
import assert from 'node:assert/strict';
import * as Dashboard from '../../stories/apps/FinanceDashboard.stories.tsx';

const mount = (story: unknown) => {
  const Story = () => (story as { render: () => ReactElement }).render();
  const box = document.body.appendChild(document.createElement('div'));
  act(() => createRoot(box).render(<Story />));
  return box;
};

test('the dashboard draws its figures, then the spend chart and the exceptions table in one row', () => {
  const doc = mount(Dashboard.Default);
  const body = doc.querySelector('.ui-app__body');
  assert.ok(body, 'the dashboard has no app body');

  const kids = [...body!.children];
  assert.equal(kids.length, 2, 'the body holds more than the figures and the row of two blocks');
  assert.ok(kids[0].classList.contains('ui-stats'), 'the figures do not open the body');
  // Each block is a card in a flex item that sets its share of the row.
  const pair = [...kids[1].children].map((item) => item.querySelector(':scope > .ui-card'));
  assert.equal(pair.length, 2, 'the row under the figures does not hold exactly two blocks');
  assert.ok(pair[0]?.querySelector('.ui-chart--stacked-columns'),
    'the spend-by-category card does not start the row');
  assert.ok(pair[1]?.querySelector('.ui-table'),
    'the exceptions table does not follow the spend-by-category card');
});

test('the period stands in the title row, and the chart keeps the six recent months', () => {
  const doc = mount(Dashboard.Default);
  assert.ok(doc.querySelector('.ui-app__title-row .ui-app__tools .ui-dropdown__trigger[aria-label^="Period: "]'),
    'the period control is not in the title row');
  assert.equal(doc.querySelectorAll('.ui-app__body .ui-toolbar').length, 0, 'the body still draws a control row');
  const spend = [...doc.querySelectorAll('.ui-card')].find((card) => card.querySelector('.ui-chart--stacked-columns'))!;
  const months = [...spend.querySelectorAll('.ui-chart__period')].map((span) => span.textContent!.trim());
  assert.deepEqual(months, ['Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov'], 'the chart does not keep the six recent months');
});

test('the spend chart names its four categories in the legend and offers the chart-and-table switch', () => {
  const doc = mount(Dashboard.Default);
  const spend = [...doc.querySelectorAll('.ui-card')].find((card) => card.querySelector('.ui-chart--stacked-columns'));
  assert.ok(spend, 'the dashboard has no spend-by-category chart card');

  const names = [...spend!.querySelectorAll('.ui-chart__legend .ui-chart__key')].map((key) => key.textContent!.trim());
  assert.deepEqual(names, ['Payroll', 'Hosting', 'Marketing', 'Office'],
    'the legend does not name the four fabricated categories');
  assert.ok(spend!.querySelector('.ui-seg'), 'the spend chart offers no chart-and-table switch');
});
