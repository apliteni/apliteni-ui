import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Chart } from './Chart';
import { eur, frame, hover, markEl, periods, plot, series } from './test/chart-fixtures';

afterEach(cleanup);

const renderChart = (onActiveChange: (index: number | null) => void) => render(
  <Chart title="Income and spend by month" periods={periods} series={series} format={eur}
    onActiveChange={onActiveChange} />,
);

const tap = (id: string) => {
  fireEvent.pointerDown(markEl(id), { pointerType: 'touch' });
  fireEvent.touchStart(markEl(id));
  fireEvent.touchEnd(markEl(id));
  fireEvent.click(markEl(id));
};

describe('onActiveChange', () => {
  it('reports the hovered period, and null on mouse leave', () => {
    const onActiveChange = vi.fn();
    renderChart(onActiveChange);
    expect(onActiveChange, 'nothing is active at rest').not.toHaveBeenCalled();
    hover('income-1');
    expect(onActiveChange).toHaveBeenLastCalledWith(1);
    fireEvent.mouseLeave(plot());
    expect(onActiveChange).toHaveBeenLastCalledWith(null);
  });

  it('reports the period keyboard focus opens, and null on blur', async () => {
    const user = userEvent.setup();
    const onActiveChange = vi.fn();
    renderChart(onActiveChange);
    await user.tab();
    await user.tab();
    expect(frame()).toHaveFocus();
    expect(onActiveChange).toHaveBeenLastCalledWith(0);
    fireEvent.blur(frame());
    expect(onActiveChange).toHaveBeenLastCalledWith(null);
  });

  it('reports the tapped period, and null when the same tap closes it', () => {
    const onActiveChange = vi.fn();
    renderChart(onActiveChange);
    tap('income-2');
    expect(onActiveChange).toHaveBeenLastCalledWith(2);
    tap('income-2');
    expect(onActiveChange).toHaveBeenLastCalledWith(null);
  });

  it('reports null on Escape and on a page scroll', () => {
    const onActiveChange = vi.fn();
    renderChart(onActiveChange);
    hover('income-1');
    expect(onActiveChange).toHaveBeenLastCalledWith(1);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onActiveChange).toHaveBeenLastCalledWith(null);

    hover('income-3');
    expect(onActiveChange).toHaveBeenLastCalledWith(3);
    fireEvent.scroll(document);
    expect(onActiveChange).toHaveBeenLastCalledWith(null);
  });

  it('reports null when a tap outside dismisses the readout', async () => {
    const user = userEvent.setup();
    const onActiveChange = vi.fn();
    render(<>
      <Chart title="Income and spend by month" periods={periods} series={series} format={eur}
        onActiveChange={onActiveChange} />
      <button>Page</button>
    </>);
    tap('income-1');
    expect(onActiveChange).toHaveBeenLastCalledWith(1);
    await user.click(screen.getByRole('button', { name: 'Page' }));
    expect(onActiveChange).toHaveBeenLastCalledWith(null);
  });

  it('reports only when the period index changes, not when the series does', () => {
    const onActiveChange = vi.fn();
    renderChart(onActiveChange);
    hover('income-1');
    expect(onActiveChange).toHaveBeenCalledTimes(1);
    expect(onActiveChange).toHaveBeenLastCalledWith(1);
    hover('spend-1');
    expect(onActiveChange, 'a move between series of one column stays quiet').toHaveBeenCalledTimes(1);
    hover('income-2');
    expect(onActiveChange).toHaveBeenCalledTimes(2);
    expect(onActiveChange).toHaveBeenLastCalledWith(2);
  });
});
