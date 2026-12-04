// The Spacing guideline page and the page insets of every guideline page (#877).
//
// Weaken the rule and confirm that its test fails: a Don't with other words, or a page
// padding off the kit steps, fails here.
//
// Limits: JSDOM lays nothing out, so the gaps themselves are the screenshots' question,
// recorded on the pull request. This file holds the content and the sheet they depend on.
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Spacing } from '../../stories/guidelines/Spacing.stories';
import { GROUND_CSS, SPEC_CSS } from '../../stories/guidelines/_layout.js';

// The words an element shows, without its sheets.
const prose = (root: Element) => {
  const copy = root.cloneNode(true) as Element;
  copy.querySelectorAll('style').forEach(el => el.remove());
  return (copy.textContent ?? '').replace(/\s+/g, ' ').trim();
};

/* The Spacing pairs compare one thing: the space. So the Do and the Don't of each rule show
 * the same parts and the same words. */
describe('guideline pages in React: Spacing', () => {
  const parts = (cell: Element) => [...cell.querySelectorAll('.gl-stage *')]
    .filter(el => /^(H3|P|TABLE|FIELDSET)$/.test(el.tagName) || el.classList.contains('ui-seg'))
    .map(el => `${el.tagName}:${prose(el)}`);
  it('shows the same parts and words in the Do and the Don\'t of each rule', () => {
    const page = render(Spacing.render({}, {})).container;
    const rules = [...page.querySelectorAll('[data-rule]')];
    expect(rules.map(rule => rule.getAttribute('data-rule'))).toEqual(['two-gaps', 'flat-gap', 'two-gaps-phone', 'title', 'text-edge', 'box-edge']);
    for (const rule of rules) {
      const [doCell, dontCell] = [...rule.querySelectorAll('[data-specimen]')];
      expect(parts(doCell).length, rule.getAttribute('data-rule')!).toBeGreaterThan(0);
      expect(parts(dontCell), rule.getAttribute('data-rule')!).toEqual(parts(doCell));
    }
  });
});

// A table on a stage takes the stage's ground and the chip hand-off a card gives it, so a dark
// table is not the page's darker box on the stage (#877). The paint is the screenshots' question.
describe('guideline pages in React: a table on a stage', () => {
  it('the stage gives its tables the stage ground', () => {
    const page = render(Spacing.render({}, {})).container;
    expect(page.querySelectorAll('.gl-stage .ui-table').length, 'no table on a stage: the check reads nothing').toBeGreaterThan(0);
    expect(SPEC_CSS).toMatch(/\.gl-stage \{ --table-bg: var\(--surface\); --table-code-bg: var\(--code-chip-surface\); \}/);
  });
});

// The page insets are kit steps: 40px around the page, and the shell's 16px phone inset
// below the 720px step.
describe('guideline pages in React: the page insets', () => {
  it('the ground sheet insets the page by kit steps, and by the phone inset below 720px', () => {
    expect(GROUND_CSS).toMatch(/\.gl-page\s*\{[^}]*padding:\s*var\(--space-10\)/);
    expect(GROUND_CSS).toMatch(/@media \(max-width: 720px\) \{ \.gl-page \{ padding: var\(--space-6\) var\(--space-4\); \} \}/);
  });
});
