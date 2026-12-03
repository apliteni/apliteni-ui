// #988: the hover highlight on every chart kind, series tone and bar variant. While
// a pointer or the keyboard makes a mark active, its parts stand out: a bar, a
// stacked part or a slice takes a ring of --strong, and a line or an area draws
// the active point. Every painted part keeps full strength, at rest and while a
// mark is active, so each tone keeps its 3:1. Chart.contrast.test.tsx measures it.
//
// Limits. JSDOM reads the cascade of src/styles/chart.css but paints nothing, so
// this reads each painted part's computed ring and strength and not the colour a
// reader sees. The browser half, stories/chart-highlight.test.js, walks each kind in
// Chromium, and the captures on the pull request carry the paint. A painted part is
// an SVG shape with a tone class, so a new kind of mark joins the walk by its tone.
import { afterEach, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { KINDS, frame, hover, painted, plot, strength } from './test/chart-fixtures';

const read = (rel: string) => readFileSync(fileURLToPath(new URL(rel, import.meta.url)), 'utf8');
const sheet = read('../../src/styles/chart.css');

afterEach(() => { cleanup(); vi.restoreAllMocks(); document.head.replaceChildren(); });

/* JSDOM resolves a var() only when the token is set, so the ring's token gets a
   colour that no other part paints. */
const RING = 'rgb(1, 2, 3)';
const ringed = (el: Element) => getComputedStyle(el).getPropertyValue('stroke') === RING;
const FILLED = /\bui-chart__(bar|segment)\b/;

it.each(KINDS)('rings the active mark and keeps every part at full strength, by hover and by key: %s', (_, chart) => {
  const style = document.createElement('style');
  style.textContent = `:root { --strong: ${RING}; }\n${sheet}`;
  document.head.append(style);
  // The rows looks lay out against the plot's width, which JSDOM leaves at zero.
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(600);
  render(chart);
  const weak = () => painted().filter((el) => strength(el) !== 1).map((el) => el.outerHTML);
  /** The active parts, once the checks that they stand out and that nothing dims pass. */
  const lit = () => {
    const active = painted().filter((el) => el.classList.contains('is-active'));
    expect(active.length, 'the active mark has a painted part').toBeGreaterThan(0);
    expect(active.filter((el) => FILLED.test(el.getAttribute('class')!) && !ringed(el)).map((el) => el.outerHTML),
      'each active bar, stacked part and slice takes the ring').toEqual([]);
    expect(painted().filter((el) => !el.classList.contains('is-active') && ringed(el)).map((el) => el.outerHTML),
      'and no other part does').toEqual([]);
    expect(weak(), 'every part keeps full strength while a mark is active').toEqual([]);
    if (plot().closest('.ui-chart--donut')) {
      expect(painted().at(-1)!.classList.contains('is-active'), 'the active slice draws last, so the slice '
        + 'after it does not cover its ring').toBe(true);
    }
    return active.map((el) => el.outerHTML).join();
  };
  expect(painted().filter(ringed).map((el) => el.outerHTML), 'no part has the ring at rest').toEqual([]);
  expect(weak(), 'every part is at full strength at rest').toEqual([]);
  const ids = [...plot().querySelectorAll('[data-mark]')].map((g) => g.getAttribute('data-mark')!);
  const seen = ids.map((id) => { hover(id); return lit(); });
  expect(new Set(seen).size, 'each mark lights its own parts').toBe(ids.length);
  fireEvent.mouseLeave(plot());
  expect(painted().filter(ringed).map((el) => el.outerHTML), 'none once the pointer leaves').toEqual([]);
  act(() => frame().focus());
  lit();
  fireEvent.keyDown(frame(), { key: 'End' });
  lit();
});

it('sets no strength on a mark, and rings it at once, with no transition', () => {
  const rules = [...sheet.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]*)\{([^}]*)\}/g)];
  expect(rules.filter(([, head, body]) => /ui-chart__(bar|segment|area|line|isolated|dot)/.test(head)
    && /(^|[\s;-])opacity:|filter:/.test(body)).map(([head]) => head.trim()),
    'a mark draws at full strength in every state').toEqual([]);
  expect(rules.filter(([, head, body]) => /ui-chart__(bar|segment|area|line|dot)/.test(head)
    && /transition|animation/.test(body)), 'a hover changes the marks at once').toEqual([]);
});
