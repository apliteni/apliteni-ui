// The Motion guideline page in React, apart from the other guideline pages so that
// neither file grows past the size limit. Its limits are stated above its block.
import { fireEvent } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { mount, pages, read } from './test/guideline-pages';

/* Each Motion rule draws one live pair: a kit button and the result it changes. Nothing
 * moves on load, and a press moves the Do with the kit's motion and the Don't with the
 * motion the rule forbids (#877). A motion is read from its class and from the page sheet,
 * because JSDOM resolves no custom property and runs no transition.
 * Limits: whether a motion is smooth, and whether the reduced-motion net stops it, is a
 * browser's question; stories/guideline-interactions.test.js measures both in Chromium. */
describe('guideline pages in React: Motion', () => {
  const page = pages.find(p => p.file.endsWith('/Motion.stories.tsx'))!;
  const sides = (root: Element, id: string) => {
    const section = root.querySelector(`[data-rule="${id}"]`);
    expect(section, `no rule "${id}" on the page: the gate is checking nothing`).toBeTruthy();
    const halves = [...section!.querySelectorAll('[data-specimen]')];
    expect(halves.map(h => h.getAttribute('data-specimen'))).toEqual(['do', 'dont']);
    return halves;
  };
  const press = (side: Element) => fireEvent.click(side.querySelector('.gm-demo > button')!);
  const RULES = ['after-load', 'every-change', 'durations', 'hover-at-once', 'easing', 'reduced'];
  it('draws one live pair for each rule, and nothing moves on load', () => {
    const root = mount(page);
    expect([...root.querySelectorAll('[data-rule]')].map(s => s.getAttribute('data-rule'))).toEqual(RULES);
    for (const id of RULES) for (const side of sides(root, id)) {
      expect(side.querySelectorAll('.gm-demo > button.ui-btn'), `${id}: one kit button`).toHaveLength(1);
      expect(side.querySelector('.m-slide-up, .m-fade-in, .ui-crossfade__out, .is-open'), `${id}: a motion on load`).toBeNull();
    }
    expect(root.querySelectorAll('.gl-stage, .gm-film'), 'a still frame is back').toHaveLength(0);
  });
  it('moves the Do with the kit and the Don\'t without it, after a press', () => {
    const root = mount(page);
    const [noticeDo, noticeDont] = sides(root, 'after-load');
    press(noticeDo); press(noticeDont);
    expect(noticeDo.querySelector('.m-slide-up .ui-toast')).toBeTruthy();
    expect(noticeDont.querySelector('.ui-toast')).toBeTruthy();
    expect(noticeDont.querySelector('.m-slide-up')).toBeNull();
    const [countDo, countDont] = sides(root, 'every-change');
    press(countDo); press(countDont);
    expect(countDo.querySelector('.ui-crossfade__out')?.textContent).toBe('3');
    expect(countDo.querySelector('.ui-crossfade__in')?.textContent).toBe('4');
    expect(countDont.querySelector('.ui-crossfade')).toBeNull();
    expect(countDont.textContent).toContain('4 items');
    const [detailsDo, detailsDont] = sides(root, 'durations');
    press(detailsDo);
    expect(detailsDo.querySelector('button')!.getAttribute('aria-expanded')).toBe('true');
    expect(detailsDo.querySelector('.gm-caret--slow')).toBeNull();
    expect(detailsDont.querySelector('.gm-caret--slow')).toBeTruthy();
    const [hoverDo, hoverDont] = sides(root, 'hover-at-once');
    expect(hoverDo.querySelector('.gm-hover-fade')).toBeNull();
    expect(hoverDont.querySelector('.gm-hover-fade')).toBeTruthy();
    const [panelDo, panelDont] = sides(root, 'easing');
    press(panelDo); press(panelDont);
    expect(panelDo.querySelector('.gm-panel.is-open:not(.gm-panel--ease)')).toBeTruthy();
    expect(panelDont.querySelector('.gm-panel.is-open.gm-panel--ease')).toBeTruthy();
    const [stateDo, stateDont] = sides(root, 'reduced');
    press(stateDo); press(stateDont);
    expect(stateDo.textContent).toContain('Enabled');
    expect(stateDo.querySelector('.m-fade-in')).toBeNull();
    expect(stateDont.querySelector('.m-fade-in')?.textContent).toBe('Enabled');
  });
  it('writes each Do motion with kit tokens and each Don\'t with the value its rule forbids', () => {
    const sheet = read('../../stories/guidelines/_motion.js');
    expect(sheet).toMatch(/\.gm-caret \{[^}]*transition: transform var\(--dur-fast\) var\(--ease\)/);
    expect(sheet).toMatch(/\.gm-caret--slow \{ transition-duration: 300ms; \}/);
    expect(sheet).toMatch(/\.gm-hover-fade\.ui-btn \{ transition: background-color var\(--dur-fast\)/);
    expect(sheet).toMatch(/\.gm-panel \{ transition: opacity var\(--dur-med\) var\(--ease\)[^}]*visibility var\(--dur-med\) linear/);
    expect(sheet).toMatch(/\.gm-panel--ease \{ transition-timing-function: ease; \}/);
  });
});
