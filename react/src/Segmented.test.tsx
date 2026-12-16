import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import axe from 'axe-core';
import { Segmented, type SegmentedProps } from './index';

const options = [
  { label: 'EN', value: 'en', ariaLabel: 'English' },
  { label: 'RU', value: 'ru', disabled: true },
  { label: 'ES', value: 'es', ariaLabel: 'Spanish' },
];
const props = { label: 'Language', options, value: 'en', onChange: () => {} } satisfies SegmentedProps;
// DOM semantics and interaction only; browser captures measure shared CSS sizing and colour.
it('draws the neutral form by default and exposes size, width and the accent form', () => {
  const { rerender } = render(<Segmented {...props} />);
  const toolbar = screen.getByRole('radiogroup', { name: 'Language' });
  expect(toolbar).toHaveAttribute('class', 'ui-seg');
  expect(toolbar).not.toHaveClass('ui-seg--accent');
  rerender(<Segmented {...props} size="sm" block appearance="underline" accent />);
  expect(toolbar).toHaveClass('ui-seg--sm', 'ui-seg--block', 'ui-seg--underline', 'ui-seg--accent');
  rerender(<Segmented {...props} />);
  expect(toolbar).toHaveAttribute('class', 'ui-seg');
});

it('ignores the deprecated neutral prop — the neutral form is the default', () => {
  const { rerender } = render(<Segmented {...props} neutral />);
  expect(screen.getByRole('radiogroup', { name: 'Language' })).toHaveAttribute('class', 'ui-seg');
  rerender(<Segmented {...props} neutral={false} />);
  expect(screen.getByRole('radiogroup', { name: 'Language' })).toHaveAttribute('class', 'ui-seg');
});

it.each([
  {}, { size: 'sm' }, { block: true }, { size: 'sm', block: true },
  { appearance: 'underline', size: 'sm', block: true },
] satisfies Partial<Pick<SegmentedProps, 'size' | 'block' | 'appearance'>>[])('keeps controlled selection, keyboard focus and disabled skipping with %j', async presentation => {
  function Example() {
    const [value, onChange] = useState('en');
    return <Segmented {...props} {...presentation} value={value} onChange={onChange} />;
  }
  render(<Example />);
  const user = userEvent.setup();
  const english = screen.getByRole('radio', { name: 'English' });
  const spanish = screen.getByRole('radio', { name: 'Spanish' });
  await user.tab();
  expect(english).toHaveFocus();
  expect(english).toHaveTextContent('EN');
  await user.keyboard('{ArrowRight}');
  expect(spanish).toHaveFocus();
  expect(spanish).toHaveAttribute('aria-checked', 'true');
  expect(english).toHaveAttribute('tabindex', '-1');
  await user.keyboard('{ArrowRight}');
  expect(english).toHaveFocus();
  await user.keyboard('{ArrowLeft}');
  expect(spanish).toHaveFocus();
  await user.keyboard('{Home}');
  expect(english).toHaveFocus();
  await user.keyboard('{End}');
  expect(spanish).toHaveFocus();
  await user.click(english);
  expect(english).toHaveAttribute('aria-checked', 'true');
  expect(spanish).toHaveAttribute('aria-checked', 'false');
  await user.tab();
  expect(document.body).toHaveFocus();
});

it('reports a choice without changing the value owned by the caller or submitting a form', async () => {
  const onChange = vi.fn();
  const onSubmit = vi.fn(e => e.preventDefault());
  render(<form onSubmit={onSubmit}><Segmented {...props} size="sm" block onChange={onChange} /></form>);
  await userEvent.click(screen.getByRole('radio', { name: 'Spanish' }));
  expect(onChange).toHaveBeenCalledExactlyOnceWith('es');
  expect(screen.getByRole('radio', { name: 'English' })).toHaveAttribute('aria-checked', 'true');
  expect(onSubmit).not.toHaveBeenCalled();
});

it('prevents clicks and tab entry when the whole control is disabled', async () => {
  const onChange = vi.fn();
  render(<Segmented {...props} size="sm" block disabled onChange={onChange} />);
  for (const button of screen.getAllByRole('radio')) {
    expect(button).toBeDisabled();
    await userEvent.click(button);
  }
  await userEvent.tab();
  expect(document.body).toHaveFocus();
  expect(onChange).not.toHaveBeenCalled();
});

it.each(['ru', 'missing'])('makes the first enabled choice tabbable when selected value is %s', value => {
  render(<Segmented {...props} size="sm" block value={value} />);
  expect(screen.getByRole('radio', { name: 'English' })).toHaveAttribute('tabindex', '0');
  expect(screen.getAllByRole('radio').filter(button => button.tabIndex === 0)).toHaveLength(1);
});

it.each([{ options: [] }, { options: options.map(option => ({ ...option, disabled: true })) }])('allows no enabled options without adding a tab stop', ({ options }) => {
  render(<Segmented {...props} options={options} size="sm" block />);
  expect(screen.queryAllByRole('radio').filter(button => button.tabIndex === 0)).toHaveLength(0);
});

it('has accessible radio-group semantics in the small block presentation', async () => {
  const { container } = render(<Segmented {...props} size="sm" block />);
  // axe in jsdom cannot measure colour contrast or pointer target geometry.
  const result = await axe.run(container, { rules: { 'color-contrast': { enabled: false } } });
  expect(result.violations).toEqual([]);
});

it('gives a glyph-only option its name as a hover title, and a worded option none', () => {
  render(<Segmented label="View" value="table" onChange={() => {}} options={[
    { label: 'Table', value: 'table', icon: 'table', iconOnly: true },
    { label: 'Board', value: 'board', icon: 'kanban' },
  ]} />);
  const table = screen.getByRole('radio', { name: 'Table' });
  expect(table).toHaveAttribute('title', 'Table');
  expect(table).not.toHaveTextContent('Table');
  expect(screen.getByRole('radio', { name: 'Board' })).not.toHaveAttribute('title');
});

it('marks only a glyph-only option with the larger-icon class', () => {
  render(<Segmented label="View" value="table" onChange={() => {}} options={[
    { label: 'Table', value: 'table', icon: 'table', iconOnly: true },
    { label: 'Board', value: 'board', icon: 'kanban' },
  ]} />);
  expect(screen.getByRole('radio', { name: 'Table' })).toHaveClass('ui-seg--icon');
  expect(screen.getByRole('radio', { name: 'Board' })).not.toHaveClass('ui-seg--icon');
});

// #979: several choices are checkbox tiles. Each tile is its own Tab stop, Space sets it,
// and an arrow key neither moves nor chooses.
it('makes each tile a checkbox with multiple, and reports the new list', async () => {
  function Example() {
    const [value, onChange] = useState(['2026']);
    return <Segmented multiple label="Year" value={value} onChange={onChange}
      options={[{ label: '2026', value: '2026' }, { label: '2025', value: '2025' }, { label: '2024', value: '2024', disabled: true }]} />;
  }
  render(<Example />);
  const user = userEvent.setup();
  expect(screen.getByRole('group', { name: 'Year' })).toHaveClass('ui-seg');
  const [y26, y25] = [screen.getByRole('checkbox', { name: '2026' }), screen.getByRole('checkbox', { name: '2025' })];
  expect(y26).toBeChecked();
  expect(y25).not.toBeChecked();
  await user.tab();
  expect(y26).toHaveFocus();
  await user.tab();
  expect(y25).toHaveFocus();
  await user.keyboard(' ');
  expect(y25).toBeChecked();
  await user.keyboard('{ArrowLeft}');
  expect(y25).toHaveFocus();
  expect(y26).toBeChecked();
  await user.click(y26);
  expect(y26).not.toBeChecked();
  expect(y26).not.toHaveClass('is-active');
  expect(y25).toHaveClass('is-active');
});
