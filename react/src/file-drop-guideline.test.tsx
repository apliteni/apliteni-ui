// The File drop guideline page: one switch above the on-drag pair sets both pictures, and the
// Do target names what its panel takes (#877, rev_410ee3d67d2b/d13). JSDOM lays nothing out,
// so where the target lands is stories/guideline-specimens.test.js's question.
import { fireEvent, render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { FileDrop } from '../../stories/guidelines/FileDrop.stories';

describe('the File drop guideline page', () => {
  const rule = () => {
    const found = render(FileDrop.render!({}, {} as never)).container.querySelector('[data-rule="on-drag"]');
    expect(found, 'no rule "on-drag": the gate is checking nothing').toBeTruthy();
    return found as HTMLElement;
  };
  const targets = (el: HTMLElement) => ['do', 'dont'].map(kind =>
    el.querySelector(`[data-specimen="${kind}"] .ui-drop__target`)?.textContent ?? null);

  it('opens with a file over the target, and the Do target names the statement', () => {
    const el = rule();
    const choice = el.querySelector('.gc-above [role="radiogroup"][aria-label="Drop state"]');
    expect([...choice!.querySelectorAll('button')].map(b => [b.textContent, b.getAttribute('aria-checked')]))
      .toEqual([['File over target', 'true'], ['No file', 'false']]);
    expect(targets(el)).toEqual(['Drop statement here', 'Drop to upload']);
  });

  it('paints no target in either picture while no file is over the page', () => {
    const el = rule();
    const button = (name: string) => [...el.querySelectorAll('.gc-above button')].find(b => b.textContent === name)!;
    fireEvent.click(button('No file'));
    expect(targets(el)).toEqual([null, null]);
    expect(el.querySelectorAll('.ui-drop .gf-rows__row').length, 'the panels stay').toBeGreaterThan(0);
    fireEvent.click(button('File over target'));
    expect(targets(el)).toEqual(['Drop statement here', 'Drop to upload']);
  });
});
