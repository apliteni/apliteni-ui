import { act, cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';
import { TimelineDays } from './TimelineDays';
import { BusyDays } from './TimelineDays.stories';

afterEach(() => { cleanup(); vi.restoreAllMocks(); });

const days = [
  { date: '2026-09-01', count: 3 },
  { date: '2026-09-02', count: 0 },
  { date: '2026-09-03', count: 1 },
];
const dayName = (day: number) => new RegExp(`September ${day}, 2026`);

it('moves the single tab stop and chooses or extends the range with arrow keys', async () => {
  const user = userEvent.setup();
  const onChange = vi.fn();
  render(<TimelineDays days={days} value={null} onChange={onChange} />);
  const strip = within(screen.getByRole('group', { name: 'Actions per day' }));
  const first = strip.getByRole('button', { name: dayName(1) });
  const third = strip.getByRole('button', { name: dayName(3) });
  act(() => third.focus());
  expect(strip.getAllByRole('button').filter(button => button.tabIndex === 0)).toEqual([third]);

  await user.keyboard('{ArrowLeft}');
  expect(onChange).toHaveBeenLastCalledWith({ start: days[1].date, end: days[1].date });
  expect(screen.getByRole('tooltip')).toHaveTextContent('0 actions');
  await user.keyboard('{Shift>}{ArrowLeft}{/Shift}');
  expect(first).toHaveFocus();
  expect(onChange).toHaveBeenLastCalledWith({ start: days[0].date, end: days[1].date });
  await user.keyboard('{Escape}');
  expect(screen.queryByRole('tooltip')).toBeNull();
  expect(first).toHaveFocus();
});

it('keeps the previous filter until both Days dates are chosen and clears it on request', async () => {
  const user = userEvent.setup();
  const Story = BusyDays.render as () => React.ReactElement;
  render(<Story />);
  const group = within(screen.getByRole('group', { name: 'Actions per day' }));
  act(() => group.getByRole('button', { name: /October 8, 2026/ }).focus());
  await user.keyboard('{Enter}');
  expect(screen.getByText('No actions in these days')).toBeVisible();

  await user.click(screen.getByRole('button', { name: /^Days,/ }));
  const calendar = () => within(screen.getByRole('dialog', { name: 'Days' }));
  const october6 = calendar().getByRole('button', { name: /October 6, 2026/ });
  await user.click(october6);
  expect(screen.getByText('No actions in these days')).toBeVisible();
  await user.keyboard('{Escape}');
  expect(screen.getByRole('button', { name: /^Days,/ })).toHaveFocus();
  expect(screen.getByText('No actions in these days')).toBeVisible();

  await user.click(screen.getByRole('button', { name: /^Days,/ }));
  await user.click(calendar().getByRole('button', { name: /October 6, 2026/ }));
  await user.click(calendar().getByRole('button', { name: /October 7, 2026/ }));
  expect(screen.getByRole('button', { name: /^Days,/ })).toHaveAttribute('aria-expanded', 'false');
  expect(group.getAllByRole('button', { pressed: true })).toHaveLength(2);
  expect(screen.getByRole('list', { name: 'Audit log' })).toBeVisible();

  await user.click(screen.getByRole('button', { name: 'Show all days' }));
  expect(group.queryAllByRole('button', { pressed: true })).toHaveLength(0);
  expect(screen.getByRole('button', { name: /^Days,/ })).toHaveFocus();
});

it('leaves the filter out when the log has no calendar days', () => {
  const onChange = vi.fn();
  const { container } = render(<TimelineDays days={[]} value={null} onChange={onChange} />);
  expect(container).toBeEmptyDOMElement();
});

it('opens the day readout below the strip at a phone width', async () => {
  const user = userEvent.setup();
  const onChange = vi.fn();
  render(<TimelineDays days={days} value={null} onChange={onChange} />);
  const strip = within(screen.getByRole('group', { name: 'Actions per day' }));
  const first = strip.getByRole('button', { name: dayName(1) });
  const second = strip.getByRole('button', { name: dayName(2) });
  // Why: the mark keeps room below, so the readout opens below the strip instead of over the toolbar.
  vi.spyOn(second, 'getBoundingClientRect').mockReturnValue({ top: 100, bottom: 120, left: 100, right: 160, width: 60, height: 20 } as DOMRect);
  vi.spyOn(document.documentElement, 'clientWidth', 'get').mockReturnValue(390);
  vi.spyOn(document.documentElement, 'clientHeight', 'get').mockReturnValue(844);
  act(() => first.focus());
  await user.keyboard('{ArrowRight}');
  expect(screen.getByRole('tooltip')).toHaveClass('is-below');
});

it('keeps the day readout below the strip when little room is below', async () => {
  const user = userEvent.setup();
  const onChange = vi.fn();
  render(<TimelineDays days={days} value={null} onChange={onChange} />);
  const strip = within(screen.getByRole('group', { name: 'Actions per day' }));
  const first = strip.getByRole('button', { name: dayName(1) });
  const second = strip.getByRole('button', { name: dayName(2) });
  // Why: the mark has little room below, so a flipping readout would open above and cover the toolbar.
  vi.spyOn(second, 'getBoundingClientRect').mockReturnValue({ top: 240, bottom: 260, left: 100, right: 160, width: 60, height: 20 } as DOMRect);
  vi.spyOn(document.documentElement, 'clientWidth', 'get').mockReturnValue(390);
  vi.spyOn(document.documentElement, 'clientHeight', 'get').mockReturnValue(270);
  act(() => first.focus());
  await user.keyboard('{ArrowRight}');
  expect(screen.getByRole('tooltip')).toHaveClass('is-below');
});

it('shows Show all days only after a range is chosen', () => {
  const onChange = vi.fn();
  const { rerender } = render(<TimelineDays days={days} value={null} onChange={onChange} />);
  expect(screen.queryByRole('button', { name: 'Show all days' })).not.toBeInTheDocument();
  rerender(<TimelineDays days={days} value={{ start: days[0].date, end: days[1].date }} onChange={onChange} />);
  expect(screen.getByRole('button', { name: 'Show all days' })).toBeInTheDocument();
  rerender(<TimelineDays days={days} value={null} onChange={onChange} />);
  expect(screen.queryByRole('button', { name: 'Show all days' })).not.toBeInTheDocument();
});

it('names the shown days above the strip and prints 0 for a day with no actions', () => {
  const { container, rerender } = render(<TimelineDays days={days} value={null} onChange={vi.fn()} />);
  const period = () => container.querySelector('.ui-timeline-days__period');
  expect(period()).toHaveTextContent(/^Sep 1 – Sep 3, 2026$/);
  const strip = within(screen.getByRole('group', { name: 'Actions per day' }));
  const zero = strip.getByRole('button', { name: dayName(2) });
  expect(zero.querySelector('.ui-timeline-days__height')).toBeNull();
  expect(zero.querySelector('.ui-timeline-days__bar')).toHaveAttribute('data-zero', '0');
  const busy = strip.getByRole('button', { name: dayName(3) });
  expect(busy.querySelector('.ui-timeline-days__height')).toHaveStyle({ blockSize: `${1 / 3 * 100}%` });
  rerender(<TimelineDays days={[{ date: '2026-12-31', count: 1 }, { date: '2027-01-01', count: 0 }]}
    value={null} onChange={vi.fn()} />);
  expect(period()).toHaveTextContent(/^Dec 31, 2026 – Jan 1, 2027$/);
  rerender(<TimelineDays days={[{ date: '2027-01-01', count: 0 }]} value={null} onChange={vi.fn()} />);
  expect(period()).toHaveTextContent(/^Jan 1, 2027$/);
});

it('disables an arrow at the edge of the days and keeps the focus on the other arrow', async () => {
  const user = userEvent.setup();
  const ten = Array.from({ length: 10 }, (_, index) => ({ date: `2026-09-${String(index + 1).padStart(2, '0')}`, count: index }));
  render(<TimelineDays days={ten} value={null} onChange={vi.fn()} />);
  const previous = screen.getByRole('button', { name: 'Previous days' });
  const next = screen.getByRole('button', { name: 'Next days' });
  expect(next).toBeDisabled();
  act(() => previous.focus());
  await user.keyboard('{Enter}');
  expect(previous).toBeDisabled();
  expect(next).toBeEnabled();
  expect(next).toHaveFocus();
  expect(within(screen.getByRole('group', { name: 'Actions per day' })).getByRole('button', { name: dayName(1) })).toBeVisible();
});
