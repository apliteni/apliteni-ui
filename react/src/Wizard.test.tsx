import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { useState } from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import userEvent from '@testing-library/user-event';
import { composeStories } from '@storybook/react';
import { Wizard, WizardCheck, type WizardFinal, type WizardStep } from './Wizard';
import * as stories from './Wizard.stories';
import { icon } from '@apliteni/apliteni-ui';
// @ts-expect-error -- untyped JS module, shared across the contrast gates.
import { AA_LARGE, AA_TEXT, colourOf, ratio, tokensFor } from '../../stories/lib/contrast.js';

// Limits: JSDOM has no layout, so this reads the roles, names, states, focus and the
// stylesheet's text. How the marks look is the story's and the contrast walk's to show.
afterEach(cleanup);

const steps = (states: WizardStep['state'][]): WizardStep[] => ['Sources', 'Rows', 'Documents'].map((label, i) =>
  ({ id: label.toLowerCase(), label, state: states[i], content: <p>{label} text</p> }));
const final = (over: Partial<WizardFinal> = {}): WizardFinal =>
  ({ label: 'Finish', action: 'Close month', onAction: () => {}, reason: 'Complete all three checks first.', ...over });
const rows = () => within(screen.getByRole('list', { name: 'Month checks' })).getAllByRole('button', { name: /, step \d+ of \d+$/ });

// The name starts with the visible words, so a voice command that says them reaches the
// step (axe's label-content-name-mismatch).
it('names each step by its words, its state and its place, in an ordered list', () => {
  render(<Wizard label="Month checks" steps={[...steps(['done', 'blocked', 'todo']), { id: 'bank', label: 'Bank', state: 'waiting' }]} final={final()} />);
  expect(screen.getByRole('list', { name: 'Month checks' }).tagName).toBe('OL');
  expect(rows().map(row => row.getAttribute('aria-label'))).toEqual([
    '1. Sources, Done, step 1 of 5', '2. Rows, Blocked, step 2 of 5', '3. Documents, To do, step 3 of 5',
    '4. Bank, Waiting for provider, step 4 of 5', '5. Finish, To do, step 5 of 5']);
  // The state word stays hidden in the name for a screen reader, and the mark says the state.
  expect(rows().map(row => row.querySelector('.ui-sr')?.textContent)).toEqual(['Done', 'Blocked', 'To do', 'Waiting for provider', 'To do']);
  expect(rows().map(row => row.querySelector('.ui-wizard__mark')?.className.split('--')[1])).toEqual(['done', 'blocked', 'todo', 'waiting', 'todo']);
  const clock = document.createElement('template');
  clock.innerHTML = icon('clock');
  expect(rows()[3].querySelector('.ui-wizard__mark svg')?.outerHTML).toBe(clock.innerHTML);
});

it('marks only the step to work on as the current step', () => {
  const { rerender } = render(<Wizard label="Month checks" steps={steps(['done', 'current', 'todo'])} final={final()} />);
  expect(rows().map(row => row.getAttribute('aria-current'))).toEqual([null, 'step', null, null]);
  rerender(<Wizard label="Month checks" steps={steps(['done', 'waiting', 'todo'])} final={final()} />);
  expect(rows().map(row => row.getAttribute('aria-current'))).toEqual([null, 'step', null, null]);
  expect(rows().map(row => row.getAttribute('aria-expanded'))).toEqual(['false', 'true', 'false', 'false']);
  expect(screen.queryByRole('button', { name: 'Close month' })).toBeNull();
});

it('opens a blocked step before a waiting step, because the reader can act on it', () => {
  const { rerender } = render(<Wizard label="Month checks" steps={steps(['current', 'todo', 'todo'])} final={final()} focusAfterAction />);
  rows()[0].focus();
  rerender(<Wizard label="Month checks" steps={steps(['done', 'waiting', 'blocked'])} final={final()} focusAfterAction />);
  expect(rows().map(row => row.getAttribute('aria-expanded'))).toEqual(['false', 'false', 'true', 'false']);
  expect(rows().map(row => row.getAttribute('aria-current'))).toEqual([null, null, 'step', null]);
  expect(rows()[2]).toHaveFocus();
});

it('opens one step, the step to work on, and a press opens another', () => {
  render(<Wizard label="Month checks" steps={steps(['done', 'current', 'todo'])} final={final()} />);
  expect(rows().map(row => row.getAttribute('aria-expanded'))).toEqual(['false', 'true', 'false', 'false']);
  expect(screen.getByRole('region', { name: /Rows/ })).toHaveTextContent('Rows text');
  fireEvent.click(rows()[0]);
  expect(rows().map(row => row.getAttribute('aria-expanded'))).toEqual(['true', 'false', 'false', 'false']);
  expect(screen.getByText('Rows text').closest('[role="region"]')).not.toBeVisible();
  expect(screen.getByText('Sources text')).toBeVisible();
});

it('keeps the final action off and says why until every earlier step is done', () => {
  const onAction = vi.fn();
  const { rerender } = render(<Wizard label="Month checks" open="final" steps={steps(['done', 'done', 'blocked'])} final={final({ onAction })} />);
  const off = screen.getByRole('button', { name: 'Close month' });
  expect(off).toBeDisabled();
  expect(off).toHaveAccessibleDescription('Complete all three checks first.');
  expect(rows()[3]).toHaveAttribute('aria-label', '4. Finish, To do, step 4 of 4');
  rerender(<Wizard label="Month checks" open="final" steps={steps(['done', 'done', 'done'])} final={final({ onAction })} />);
  const on = screen.getByRole('button', { name: 'Close month' });
  expect(on).toBeEnabled();
  expect(on).toHaveClass('ui-btn--primary');
  expect(screen.queryByText('Complete all three checks first.')).toBeNull();
  expect(rows()[3]).toHaveAttribute('aria-current', 'step');
  fireEvent.click(on);
  expect(onAction).toHaveBeenCalledTimes(1);
  rerender(<Wizard label="Month checks" open="final" steps={steps(['done', 'done', 'done'])} final={final({ onAction, done: true, content: <p role="status">October is closed.</p> })} />);
  expect(screen.queryByRole('button', { name: 'Close month' })).toBeNull();
  expect(rows()[3]).toHaveAttribute('aria-label', '4. Finish, Done, step 4 of 4');
  expect(screen.getByRole('status')).toHaveTextContent('October is closed.');
});

it('shows the final action busy, blocks a press, and works again when busy is false', () => {
  const onAction = vi.fn();
  const { rerender } = render(<Wizard label="Month checks" steps={steps(['done', 'done', 'done'])} final={final({ onAction, busy: true })} />);
  const busy = screen.getByRole('button', { name: 'Close month' });
  expect(busy).toHaveAttribute('aria-busy', 'true');
  expect(busy).toHaveAttribute('aria-disabled', 'true');
  expect(busy.querySelectorAll('.ui-btn__dots i')).toHaveLength(3);
  fireEvent.click(busy);
  expect(onAction).not.toHaveBeenCalled();
  rerender(<Wizard label="Month checks" steps={steps(['done', 'done', 'done'])} final={final({ onAction, busy: false })} />);
  const ready = screen.getByRole('button', { name: 'Close month' });
  expect(ready).not.toHaveAttribute('aria-busy');
  expect(ready).not.toHaveAttribute('aria-disabled');
  fireEvent.click(ready);
  expect(onAction).toHaveBeenCalledTimes(1);
});

it('with no steps before it, the final step is the step to work on', () => {
  render(<Wizard label="Month checks" steps={[]} final={final()} />);
  expect(rows()).toHaveLength(1);
  expect(rows()[0]).toHaveAttribute('aria-label', '1. Finish, Current, step 1 of 1');
  expect(screen.getByRole('button', { name: 'Close month' })).toBeEnabled();
});

it('moves focus with Up, Down, Home and End, and wraps at the ends', () => {
  render(<Wizard label="Month checks" steps={steps(['current', 'todo', 'todo'])} final={final()} />);
  rows()[0].focus();
  const press = (key: string) => fireEvent.keyDown(document.activeElement!, { key });
  press('ArrowDown'); expect(rows()[1]).toHaveFocus();
  press('End'); expect(rows()[3]).toHaveFocus();
  press('ArrowDown'); expect(rows()[0]).toHaveFocus();
  press('ArrowUp'); expect(rows()[3]).toHaveFocus();
  press('Home'); expect(rows()[0]).toHaveFocus();
  // A move does not open a step: Enter or Space presses the button.
  expect(rows()[0]).toHaveAttribute('aria-expanded', 'true');
});

it('opens and focuses the next step when the step to work on moves on and the app asks', () => {
  const { rerender } = render(<Wizard label="Month checks" steps={steps(['current', 'todo', 'todo'])} final={final()} focusAfterAction />);
  rows()[0].focus();
  rerender(<Wizard label="Month checks" steps={steps(['done', 'current', 'todo'])} final={final()} focusAfterAction />);
  expect(rows()[1]).toHaveAttribute('aria-expanded', 'true');
  expect(rows()[1]).toHaveFocus();
});

it('opens the next step and leaves the focus alone when the step to work on moves on by default', () => {
  const { rerender } = render(<Wizard label="Month checks" steps={steps(['current', 'todo', 'todo'])} final={final()} />);
  rows()[0].focus();
  rerender(<Wizard label="Month checks" steps={steps(['done', 'current', 'todo'])} final={final()} />);
  expect(rows()[1]).toHaveAttribute('aria-expanded', 'true');
  expect(rows()[1]).not.toHaveFocus();
});

it('leaves the body focus alone when a background step update changes the target by default', () => {
  const { rerender } = render(<Wizard label="Month checks" steps={steps(['current', 'todo', 'todo'])} final={final()} />);
  // Nothing in the wizard was ever focused: the page body holds the focus.
  rerender(<Wizard label="Month checks" steps={steps(['done', 'current', 'todo'])} final={final()} />);
  expect(rows()[1]).toHaveAttribute('aria-expanded', 'true');
  expect(rows()[1]).not.toHaveFocus();
  expect(document.body).toHaveFocus();
});

it('moves the focus to the open step when the final action takes the focus away by default', () => {
  const { rerender } = render(<Wizard label="Month checks" steps={steps(['done', 'done', 'done'])} final={final()} />);
  screen.getByRole('button', { name: 'Close month' }).focus();
  rerender(<Wizard label="Month checks" steps={steps(['done', 'done', 'done'])} final={final({ done: true })} />);
  expect(screen.queryByRole('button', { name: 'Close month' })).toBeNull();
  expect(rows()[3]).toHaveFocus();
});

it('leaves focus where it is when the reader works outside the wizard', () => {
  const { rerender } = render(<><button type="button">Elsewhere</button>
    <Wizard label="Month checks" steps={steps(['current', 'todo', 'todo'])} final={final()} /></>);
  screen.getByRole('button', { name: 'Elsewhere' }).focus();
  rerender(<><button type="button">Elsewhere</button>
    <Wizard label="Month checks" steps={steps(['done', 'current', 'todo'])} final={final()} /></>);
  expect(rows()[1]).toHaveAttribute('aria-expanded', 'true');
  expect(screen.getByRole('button', { name: 'Elsewhere' })).toHaveFocus();
});

it('follows the open step it is given and reports a press', () => {
  const onOpenChange = vi.fn();
  render(<Wizard label="Month checks" steps={steps(['done', 'current', 'todo'])} final={final()} open="sources" onOpenChange={onOpenChange} />);
  expect(rows()[0]).toHaveAttribute('aria-expanded', 'true');
  fireEvent.click(rows()[2]);
  expect(onOpenChange).toHaveBeenCalledWith('documents');
  expect(rows()[0]).toHaveAttribute('aria-expanded', 'true');
});

it('in a row, names each step by its state with no visible word, and marks the open step current', () => {
  const Row = ({ open }: { open: string }) => <Wizard label="Month checks" form="row" open={open}
    steps={steps(['done', 'current', 'blocked'])} final={final({ content: <p>Check text</p> })} />;
  const { rerender } = render(<Row open="rows" />);
  const current = () => rows().filter(row => row.getAttribute('aria-current') === 'step').map(row => row.getAttribute('aria-label'));
  const expanded = () => rows().filter(row => row.getAttribute('aria-expanded') === 'true').map(row => row.getAttribute('aria-label'));
  expect(rows().map(row => row.getAttribute('aria-label'))).toEqual([
    '1. Sources, Done, step 1 of 4', '2. Rows, Current, step 2 of 4', '3. Documents, Blocked, step 3 of 4', '4. Finish, To do, step 4 of 4']);
  expect(rows().map(row => row.querySelector('.ui-wizard__name')?.textContent)).toEqual(['Sources', 'Rows', 'Documents', 'Finish']);
  expect(rows().every(row => row.querySelector('.ui-sr') && !row.querySelector('.ui-wizard__state'))).toBe(true);
  rerender(<Row open="final" />);
  expect(current()).toEqual(['4. Finish, Current, step 4 of 4']);
  expect(expanded()).toEqual(current());
  expect(rows()[1]).toHaveAttribute('aria-label', '2. Rows, To do, step 2 of 4');
  expect(screen.getByText('Check text')).toBeVisible();
  expect(screen.getByRole('button', { name: 'Close month' })).toBeDisabled();
  rerender(<Row open="sources" />);
  expect(current()).toEqual(['1. Sources, Current, step 1 of 4']);
  expect(expanded()).toEqual(current());
  expect(screen.queryByRole('button', { name: 'Close month' })).toBeNull();
  rerender(<Row open="documents" />);
  expect(current()).toEqual(['3. Documents, Blocked, step 3 of 4']);
  expect(expanded()).toEqual(current());
});

it('in a row, moves focus with Left, Right, Home and End', () => {
  render(<Wizard label="Month checks" form="row" steps={steps(['current', 'todo', 'todo'])} final={final()} />);
  rows()[0].focus();
  const press = (key: string) => fireEvent.keyDown(document.activeElement!, { key });
  press('ArrowRight'); expect(rows()[1]).toHaveFocus();
  press('ArrowLeft'); press('ArrowLeft'); expect(rows()[3]).toHaveFocus();
  press('Home'); expect(rows()[0]).toHaveFocus();
});

it('in a rail, shows one pane with the open step, the hidden state word and the final action', () => {
  const { rerender } = render(<Wizard label="Month checks" form="rail" steps={steps(['done', 'done', 'done'])} final={final({ content: <p>Check text</p> })} />);
  const list = screen.getByRole('list', { name: 'Month checks' });
  expect(list.tagName).toBe('OL');
  expect(list).toHaveClass('ui-wizard--rail');
  expect(within(list).getAllByRole('button')).toHaveLength(4);
  expect(rows().map(row => row.querySelector('.ui-sr')?.textContent)).toEqual(['Done', 'Done', 'Done', 'Current']);
  expect(rows().every(row => row.querySelector('.ui-wizard__name') && !row.querySelector('.ui-wizard__state'))).toBe(true);
  const pane = screen.getByRole('region', { name: /Finish/ });
  expect(screen.getAllByRole('region')).toHaveLength(1);
  expect(pane).toHaveTextContent('Check text');
  expect(within(pane).getByRole('button', { name: 'Close month' })).toBeEnabled();
  rerender(<Wizard label="Month checks" form="rail" steps={steps(['done', 'current', 'todo'])} final={final()} />);
  expect(screen.getByRole('region', { name: /Rows/ })).toHaveTextContent('Rows text');
  expect(screen.queryByRole('button', { name: 'Close month' })).toBeNull();
});

it('in a rail, Tab moves from the steps to the pane, and Up, Down, Home and End move between steps', async () => {
  const user = userEvent.setup();
  render(<Wizard label="Month checks" form="rail" steps={steps(['done', 'done', 'done'])} final={final({ content: <p>Check text</p> })} />);
  rows()[0].focus();
  const press = (key: string) => fireEvent.keyDown(document.activeElement!, { key });
  press('ArrowDown'); expect(rows()[1]).toHaveFocus();
  press('End'); expect(rows()[3]).toHaveFocus();
  press('Home'); expect(rows()[0]).toHaveFocus();
  rows()[3].focus();
  await user.tab();
  expect(screen.getByRole('button', { name: 'Close month' })).toHaveFocus();
});

it('in a rail, the final action busy blocks a press', () => {
  const onAction = vi.fn();
  const { rerender } = render(<Wizard label="Month checks" form="rail" steps={steps(['done', 'done', 'done'])} final={final({ onAction, busy: true })} />);
  const busy = screen.getByRole('button', { name: 'Close month' });
  expect(busy).toHaveAttribute('aria-busy', 'true');
  expect(busy).toHaveAttribute('aria-disabled', 'true');
  fireEvent.click(busy);
  expect(onAction).not.toHaveBeenCalled();
  rerender(<Wizard label="Month checks" form="rail" steps={steps(['done', 'done', 'done'])} final={final({ onAction, busy: false })} />);
  fireEvent.click(screen.getByRole('button', { name: 'Close month' }));
  expect(onAction).toHaveBeenCalledTimes(1);
});

it('in a rail, an open earlier step keeps its own mark and the step to work on stays current', () => {
  render(<Wizard label="Month checks" form="rail" steps={steps(['done', 'done', 'done'])} final={final()} />);
  fireEvent.click(rows()[0]);
  expect(rows().map(row => row.querySelector('.ui-sr')?.textContent)).toEqual(['Done', 'Done', 'Done', 'Current']);
  expect(rows().map(row => row.getAttribute('aria-current'))).toEqual([null, null, null, 'step']);
  expect(rows()[0]).toHaveAttribute('aria-expanded', 'true');
  expect(screen.getByRole('region', { name: /Sources/ })).toHaveTextContent('Sources text');
  expect(screen.queryByRole('button', { name: 'Close month' })).toBeNull();
});

it('in a rail, the final action that goes away moves the focus to the open step', () => {
  const { rerender } = render(<Wizard label="Month checks" form="rail" steps={steps(['done', 'done', 'done'])} final={final()} />);
  screen.getByRole('button', { name: 'Close month' }).focus();
  rerender(<Wizard label="Month checks" form="rail" steps={steps(['done', 'done', 'done'])} final={final({ done: true })} />);
  expect(screen.queryByRole('button', { name: 'Close month' })).toBeNull();
  expect(rows()[3]).toHaveFocus();
});

it('in a rail, an Edit that replaces the pane moves the focus to the open step', () => {
  const Check = () => {
    const [open, setOpen] = useState('final');
    return <Wizard label="Month checks" form="rail" open={open} onOpenChange={setOpen} steps={steps(['done', 'done', 'done'])}
      final={final({ content: <WizardCheck groups={[
        { name: 'Business', facts: [{ label: 'Legal name', value: 'Cedar Tools Ltd' }], onEdit: () => setOpen('sources') },
      ]} /> })} />;
  };
  render(<Check />);
  const edit = screen.getByRole('button', { name: 'Edit Business' });
  edit.focus();
  fireEvent.click(edit);
  expect(rows()[0]).toHaveAttribute('aria-expanded', 'true');
  expect(rows()[0]).toHaveFocus();
});

it('in a rail, Continue stands beside the fields and moves the focus to the next step head', () => {
  const { RailPlanOpen } = composeStories(stories);
  render(<RailPlanOpen />);
  const next = screen.getByRole('button', { name: 'Continue' });
  expect(next.parentElement).toHaveClass('ui-wizard__pane');
  next.focus();
  fireEvent.click(next);
  expect(screen.getByRole('button', { name: /^3\. Budget, Current, step 3 of 4$/ })).toHaveFocus();
});

it('in a rail, the pane has a hidden h2 and the check group headings are h3', () => {
  render(<Wizard label="Month checks" form="rail" steps={steps(['done', 'done', 'done'])} final={final({ content: <WizardCheck groups={[
    { name: 'Business', facts: [{ label: 'Legal name', value: 'Cedar Tools Ltd' }], onEdit: () => {} },
  ]} /> })} />);
  const pane = screen.getByRole('region', { name: /Finish/ });
  expect(within(pane).getByRole('heading', { level: 2, name: 'Finish' })).toHaveClass('ui-sr');
  expect(within(pane).getByRole('heading', { level: 3, name: 'Business' })).toBeTruthy();
});

it('WizardCheck takes a heading level and defaults to h3', () => {
  const { rerender } = render(<WizardCheck groups={[{ name: 'Business', facts: [], onEdit: () => {} }]} />);
  expect(screen.getByRole('heading', { level: 3, name: 'Business' })).toBeTruthy();
  rerender(<WizardCheck level={2} groups={[{ name: 'Business', facts: [], onEdit: () => {} }]} />);
  expect(screen.getByRole('heading', { level: 2, name: 'Business' })).toBeTruthy();
});

it('names each Edit of the final check by its group, opens that step and puts the focus on it', () => {
  const Check = () => {
    const [open, setOpen] = useState('final');
    return <Wizard label="Month checks" form="row" open={open} onOpenChange={setOpen} focusAfterAction steps={steps(['done', 'done', 'done'])}
      final={final({ content: <WizardCheck groups={[
        { name: 'Business', facts: [{ label: 'Legal name', value: 'Cedar Tools Ltd' }], onEdit: () => setOpen('sources') },
        { name: 'Bank account', facts: [{ label: 'Bank', value: 'Quillfield Bank' }, { label: 'Account number' }], onEdit: () => setOpen('rows') },
      ]} /> })} />;
  };
  render(<Check />);
  expect(screen.getAllByRole('button', { name: /^Edit / }).map(edit => edit.textContent)).toEqual(['Edit', 'Edit']);
  expect(screen.getByRole('region', { name: 'Bank account' })).toHaveTextContent('BankQuillfield BankAccount number—');
  const edit = screen.getByRole('button', { name: 'Edit Business' });
  expect(edit).toHaveClass('ui-btn--link');
  expect(edit.querySelector('svg')).toBeNull();
  edit.focus();
  fireEvent.click(edit);
  expect(rows()[0]).toHaveAttribute('aria-current', 'step');
  expect(rows()[0]).toHaveFocus();
  expect(screen.getByRole('button', { name: 'Edit Bank account', hidden: true })).not.toBeVisible();
});

const css = readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'Wizard.css'), 'utf8');

// Limits: the stylesheet's values, not painted pixels. The ground is the open step's
// tint, and the inks are the step's words and the marks that can stand on it.
it('keeps the open step\'s words and marks legible on its tint, in both themes and every accent', () => {
  const ground = /\.ui-wizard \.ui-wizard__step\.is-active \{[^}]*background: ([^;]+);/.exec(css)?.[1];
  expect(ground).toBe('color-mix(in srgb, var(--accent) 14%, var(--surface))');
  const accents = ['default', ...new Set([...readFileSync(join(dirname(fileURLToPath(import.meta.url)), '../../src/tokens/accents.css'), 'utf8')
    .matchAll(/\[data-accent="([\w-]+)"\]/g)].map(m => m[1]))];
  expect(accents.length).toBeGreaterThanOrEqual(4);
  const low: string[] = [];
  for (const theme of ['light', 'dark']) for (const accent of accents) {
    const vars = tokensFor(theme, accent);
    const behind = colourOf(ground!, vars);
    for (const [ink, floor] of [['--text', AA_TEXT], ['--strong', AA_TEXT], ['--muted', AA_LARGE], ['--accent', AA_LARGE], ['--signal-solid-danger', AA_LARGE]] as const) {
      const r = ratio(colourOf(`var(${ink})`, vars), behind);
      if (!(r >= floor)) low.push(`${theme}/${accent} ${ink} ${r.toFixed(2)}:1`);
    }
  }
  expect(low).toEqual([]);
});

it('strokes the status marks at 1.5 CSS px or wider', () => {
  const px = (state: string) => {
    const m = css.match(new RegExp(`\\.ui-wizard__mark--${state} svg \\{ width: var\\(--space-(\\d+)\\);[^}]*stroke-width: ([\\d.]+);`))!;
    return Number(m[2]) * Number(m[1]) * 4 / 24;
  };
  expect(px('done')).toBeGreaterThanOrEqual(1.5);
  expect(px('blocked')).toBeGreaterThanOrEqual(1.5);
  expect(px('waiting')).toBeGreaterThanOrEqual(1.5);
  for (const state of ['waiting', 'blocked']) {
    expect(css).toMatch(new RegExp(`\\.ui-wizard__mark--${state} svg \\{ width: var\\(--space-5\\);[^}]*margin: calc\\(\\(var\\(--space-4\\) - var\\(--space-5\\)\\) / 2\\);`));
  }
  expect(css).toMatch(/\.ui-wizard__mark--todo \{ border: 1\.5px solid/);
  expect(css).toMatch(/\.ui-wizard__mark--current \{ border: 1\.5px solid/);
});

it('in the FinalCheck story, a keyboard Edit for each group puts the focus on that group\'s step', async () => {
  const user = userEvent.setup();
  const { FinalCheck } = composeStories(stories);
  render(<FinalCheck />);
  for (const [index, name] of ['Business', 'Bank account', 'Schedule'].entries()) {
    screen.getByRole('button', { name: `Edit ${name}` }).focus();
    await user.keyboard('{Enter}');
    const step = screen.getByRole('button', { name: new RegExp(`^${index + 1}\\. ${name}, `) });
    expect(step).toHaveAttribute('aria-expanded', 'true');
    expect(step).toHaveFocus();
    screen.getByRole('button', { name: /^4\. Check, / }).focus();
    await user.keyboard('{Enter}');
  }
});
