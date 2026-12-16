import { createRef, useState } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, vi } from 'vitest';
import axe from 'axe-core';
import { RangeSlider, type RangeSliderProps } from './RangeSlider';

afterEach(cleanup);

const euro = (value: number) => `€${value.toLocaleString('en-US')}`;

function Balance({ start = 90000, onChange, ...props }: Partial<RangeSliderProps> & { start?: number }) {
  const [value, setValue] = useState(start);
  return <RangeSlider label="Balance" min={10000} max={250000} step={1000} format={euro}
    valueText={next => `${euro(next)}, estimated earnings ${euro(next * 0.04)} in a year`}
    {...props} value={value} onChange={next => { setValue(next); onChange?.(next); }} />;
}

// Why: JSDOM does not move a native range by key, so a change event stands in for the arrows, Home and End.
it('moves by 10 steps with Page Up and Page Down, stops at the ends, and sends each native change as a number', async () => {
  const change = vi.fn();
  render(<Balance onChange={change} />);
  const slider = screen.getByRole('slider', { name: 'Balance' });
  await userEvent.setup().tab();
  expect(slider).toHaveFocus();
  const steps: [string, number][] = [['PageUp', 100000], ['PageDown', 90000], ['End', 250000], ['PageUp', 250000],
    ['Home', 10000], ['PageDown', 10000], ['ArrowRight', 11000]];
  for (const [key, value] of steps) {
    if (key.startsWith('Page')) fireEvent.keyDown(slider, { key });
    else fireEvent.change(slider, { target: { value: String(value) } });
    expect(slider).toHaveValue(String(value));
    expect(screen.getByText(euro(value), { selector: 'output' })).toBeInTheDocument();
  }
  expect(change.mock.calls.map(([value]) => value)).toEqual([100000, 90000, 250000, 250000, 10000, 10000, 11000]);
});

it('reads the value text with each step and keeps the visible value out of the live speech', () => {
  render(<Balance start={150000} />);
  const slider = screen.getByRole('slider', { name: 'Balance' });
  expect(slider).toHaveAttribute('aria-valuetext', '€150,000, estimated earnings €6,000 in a year');
  fireEvent.keyDown(slider, { key: 'PageDown' });
  expect(slider).toHaveAttribute('aria-valuetext', '€140,000, estimated earnings €5,600 in a year');
  expect(screen.getByText('€140,000')).toHaveAttribute('aria-live', 'off');
});

it('keeps each key result on the step sequence when the maximum is off it', () => {
  const change = vi.fn();
  function Thirds() {
    const [value, setValue] = useState(6);
    return <RangeSlider label="Seats" min={0} max={10} step={3} value={value} onChange={next => { setValue(next); change(next); }} />;
  }
  render(<Thirds />);
  const slider = screen.getByRole('slider', { name: 'Seats' });
  fireEvent.keyDown(slider, { key: 'PageUp' });
  fireEvent.keyDown(slider, { key: 'PageDown' });
  fireEvent.change(slider, { target: { value: '10' } });
  expect(change.mock.calls.map(([value]) => value)).toEqual([9, 0, 9]);
});

it('reaches a decimal maximum and sends decimal values with no float noise', () => {
  const change = vi.fn();
  function Share({ start, max, step }: { start: number; max: number; step: number }) {
    const [value, setValue] = useState(start);
    return <RangeSlider label="Share" min={0} max={max} step={step} value={value} onChange={next => { setValue(next); change(next); }} />;
  }
  render(<Share start={0.2} max={0.3} step={0.1} />);
  const tenths = screen.getByRole('slider', { name: 'Share' });
  fireEvent.change(tenths, { target: { value: '0.3' } });
  fireEvent.keyDown(tenths, { key: 'PageDown' });
  fireEvent.keyDown(tenths, { key: 'PageUp' });
  cleanup();
  render(<Share start={0.2} max={1} step={0.01} />);
  fireEvent.keyDown(screen.getByRole('slider', { name: 'Share' }), { key: 'PageUp' });
  expect(change.mock.calls.map(([value]) => value)).toEqual([0.3, 0, 0.3, 0.3]);
});

it('lets the caller own Page Up and Page Down when its own key handler prevents them', () => {
  const change = vi.fn();
  render(<Balance onChange={change} onKeyDown={event => event.preventDefault()} />);
  fireEvent.keyDown(screen.getByRole('slider'), { key: 'PageUp' });
  expect(change).not.toHaveBeenCalled();
});

it('hides the label and the value and keeps the name on the slider', () => {
  const { container } = render(<Balance hideLabel />);
  expect(screen.getByRole('slider', { name: 'Balance' })).toBeInTheDocument();
  expect(container.querySelector('label')).toBeNull();
  expect(container.querySelector('output')).toBeNull();
});

it('places the handle by the value and keeps it on the track at the ends and for an empty range', () => {
  const at = (props: Pick<RangeSliderProps, 'value' | 'min' | 'max'>) => {
    const { container } = render(<RangeSlider label="Share" onChange={() => {}} {...props} />);
    const ratio = (container.firstChild as HTMLElement).style.getPropertyValue('--ui-range-ratio');
    cleanup();
    return Number(ratio);
  };
  expect(at({ value: 25, min: 0, max: 100 })).toBe(0.25);
  expect(at({ value: 120, min: 0, max: 100 })).toBe(1);
  expect(at({ value: -5, min: 0, max: 100 })).toBe(0);
  expect(at({ value: 5, min: 5, max: 5 })).toBe(0);
});

it('describes the slider by its hint, blocks a disabled slider and forwards its ref and name', async () => {
  const ref = createRef<HTMLInputElement>();
  const change = vi.fn();
  const { container } = render(<form><RangeSlider ref={ref} label="Balance" name="balance" min={0} max={10} value={5} disabled
    onChange={change} hint="Open a savings account to see an estimate." /><button>Next</button></form>);
  const slider = screen.getByRole('slider', { name: 'Balance' });
  expect(ref.current).toBe(slider);
  expect(slider).toBeDisabled();
  expect(slider).toHaveAccessibleDescription('Open a savings account to see an estimate.');
  const user = userEvent.setup();
  await user.tab();
  expect(screen.getByRole('button')).toHaveFocus();
  expect(change).not.toHaveBeenCalled();
  expect([...new FormData(container.querySelector('form')!).keys()]).toEqual([]);
});

it('has no axe violations with a label, a hidden label and a disabled hint', async () => {
  const { container } = render(<><Balance /><Balance hideLabel /><Balance disabled hint="Open a savings account to see an estimate." /></>);
  expect(screen.getAllByRole('slider', { name: 'Balance' })).toHaveLength(3);
  expect((await axe.run(container, { rules: { 'color-contrast': { enabled: false } } })).violations).toEqual([]);
});
