// The Microcopy guideline page: each specimen prints the name a screen reader says under its
// control, and the good switch and the Dismiss button answer a press. Split from
// guidelines.test.tsx, which is at its line cap. JSDOM lays nothing out.
import { fireEvent, render, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Microcopy } from '../../stories/guidelines/Microcopy.stories';

describe('the Microcopy guideline page', () => {
  // Each specimen prints the name a screen reader says. The printed name must be the
  // control's computed name, in every state the reader can reach.
  const cell = (rule: string, kind: string) => {
    const found = render(Microcopy.render!({}, {} as never)).container.querySelector(`[data-rule="${rule}"] [data-specimen="${kind}"]`);
    expect(found, `no ${kind} in rule "${rule}": the gate is checking nothing`).toBeTruthy();
    return found as HTMLElement;
  };
  const printed = (el: HTMLElement) => el.querySelector('.gm-name dd')!.textContent;
  it('prints the name each control has', () => {
    for (const [rule, kind] of [['state-not-destination', 'do'], ['state-not-destination', 'dont'], ['never-nameless', 'do']]) {
      const el = cell(rule, kind);
      const control = el.querySelector<HTMLElement>('input, button')!;
      expect(control, `${rule} ${kind}`).toHaveAccessibleName(printed(el)!);
    }
  });
  // The Don't pictures a button with no name. Its readout says so, and its own name says it
  // is an example, so no control on the page is nameless (#877, rev_410ee3d67d2b/d19).
  it('prints no name for the pictured nameless button, and names it as an example', () => {
    const el = cell('never-nameless', 'dont');
    expect(printed(el)).toBe('None in the example');
    expect(el.querySelector('button')).toHaveAccessibleName('Unnamed button example');
  });
  it('renames the good switch when the reader presses it', () => {
    const el = cell('state-not-destination', 'do');
    const input = el.querySelector('input')!;
    fireEvent.click(input);
    expect(input).not.toBeChecked();
    expect(input).toHaveAccessibleName('In-app notifications, off');
    expect(printed(el)).toBe('In-app notifications, off');
  });
  it('answers the Dismiss press in the notice and keeps the button', () => {
    const el = cell('never-nameless', 'do');
    const button = el.querySelector('button')!;
    fireEvent.click(button);
    expect(el.querySelector('.lab')).toHaveTextContent('Notice dismissed');
    expect(button).toBeInTheDocument();
    expect(button).toHaveAccessibleName('Dismiss');
  });
  it('names the payment removal in the recommended dialog body', () => {
    const dialog = within(cell('dialog-body-acts', 'do')).getByRole('group', { name: 'Delete the invoice?' });
    expect(dialog.querySelector('.rx-modal__body')).toHaveTextContent(/removes the invoice and every payment in it/);
  });
});
