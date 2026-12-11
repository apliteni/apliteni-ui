// A dropdown row's status word: plain text in the row's ink, no chip fill, no edge and no
// tone class. #1061 replaced the status chip with a plain word in the band design, so the
// tone field a caller still passes is ignored and every word draws the same.
//
// Subjects: every React Dropdown story, plus one fixture that draws every former tone,
// because the stories alone would not draw them all. Measured through the source cascade in
// JSDOM: no layout, no browser pseudo-class, no anti-aliased pixel.
import { cleanup, render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { Dropdown } from './Dropdown';
import * as stories from './Dropdown.stories';
// @ts-expect-error -- shared, independently tested vanilla contrast arithmetic.
import { kitCssFor, rgbOf, substitute } from '../../stories/lib/contrast.js';

afterEach(() => { cleanup(); document.querySelector('style[data-badge-test]')?.remove(); });

type Story = { render?: (args: unknown, ctx: unknown) => ReactElement };
const SUBJECTS: [string, () => ReactElement][] = [
  ...Object.entries(stories as Record<string, Story>)
    .filter(([name, story]) => name !== 'default' && typeof story?.render === 'function')
    .map(([name, story]) => [name, () => { const Story = () => story.render!({}, {}); return <Story />; }] as [string, () => ReactElement]),
  ['every former tone', () => <Dropdown defaultOpen ariaLabel="Channels" items={[
    { label: 'In-app', value: 'app', badge: { text: 'On', tone: 'live' }, selected: true },
    { label: 'Email', value: 'mail', badge: { text: 'Off', tone: 'state' } },
    { label: 'Webhook', value: 'hook', badge: { text: 'Beta', tone: 'accent' } },
    { label: 'Digest', value: 'digest', badge: 'Archive' },
    { label: 'Slack', value: 'slack', badge: 'New' },
  ]} />],
  // A muted row draws its word in the badge slot, as plain text (#1061).
  ['a muted row', () => <Dropdown defaultOpen ariaLabel="Unit" items={[
    { label: 'Cedar Studio', value: 'cedar', muted: 'Archived' },
    { label: 'Birch Studio', value: 'birch' },
  ]} />],
];

function sheet(theme: string) {
  const style = document.createElement('style');
  style.dataset.badgeTest = '';
  style.textContent = kitCssFor(theme).css;
  document.head.appendChild(style);
  document.documentElement.setAttribute('data-theme', theme);
}

describe('a dropdown status word is plain text', () => {
  it('finds the React Dropdown stories', () => {
    expect(SUBJECTS.length, 'the stories and the fixtures').toBeGreaterThan(5);
  });

  for (const [name, build] of SUBJECTS) {
    // Mount the story once and check both themes on the one tree: the theme is
    // a data-theme attribute and a sheet swap, never a different render.
    it(`${name}`, () => {
      const { container } = render(build());
      for (const theme of ['light', 'dark']) {
        document.querySelector('style[data-badge-test]')?.remove();
        sheet(theme);
        const { vars } = kitCssFor(theme);
        const bodyInk = rgbOf(substitute(vars.get('--text'), vars));
        const selectedInk = rgbOf(substitute(vars.get('--selected-ink'), vars));
        for (const word of container.querySelectorAll('.ui-dropdown__badge')) {
          expect(word.className, `${name}: no tone class`).toBe('ui-dropdown__badge');
          const style = getComputedStyle(word);
          expect(style.backgroundColor, `${name}: no chip fill`).toBe('rgba(0, 0, 0, 0)');
          expect(style.borderRadius, `${name}: no chip corner`).toBe('0px');
          expect(style.paddingTop, `${name}: no chip padding`).toBe('0px');
        }
        for (const word of container.querySelectorAll('.ui-dropdown__item:not(.is-selected) .ui-dropdown__badge')) {
          expect(getComputedStyle(word).color, `${name}: body ink at rest`).toBe(bodyInk);
        }
        // On the chosen row the status word and the description take the selected ink.
        for (const row of container.querySelectorAll('.ui-dropdown__item.is-selected')) {
          for (const el of row.querySelectorAll('.ui-dropdown__badge, .ui-dropdown__desc')) {
            expect(getComputedStyle(el).color, `${name}: the chosen status and description take the selected ink`).toBe(selectedInk);
          }
        }
      }
    });
  }
});
