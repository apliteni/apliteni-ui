// Tiles stand only alone on their row: beside any other control, a choice is a quiet dropdown
// (the owner, r83). Every story, showcase and guideline picture is mounted for real, with the
// kit's sheet and this workspace's, and each `.ui-seg` in it is counted. A guideline don't picture
// may show the fault, and it must, so the gate proves that it sees one. #987
/* Limits: only the stories in this repository are mounted, in the light theme, at JSDOM's desktop
 * width and in their first state. A strip that a story shows only after a click, in the dark
 * theme or under a media query is not counted. The row is the strip's parent, or the first
 * ancestor with more than one child when the strip sits in wrappers. It is a row when JSDOM
 * computes a flex row or a grid with columns from the sheets: a control in another element on the
 * same visual line is not seen, and a flex row that wraps the strip to its own line still counts.
 * A wordless view switch of 2 options may stand beside other controls: the coordinator, for r83. */
import { createRoot } from 'react-dom/client';
import { act, type ReactNode } from 'react';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { beforeAll, describe, expect, it } from 'vitest';
import { Dropdown } from './Dropdown';
import { TextField } from './Field';
import { SearchField } from './SearchField';
import { Segmented } from './Segmented';
import { mountStories } from './story-mount';
// @ts-expect-error -- untyped JS module, shared with the contrast walk.
import { desugar, kitCssFor, substitute, tokensFor } from '../../stories/lib/contrast.js';

type Strip = { where: string; options: number; dont: boolean; beside: boolean; wordless: boolean };

// The strips the catalogue renders. Set them to the count the failure prints once a change is
// meant. Of the strips in a don't picture, one has tiles beside a search: the Component choice
// don't for the form of a choice.
const EXPECTED = { strips: 108, donts: 21 };

// A part the user acts on. A strip's own tiles are not its neighbours.
const CONTROL = 'button, a[href], input:not([type="hidden"]), select, textarea, [role="button"], [role="tab"], [role="link"], [tabindex="0"]';

const cssFiles = Object.keys(import.meta.glob('./**/*.css')).sort();
const readLocal = (rel: string) => readFileSync(fileURLToPath(new URL(rel, import.meta.url)), 'utf8');

beforeAll(() => {
  const vars = tokensFor('light');
  const style = document.head.appendChild(document.createElement('style'));
  style.textContent = `${kitCssFor('light').css}\n${cssFiles.map((f) => desugar(substitute(readLocal(f), vars))).join('\n')}`;
});

/** The strip's row: the parent, or past each wrapper that holds only the strip. */
function rowOf(seg: Element): { row: Element; self: Element } {
  let self = seg;
  while (self.parentElement && self.parentElement.children.length === 1 && self.parentElement.parentElement) self = self.parentElement;
  return { row: self.parentElement ?? self, self };
}

/** Whether the sheets lay the element's children out side by side. */
function horizontal(el: Element) {
  const cs = getComputedStyle(el);
  if (/flex$/.test(cs.display)) return !/column/.test(cs.flexDirection);
  if (/grid$/.test(cs.display)) return !!cs.gridTemplateColumns && cs.gridTemplateColumns !== 'none';
  return false;
}

/** Whether another part of the strip's row is a control or holds one. */
function besideControl(seg: Element) {
  const { row, self } = rowOf(seg);
  return horizontal(row) && [...row.children].some((el) => el !== self && (el.matches(CONTROL) || !!el.querySelector(CONTROL)));
}

/** Every strip that a mounted tree shows. */
const strips = (root: ParentNode, where: string): Strip[] => [...root.querySelectorAll('.ui-seg')].map((seg) => {
  const tiles = [...seg.querySelectorAll(':scope > button')];
  return { where, options: tiles.length, dont: !!seg.closest('[data-specimen="dont"]'), beside: besideControl(seg),
    wordless: tiles.length > 0 && tiles.every((tile) => tile.classList.contains('ui-seg--icon')) };
});

/** The strips that break the rule: tiles beside a control outside a don't picture, except a 2-option wordless view switch. */
const faults = (found: Strip[]) => found.filter((s) => !s.dont && s.beside && !(s.wordless && s.options === 2))
  .map((s) => `${s.where}: ${s.options} tiles beside a control`);

const PERIODS = [{ label: 'Month', value: 'm' }, { label: 'Quarter', value: 'q' }, { label: 'Year', value: 'y' }];
const VIEWS = [{ label: 'Table', value: 'table', icon: 'table', iconOnly: true }, { label: 'Board', value: 'board', icon: 'grid', iconOnly: true }];

/** Renders a strip with the given neighbour in the given row, and returns what the gate finds in it. */
function rowWith(neighbour: ReactNode, { options = PERIODS, row = 'ui-toolbar' } = {}) {
  const host = document.body.appendChild(document.createElement('div'));
  const root = createRoot(host);
  act(() => root.render(<div className={row}>{neighbour}
    <Segmented label="Period" value={options[0].value} onChange={() => {}} options={options} /></div>));
  const found = faults(strips(host, 'mutation'));
  act(() => root.unmount());
  host.remove();
  return found;
}

describe('tiles stand only alone on their row', () => {
  const found: Strip[] = [];
  let problems: string[] = [];
  beforeAll(() => { problems = mountStories((where, page) => found.push(...strips(page, where))); });

  it('every story renders, and every strip in it is counted', () => {
    expect(problems, 'a story could not be rendered, so its strips were never counted').toEqual([]);
    expect(found.filter((s) => !s.dont).length, 'strips counted outside a don\'t picture').toBe(EXPECTED.strips);
    expect(found.filter((s) => s.dont).length, 'strips counted in a don\'t picture').toBe(EXPECTED.donts);
  });

  it('no story, showcase or guideline picture shows tiles beside another control', () => {
    expect(faults(found)).toEqual([]);
  });

  it('the gate sees the fault in the guideline don\'t', () => {
    expect(found.some((s) => s.dont && s.beside && !s.wordless), 'no don\'t picture was counted with tiles beside a control').toBe(true);
  });

  // One mutation of each kind of control, with 2 tiles, so no count saves a strip.
  it('fails tiles beside a search, a select, a text field, a button or a link, whatever the count', () => {
    const two = { options: PERIODS.slice(0, 2) };
    const fault = (n: number) => [`mutation: ${n} tiles beside a control`];
    expect(rowWith(<SearchField ariaLabel="Search payouts" placeholder="Reference" />, two), 'beside a search').toEqual(fault(2));
    expect(rowWith(<Dropdown variant="select" ariaLabel="Status" value="Paid" selectedValue="paid"
      items={[{ label: 'Paid', value: 'paid' }, { label: 'Failed', value: 'failed' }]} onSelect={() => {}} />, two), 'beside a select').toEqual(fault(2));
    expect(rowWith(<TextField label="Reference" />, two), 'beside a text field').toEqual(fault(2));
    expect(rowWith(<button type="button">Export CSV</button>, two), 'beside a button').toEqual(fault(2));
    expect(rowWith(<a href="#report">Report</a>, two), 'beside a link').toEqual(fault(2));
    expect(rowWith(<button type="button">Export CSV</button>), '3 tiles beside a button').toEqual(fault(3));
  });

  it('passes tiles alone, tiles above a control in a column, and a 2-option wordless view switch beside a search', () => {
    expect(rowWith(null), 'alone').toEqual([]);
    expect(rowWith(<button type="button">Export CSV</button>, { row: 'ui-card-stack' }), 'in a column').toEqual([]);
    expect(rowWith(<SearchField ariaLabel="Search tasks" placeholder="Search" />, { options: VIEWS }), 'wordless view switch').toEqual([]);
    expect(rowWith(<SearchField ariaLabel="Search tasks" placeholder="Search" />, { options: [...VIEWS, { label: 'List', value: 'list', icon: 'list', iconOnly: true }] }),
      'a wordless switch of 3').toEqual(['mutation: 3 tiles beside a control']);
  });
});
