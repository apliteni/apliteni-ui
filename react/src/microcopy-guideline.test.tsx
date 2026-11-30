// The Microcopy guideline page: each specimen prints the name a screen reader says under its
// control, and the good switch and the Dismiss button answer a press. Split from
// guidelines.test.tsx, which is at its line cap. JSDOM lays nothing out, so where a specimen
// lands is stories/guideline-specimens.test.js's question.
import { fireEvent, render } from '@testing-library/react';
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
    for (const rule of ['state-not-destination', 'never-nameless']) for (const kind of ['do', 'dont']) {
      const el = cell(rule, kind);
      const control = el.querySelector<HTMLElement>('input, button')!;
      expect(control, `${rule} ${kind}`).toHaveAccessibleName(printed(el)!);
    }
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
});
