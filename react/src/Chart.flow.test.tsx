// What the flow chart owes a reader: no label overlaps another or a band, a
// named text alternative for every flow, a node pick, and a table that keeps
// the chart's height. JSDOM has no layout, so the geometry is read off the pure
// layout function and the table's overflow is mocked, the way Chart.test.tsx
// mocks the scroller's.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useState } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Chart } from './Chart';
import { buildFlowModel, flowLayout } from './chart-flow';
import { FLOWS } from './Chart.flow.stories';
import { eur, frame, plot } from './test/chart-fixtures';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const read = (rel: string) => readFileSync(fileURLToPath(new URL(rel, import.meta.url)), 'utf8');
const CHART_CSS = read('../../src/styles/chart.css');

afterEach(cleanup);
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

/** The width a browser would not measure here: the kit's own fallback, 0.62 of the 12px size. */
const measure = (text: string) => text.length * 12 * 0.62;
const model = () => buildFlowModel(FLOWS, 'value', 7, 'Other');
const flowChart = (extra: Partial<React.ComponentProps<typeof Chart>> = {}) => render(
  <Chart variant="flow" title="Money flow, November 2026" flows={FLOWS} format={eur} {...extra as object} />,
);
/** The usage the approved prototype prints: the caller keeps the pick. */
const ControlledFlow = () => {
  const [node, setNode] = useState<string | null>(null);
  return <Chart variant="flow" title="Money flow, November 2026" flows={FLOWS} format={eur}
    selectable selected={node} onSelect={setNode} />;
};
/** A mark's hit area: a node's rect is the mark itself, a band's is its first path. */
const hitOf = (id: string) => {
  const mark = plot().querySelector(`[data-mark="${id}"]`) as Element;
  return mark.classList.contains('ui-chart__hit') ? mark : mark.querySelector('.ui-chart__hit')!;
};
const hoverFlow = (id: string) => fireEvent.mouseMove(hitOf(id));
const tabToFrame = async (user: ReturnType<typeof userEvent.setup>) => { await user.tab(); await user.tab(); };

/* -- the geometry, without a browser --------------------------------------- */

it('lays no label over another or over a band at 390 and 1280', () => {
  for (const width of [390, 1280]) {
    const m = model();
    const layout = flowLayout(m, width, 400, 8, 8, measure, eur);
    for (const side of [m.sources, m.uses]) {
      const rows = layout.nodes.filter((n) => n.side === side[0].side).sort((a, b) => a.slotTop - b.slotTop);
      for (let i = 1; i < rows.length; i += 1) {
        expect(rows[i].slotTop, `${width}px ${side[0].side} rows keep their own band`)
          .toBeGreaterThanOrEqual(rows[i - 1].slotTop + rows[i - 1].slot);
      }
    }
    for (const node of layout.nodes) {
      const widest = Math.max(measure(node.name), measure(eur(node.value)));
      if (node.side === 'source') {
        expect(node.textX + widest, `${width}px: ${node.name} ends before its node`).toBeLessThanOrEqual(layout.x0);
      } else {
        expect(node.textX, `${width}px: ${node.name} starts after its node`).toBeGreaterThanOrEqual(layout.x1 + layout.nodeW);
        expect(node.textX + widest, `${width}px: ${node.name} ends inside the plot`).toBeLessThanOrEqual(width);
      }
    }
    expect(layout.x1 - layout.x0, `${width}px: the bands keep width`).toBeGreaterThanOrEqual(2);
  }
});

it('clamps nodeGap and nodeWidth so rows and bands keep their room', () => {
  const m = model();
  const room = 400 - 24 - 4;
  const count = Math.max(m.sources.length, m.uses.length);
  const maxGap = Math.floor((room - count * 32) / (count - 1));
  const layout = flowLayout(m, 390, 400, 10000, 10000, measure, eur);
  expect(layout.gap).toBeGreaterThanOrEqual(0);
  expect(layout.gap).toBeLessThanOrEqual(maxGap);
  expect(Math.max(...layout.nodes.map((n) => n.slotTop + n.slot))).toBeLessThanOrEqual(400 - 4);
  expect(layout.nodeW).toBeGreaterThanOrEqual(2);
});

it('caps the gutters and shortens long names so the bands keep width at 390', () => {
  const m = buildFlowModel(
    [{ source: 'A very long source name that overflows', use: 'A very long use name that overflows too', value: 100 }],
    'value', 7, 'Other');
  const layout = flowLayout(m, 390, 400, 8, 8, measure, eur);
  expect(layout.x1 - layout.x0).toBeGreaterThanOrEqual(2);
  for (const n of layout.nodes) {
    const widest = measure(n.label);
    if (n.side === 'source') expect(n.textX + widest).toBeLessThanOrEqual(layout.x0);
    else expect(n.textX + widest).toBeLessThanOrEqual(390);
  }
  expect(layout.nodes[0].label).not.toBe('A very long source name that overflows');
  expect(layout.nodes[0].label.endsWith('…')).toBe(true);
});

/* -- the model ------------------------------------------------------------- */

it('joins the smallest uses into one neutral Other node at maxNodes 7', () => {
  const m = model();
  expect(m.uses.map((n) => n.name)).toEqual(['Housing', 'Savings', 'Taxes', 'Groceries', 'Leisure', 'Transport', 'Other']);
  const other = m.uses[m.uses.length - 1];
  expect(other.value).toBe(500); // Gifts 210 + Bank fees 170 + Subscriptions 120
  expect(other.tone).toBe('neutral');
  expect(other.id).toBe('use-other');
  // Every source is kept: there are four, under the seven the cap allows.
  expect(m.sources.map((n) => n.name)).toEqual(['Salary', 'Freelance', 'Dividends', 'Refunds']);
  expect(m.sources.every((n) => n.tone !== 'neutral')).toBe(true);
});

it('gives seven kept sources seven tones, none undefined', () => {
  const flows = ['A', 'B', 'C', 'D', 'E', 'F', 'G'].map((s) => ({ source: s, use: 'Use', value: 10 }));
  const m = buildFlowModel(flows, 'value', 7, 'Other');
  expect(m.sources).toHaveLength(7);
  expect(m.sources.every((n) => n.tone !== undefined)).toBe(true);
  expect(new Set(m.sources.map((n) => n.tone)).size).toBe(7);
});

it('keeps the joined node id distinct from a node named like otherLabel', () => {
  const flows = [
    { source: 'other', use: 'A', value: 100 },
    { source: 'Next', use: 'A', value: 50 },
    { source: 'Small', use: 'A', value: 10 },
    { source: 'Tiny', use: 'A', value: 5 },
  ];
  const m = buildFlowModel(flows, 'value', 3, 'other');
  const ids = m.sources.map((n) => n.id);
  expect(new Set(ids).size).toBe(ids.length);
  expect(m.sources.find((n) => n.id === 'source:other')?.tone).toBe('accent');
  expect(m.sources.find((n) => n.id === 'source-other')?.tone).toBe('neutral');
});

it('writes the joined id in printable characters the HTML parser keeps', () => {
  const html = renderToStaticMarkup(
    <Chart variant="flow" title="Money flow, November 2026" flows={FLOWS} format={eur} />,
  );
  expect(html, 'no null character reaches the markup').not.toContain('\u0000');
  const doc = new DOMParser().parseFromString(html, 'text/html');
  expect(doc.querySelector('[data-mark="use-other"]'), 'the joined use node keeps its printable id').not.toBeNull();
  expect(doc.querySelector('[data-anchor="use-other"]'), 'the anchor keeps the same printable id').not.toBeNull();
});

it('draws kept nodes in the input order when order is input', () => {
  const m = buildFlowModel(FLOWS, 'input', 7, 'Other');
  // Transport first appears before Leisure, unlike the value order.
  expect(m.uses.map((n) => n.name)).toEqual(['Housing', 'Savings', 'Taxes', 'Groceries', 'Transport', 'Leisure', 'Other']);
  expect(m.sources.map((n) => n.name)).toEqual(['Salary', 'Freelance', 'Dividends', 'Refunds']);
});

it('clamps maxNodes to the 3..7 the tones and the joined node allow', () => {
  expect(buildFlowModel(FLOWS, 'value', 2, 'Other').uses).toHaveLength(3);
  expect(buildFlowModel(FLOWS, 'value', 10, 'Other').uses).toHaveLength(7);
  // No join when the sides fit under the cap.
  expect(buildFlowModel(FLOWS, 'value', 7, 'Other').sources.every((n) => n.name !== 'Other')).toBe(true);
});

/* -- the name, and the data without a pointer ------------------------------ */

it('draws the head figure in the flow chart, and none when no figure is given', () => {
  const withFigure = flowChart({ figure: '€5,800' });
  expect(withFigure.container.querySelector('.ui-chart__summary')).not.toBeNull();
  expect(withFigure.container.querySelector('.ui-stat__value')).toHaveTextContent('€5,800');
  cleanup();
  const plain = flowChart();
  expect(plain.container.querySelector('.ui-chart__summary')).toBeNull();
});

it('names the chart, lists every flow, and says how to step through it', () => {
  flowChart();
  const name = plot().getAttribute('aria-label')!;
  expect(name).toMatch(/^Money flow, November 2026\. /);
  for (const flow of FLOWS) expect(name).toContain(`${flow.source} to ${flow.use} ${eur(flow.value)}`);
  expect(frame()).toHaveAccessibleName(
    'Money flow, November 2026. Arrow keys step through the 4 sources, 17 flows and 7 uses.',
  );
});

it('opens the readout on a band or a node with its amount and share', () => {
  flowChart();
  hoverFlow('flow-0');
  const tip = screen.getByRole('tooltip');
  expect(tip).toHaveClass('ui-tip', 'is-open');
  expect(tip.querySelector('.ui-tip__label')).toHaveTextContent('Salary to Housing');
  expect(tip.querySelector('.ui-tip__value')).toHaveTextContent('€1,650');
  expect(tip.querySelector('.ui-tip__detail')).toHaveTextContent('28.4% of €5,800');
  hoverFlow('source:Salary');
  expect(screen.getByRole('tooltip').querySelector('.ui-tip__label')).toHaveTextContent('Salary');
  expect(screen.getByRole('tooltip').querySelector('.ui-tip__value')).toHaveTextContent('€4,200');
  expect(screen.getByRole('tooltip').querySelector('.ui-tip__detail')).toHaveTextContent('72.4% of money in');
  hoverFlow('use-other');
  expect(screen.getByRole('tooltip').querySelector('.ui-tip__label')).toHaveTextContent('Other');
  expect(screen.getByRole('tooltip').querySelector('.ui-tip__detail')).toHaveTextContent('8.6% of money out');
});

it('focus and arrows open the readout on a node and its band', async () => {
  const user = userEvent.setup();
  flowChart();
  await tabToFrame(user);
  expect(frame()).toHaveFocus();
  expect(screen.getByRole('tooltip').querySelector('.ui-tip__label')).toHaveTextContent('Salary');
  await user.keyboard('{ArrowRight}');
  expect(screen.getByRole('tooltip').querySelector('.ui-tip__label')).toHaveTextContent('Salary to Housing');
  expect(screen.getByRole('tooltip').querySelector('.ui-tip__detail')).toHaveTextContent('28.4% of €5,800');
});

/* -- the pick -------------------------------------------------------------- */

it('picks a node with a click and with Enter, never a band', async () => {
  const onSelect = vi.fn();
  flowChart({ selectable: true, onSelect });
  fireEvent.click(hitOf('flow-0'));
  expect(onSelect, 'a band is never picked').not.toHaveBeenCalled();
  fireEvent.click(hitOf('source:Salary'));
  expect(onSelect).toHaveBeenCalledWith('source:Salary');

  cleanup();
  onSelect.mockClear();
  const user = userEvent.setup();
  flowChart({ selectable: true, onSelect });
  await tabToFrame(user);
  expect(frame()).toHaveFocus();
  await user.keyboard('{Enter}');
  expect(onSelect).toHaveBeenCalledWith('source:Salary');
});

it('announces a picked node with Selected', () => {
  const onSelect = vi.fn();
  const { container } = flowChart({ selectable: true, onSelect });
  fireEvent.click(hitOf('source:Salary'));
  expect(onSelect).toHaveBeenCalledWith('source:Salary');
  expect(container.querySelector('.ui-sr[role="status"]')!.textContent).toContain('Selected');
});

it('keeps the pick and says Selected again on a second press when the caller keeps it', async () => {
  const user = userEvent.setup();
  const { container } = render(<ControlledFlow />);
  await tabToFrame(user);
  expect(frame()).toHaveFocus();
  await user.keyboard('{Enter}');
  await user.keyboard('{Enter}');
  expect(container.querySelector('.ui-sr[role="status"]')!.textContent).toContain('Selected');
  expect(container.querySelectorAll('rect.ui-chart__node.is-active'), 'the picked node stays lit').toHaveLength(1);
});

it('keeps a picked node and its bands lit', () => {
  const { container } = flowChart({ selectable: true, selected: 'source:Salary' });
  expect(container.querySelectorAll('rect.ui-chart__node.is-active'), 'the picked node is lit').toHaveLength(1);
  expect(container.querySelectorAll('path.ui-chart__flow.is-active'), 'the picked node\'s bands are lit').toHaveLength(7);
});

/* -- the table ------------------------------------------------------------- */

it('keeps the chart height in the table, with a named sticky region that is a stop only while it overflows', async () => {
  const user = userEvent.setup();
  const { container } = flowChart();
  expect(container.querySelector('.ui-chart__data')).toHaveAttribute('hidden');
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(400);
  vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockReturnValue(900);
  await user.click(screen.getByRole('radio', { name: 'Table' }));
  const region = container.querySelector('.ui-table-scroll')!;
  expect(region).toHaveAttribute('role', 'region');
  expect(region).toHaveAccessibleName('Money flow, November 2026');
  expect(region).toHaveAttribute('tabindex', '0');
  expect(container.querySelector('.ui-chart__frame'), 'the hidden chart is not a stop').toHaveAttribute('inert');
  expect(screen.getByRole('table')).toHaveClass('ui-table--sticky');
  expect(screen.getByRole('table').querySelectorAll('tbody tr'), 'one row per flow').toHaveLength(19);
  const first = within(screen.getByRole('table')).getAllByRole('row')[1];
  expect(first.textContent).toContain('Salary');
  expect(first.textContent).toContain('Housing');
});

it('edges each band at rest in its full tone, so the band keeps 3:1 on the card', () => {
  const rest = /\.ui-chart__flow\s*\{([^}]*)\}/.exec(CHART_CSS)?.[1] ?? '';
  expect(rest).toMatch(/fill:\s*var\(--ui-chart-fade\)/);
  expect(rest).toMatch(/stroke:\s*var\(--ui-chart-tone\)/);
});
