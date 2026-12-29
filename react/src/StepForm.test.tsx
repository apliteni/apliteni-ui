import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { composeStories } from '@storybook/react';
import { useState } from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { KitWordsProvider, StepForm, type StepFormProps } from './index';
import * as stories from './StepForm.stories';

const { First, Middle, Final, Done, Blocked, Busy } = composeStories(stories);

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { cleanup(); vi.useRealTimers(); });

const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const bar = () => screen.getByRole('progressbar', { name: 'Completed steps' });
const form = () => screen.getByRole('form', { name: 'New product' });
const heard = () => within(form()).getByRole('status').textContent;
const position = () => document.querySelector('.ui-step-form__meta')!.textContent;
const settle = () => act(() => { vi.advanceTimersByTime(1000); });

function Host(props: Partial<StepFormProps>) {
  const [step, setStep] = useState('one');
  return <StepForm label="New product" step={step} onStepChange={setStep} action="Create" onAction={() => undefined} steps={[
    { id: 'one', name: 'One', content: <input aria-label="Name" required defaultValue="" /> },
    { id: 'two', name: 'Two', content: null },
  ]} {...props} />;
}

it('starts empty, still and silent, with no Back on the first step', () => {
  render(<First />);
  expect(position()).toBe('Step 1 of 3');
  expect(bar()).toHaveAttribute('aria-valuenow', '0');
  expect(bar()).toHaveAttribute('aria-valuetext', '0 of 3 steps complete');
  expect(screen.queryByRole('button', { name: 'Back' })).toBeNull();
  expect(screen.getByRole('button', { name: 'Continue' })).toBeEnabled();
  expect(heard()).toBe('');
  expect(document.querySelector('.ui-step-form__panel--in, .ui-crossfade__in:not(.ui-crossfade__in--still)')).toBeNull();
  expect(document.body).toHaveFocus();
});

it('goes on and back one step, fills the bar by finished steps, and moves the focus to the step name', () => {
  render(<First />);
  press('Continue');
  expect(bar()).toHaveAttribute('aria-valuenow', '1');
  expect(screen.getByRole('heading', { name: 'Access' })).toHaveFocus();
  expect(heard()).toBe('Step 2 of 3. Access.');
  const leaving = document.querySelector('.ui-step-form__panel--out')!;
  expect(leaving).toHaveAttribute('aria-hidden', 'true');
  expect(leaving).toHaveAttribute('inert');
  settle();
  expect(document.querySelector('.ui-step-form__panel--out')).toBeNull();
  press('Back');
  settle();
  expect(position()).toBe('Step 1 of 3');
  expect(bar()).toHaveAttribute('aria-valuenow', '0');
  expect(screen.getByRole('heading', { name: 'Details' })).toHaveFocus();
});

it('shows the final action only on the last step', () => {
  render(<Middle />);
  expect(screen.queryByRole('button', { name: 'Create' })).toBeNull();
  press('Continue');
  settle();
  expect(screen.getByRole('button', { name: 'Create' })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Continue' })).toBeNull();
});

it('turns Back off while the final action runs, and then shows and says the result over a full bar', () => {
  render(<Final />);
  press('Create');
  expect(screen.getByRole('button', { name: 'Create' })).toHaveAttribute('aria-busy', 'true');
  expect(screen.getByRole('button', { name: 'Back' })).toBeDisabled();
  act(() => { vi.advanceTimersByTime(10); });
  expect(document.querySelector('.ui-btn__status')).toHaveTextContent('Create: in progress');
  settle(); settle();
  expect(position()).toBe('Step 3 of 3Done');
  expect(bar()).toHaveAttribute('aria-valuenow', '3');
  expect(screen.getByRole('heading', { name: 'Product created' })).toHaveFocus();
  expect(heard()).toBe('Product created');
  expect(screen.queryAllByRole('button')).toEqual([]);
});

it('ignores a submit while the final action runs, and the second click of a double click on it', () => {
  const onAction = vi.fn();
  const { rerender } = render(<Host step="two" onAction={onAction} busy />);
  fireEvent.submit(form());
  rerender(<Host step="two" onAction={onAction} />);
  fireEvent.click(screen.getByRole('button', { name: 'Create' }), { detail: 2 });
  expect(onAction).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Create' }), { detail: 1 });
  expect(onAction).toHaveBeenCalledTimes(1);
});

it('shows Blocked with its reason, ties the reason to Continue and to the field, and lets the person fix it', () => {
  render(<Blocked />);
  expect(position()).toBe('Step 2 of 3Blocked');
  const reason = 'Enter a product URL to continue.';
  expect(screen.getByRole('button', { name: 'Continue' })).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Continue' })).toHaveAccessibleDescription(reason);
  const url = screen.getByRole('textbox', { name: /Product URL/ });
  expect(url).toHaveAccessibleDescription(reason);
  fireEvent.change(url, { target: { value: 'https://cedar.example' } });
  settle();
  expect(position()).toBe('Step 2 of 3');
  expect(screen.getByRole('button', { name: 'Continue' })).toBeEnabled();
  expect(heard()).toBe('Step 2 of 3. Access.');
  fireEvent.change(url, { target: { value: '' } });
  expect(heard()).toBe(`Access is blocked. ${reason}`);
});

it('moves the focus from Continue to the step name when a block turns Continue off', () => {
  const steps = (blocked?: string) => [{ id: 'one', name: 'One', content: null, blocked }, { id: 'two', name: 'Two', content: null }];
  const { rerender } = render(<Host steps={steps()} />);
  screen.getByRole('button', { name: 'Continue' }).focus();
  rerender(<Host steps={steps('Add a file.')} />);
  expect(screen.getByRole('heading', { name: 'One' })).toHaveFocus();
});

it('stays on a step whose field is not valid', () => {
  render(<Host />);
  press('Continue');
  expect(position()).toBe('Step 1 of 2');
  fireEvent.change(screen.getByRole('textbox', { name: 'Name' }), { target: { value: 'Cedar' } });
  press('Continue');
  expect(screen.getByRole('heading', { name: 'Two' })).toBeInTheDocument();
});

it('leaves the focus alone when it is outside the form', () => {
  const page = (step: string) => <><button type="button">Outside</button><Host step={step} /></>;
  const { rerender } = render(page('one'));
  screen.getByRole('button', { name: 'Outside' }).focus();
  rerender(page('two'));
  expect(screen.getByRole('heading', { name: 'Two' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Outside' })).toHaveFocus();
});

it('shows the new step at once under reduced motion, with no fade and no leaving step', () => {
  vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener() {}, removeEventListener() {} }));
  try {
    render(<First />);
    press('Continue');
    expect(document.querySelector('.ui-step-form__panel--in, .ui-step-form__panel--out, .ui-crossfade__out')).toBeNull();
    expect(screen.getByRole('heading', { name: 'Access' })).toHaveFocus();
  } finally { vi.unstubAllGlobals(); }
});

it('opens Done and Busy still, and takes its words from the provider', () => {
  const { unmount } = render(<Done />);
  expect(document.querySelector('.ui-step-form__panel--in')).toBeNull();
  unmount();
  render(<Busy />);
  expect(screen.getByRole('button', { name: 'Create' })).toHaveAttribute('aria-busy', 'true');
  cleanup();
  render(<KitWordsProvider words={{ stepPosition: (step, count) => `${count} шага, шаг ${step}`, back: 'Назад' }}><Host step="two" /></KitWordsProvider>);
  expect(position()).toBe('2 шага, шаг 2');
  expect(screen.getByRole('button', { name: 'Назад' })).toBeInTheDocument();
});
