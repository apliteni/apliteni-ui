// A dropdown row's status chip: the badge's own size, a soft fill told apart from the
// panel without an edge, text that clears 4.5:1, body ink on the accent and neutral
// chips, and the selected ink on the chosen label and on each of its glyphs (#877). #429 moved this from stories/dropdown-state-contrast.test.js, which walked
// the vanilla Dropdown stories, to the React ones.
//
// Subjects: every React Dropdown story, plus one fixture that draws every tone, because
// the stories show no `state` chip and a tone with no subject is a tone nobody measures.
// Measured through the source cascade in JSDOM: no layout, no browser pseudo-class, no
// anti-aliased pixel.
import { cleanup, render, screen } from '@testing-library/react';
import type { ReactElement } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { Dropdown } from './Dropdown';
import { Badge } from './primitives/Badge';
import * as stories from './Dropdown.stories';
// @ts-expect-error -- shared, independently tested vanilla contrast arithmetic.
import { kitCssFor, effectiveBackground, parseColour, ratio, rgbOf, substitute } from '../../stories/lib/contrast.js';

afterEach(() => { cleanup(); document.querySelector('style[data-chip-test]')?.remove(); });

type Story = { render?: (args: unknown, ctx: unknown) => ReactElement };
const SUBJECTS: [string, () => ReactElement][] = [
  ...Object.entries(stories as Record<string, Story>)
    .filter(([name, story]) => name !== 'default' && typeof story?.render === 'function')
    .map(([name, story]) => [name, () => { const Story = () => story.render!({}, {}); return <Story />; }] as [string, () => ReactElement]),
  ['every tone', () => <Dropdown defaultOpen ariaLabel="Channels" items={[
    { label: 'In-app', value: 'app', icon: 'bell', badge: { text: 'On', tone: 'live' }, selected: true },
    { label: 'Email', value: 'mail', badge: { text: 'Off', tone: 'state' } },
    { label: 'Webhook', value: 'hook', badge: { text: 'Beta', tone: 'accent' } },
    { label: 'Digest', value: 'digest', badge: 'Archive' },
    { label: 'Slack', value: 'slack', badge: 'New' },
    // A chosen row that is disabled or destructive keeps its state ink on its glyph. #877
    { label: 'Pager', value: 'pager', icon: 'lock', disabled: true, selected: true },
    { label: 'Delete feed', value: 'feed', icon: 'trash', danger: true, selected: true },
  ]} />],
  // A chosen external link ends with the external-link glyph, which takes the row's ink like
  // the leading glyph. A destructive one keeps its state ink on both. #877
  ['a chosen external link', () => <Dropdown defaultOpen variant="menu" ariaLabel="Help" items={[
    { label: 'Docs', href: 'https://example.com/docs', external: true, icon: 'doc', selected: true },
    { label: 'Leave the beta', href: 'https://example.com/leave', external: true, icon: 'trash', danger: true, selected: true },
  ]} />],
  // A muted row as the row Enter would pick: its chip sits on the search highlight,
  // where --muted read 4.37:1 in light (#852).
  ['a muted row under the search pick', () => <Dropdown defaultOpen ariaLabel="Unit" search items={[
    { label: 'Cedar Studio', value: 'cedar', muted: 'Archived' },
    { label: 'Birch Studio', value: 'birch' },
  ]} />],
];

function sheet(theme: string) {
  const style = document.createElement('style');
  style.dataset.chipTest = '';
  style.textContent = kitCssFor(theme).css;
  document.head.appendChild(style);
  document.documentElement.setAttribute('data-theme', theme);
}

function measureChip(chip: Element) {
  const style = getComputedStyle(chip);
  const ground = effectiveBackground(chip, window);
  // The row's ground, which is the panel's unless the row is filled, as the search pick is.
  const panel = effectiveBackground(chip.parentElement!, window);
  expect(ratio(parseColour(style.color), ground), 'chip text >= 4.5:1').toBeGreaterThanOrEqual(4.5);
  for (const side of ['Top', 'Right', 'Bottom', 'Left'] as const) {
    const visible = !['none', 'hidden', ''].includes(style[`border${side}Style`]);
    expect(!visible || parseFloat(style[`border${side}Width`]) === 0, 'no chip edge').toBe(true);
  }
  const separation = ratio(ground, panel);
  expect(separation >= 1.15 && separation <= 1.35, 'soft fill remains distinguishable without a strong boundary').toBe(true);
  return separation;
}

const separation: Record<string, number> = {};
const measured: Record<string, number> = { light: 0, dark: 0 };

describe('a dropdown chip is a soft badge', () => {
  it('finds the React Dropdown stories', () => {
    expect(SUBJECTS.length, 'the stories and the tone fixture').toBeGreaterThan(5);
  });

  it.each(['RowsAreLinks', 'SearchWithLinkRows'])('%s names the Jump to trigger by its visible words', (name) => {
    render(SUBJECTS.find(([story]) => story === name)![1]());
    expect(screen.getByRole('button')).toHaveAccessibleName('Jump to');
  });

  for (const theme of ['light', 'dark']) {
    for (const [name, build] of SUBJECTS) {
      it(`${name}, ${theme}`, () => {
        sheet(theme);
        const { vars } = kitCssFor(theme);
        const { container } = render(<>{build()}<Badge>Reference</Badge></>);
        const reference = getComputedStyle(container.querySelector('.ui-badge')!);
        for (const chip of container.querySelectorAll('.ui-dropdown__badge:not(.is-live)')) {
          separation[theme] = measureChip(chip);
          measured[theme]++;
        }
        for (const chip of container.querySelectorAll('.ui-dropdown__badge')) {
          const style = getComputedStyle(chip);
          for (const prop of ['fontSize', 'fontWeight', 'borderRadius', 'paddingTop', 'paddingBottom', 'paddingLeft', 'paddingRight'] as const) {
            expect(style[prop], `${name}: standard badge ${prop}`).toBe(reference[prop]);
          }
        }
        const bodyInk = rgbOf(substitute(vars.get('--text'), vars));
        for (const label of container.querySelectorAll('.ui-dropdown__badge.is-accent, .ui-dropdown__badge.is-neutral')) {
          expect(getComputedStyle(label).color, `${name}: body ink outside status and tick`).toBe(bodyInk);
        }
        // The chosen row takes the shared selected pair, so its label and its glyph take the
        // selected ink. A disabled or destructive chosen row keeps its state ink. #877
        const selectedInk = rgbOf(substitute(vars.get('--selected-ink'), vars));
        const glyphInk = rgbOf(substitute(vars.get('--muted'), vars));
        for (const row of container.querySelectorAll('.ui-dropdown__item.is-selected')) {
          const state = row.matches('.is-disabled, .is-danger');
          const label = row.querySelector('.ui-dropdown__label');
          if (label && !state) expect(getComputedStyle(label).color, `${name}: the chosen label takes the selected ink`).toBe(selectedInk);
          // Every glyph in the row, leading or trailing, found by its svg. The check keeps --text
          // and an avatar keeps its own disc, as stories/selected-fill.test.js answers them. A
          // button in a row with parts, such as Archive, keeps its own ink.
          const glyphs = [...row.querySelectorAll('svg')].map((svg) => svg.parentElement!)
            .filter((holder) => !holder.closest('.ui-dropdown__tick, .ui-avatar, .ui-btn'));
          for (const glyph of glyphs) {
            expect(getComputedStyle(glyph).color, `${name}: the chosen ${glyph.className} takes ${state ? 'its own' : 'the selected'} ink`).toBe(state ? glyphInk : selectedInk);
          }
          if (name === 'a chosen external link') expect(glyphs.map((glyph) => glyph.className), `${name}: reads both glyphs`).toEqual(['ui-dropdown__ic', 'ui-dropdown__more']);
        }
      });
    }
  }

  // Reads what the cases above recorded, so it stays below them.
  it('covers every non-live chip the subjects draw, and the two themes separate alike', () => {
    for (const theme of ['light', 'dark']) {
      // Ten today: the EOL, New and Beta chips, the two Archived chips of the muted story,
      // the four in the tone fixture and the one under the search pick.
      expect(measured[theme], `the non-live chips measured in ${theme}`).toBeGreaterThanOrEqual(10);
    }
    expect(Math.abs(separation.light - separation.dark), 'dark fill separation roughly matches light').toBeLessThan(0.05);
  });

  for (const theme of ['light', 'dark']) {
    it(`rejects a missing fill and a strong edge in ${theme}`, () => {
      sheet(theme);
      const { container } = render(SUBJECTS.find(([name]) => name === 'every tone')![1]());
      const chip = container.querySelector('.ui-dropdown__badge.is-state') as HTMLElement;
      expect(chip).not.toBeNull();
      chip.style.background = 'transparent';
      expect(() => measureChip(chip)).toThrow(/soft fill/);
      chip.style.background = '';
      chip.style.border = '1px solid currentColor';
      expect(() => measureChip(chip)).toThrow(/no chip edge/);
    });
  }
});
