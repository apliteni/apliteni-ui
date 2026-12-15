// Tiles stand alone on their row, or as a filter with a toolbar separator between them and each
// control beside them; any other choice beside a control is a quiet dropdown (the owner, r83 and
// r85). Every story, showcase and guideline picture is mounted for real, with the kit's sheet and
// this workspace's, and each `.ui-seg` in it is counted. A guideline don't picture may show the
// fault, and it must, so the gate proves that it sees one. #987
/* Limits: only the stories in this repository are mounted, in the light theme, at JSDOM's desktop
 * width and in their first state. A strip that a story shows only after a click, in the dark
 * theme or under a media query is not counted. The row is the strip's parent, or the first
 * ancestor with more than one child when the strip sits in wrappers. It is a row when JSDOM
 * computes a flex row, or a grid with 2 or more columns, from the sheets: a control in another
 * element on the same visual line is not seen, and a flex row that wraps the strip to its own line
 * still counts. The gate cannot tell a filter from another choice: tiles that are not a filter
 * pass when a separator stands beside them, so review keeps those to a quiet dropdown. A wordless
 * view switch of 2 options, named View, may stand in a row that holds a search: the coordinator,
 * for r83. */
import { createRoot } from 'react-dom/client';
import { act, type CSSProperties, type ReactNode } from 'react';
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

type Strip = { where: string; options: number; dont: boolean; open: boolean; viewSwitch: boolean };

// The strips the catalogue renders. Set them to the count the failure prints once a change is
// meant. Of the strips in a don't picture, one has tiles beside a button with no separator: the
// Component choice don't for the form of a choice.
// #1027 took the Do strip and the Don't strip out of the Spacing text-edge pair.
const EXPECTED = { strips: 114, donts: 21 };

// A part the user acts on. A strip's own tiles are not its neighbours.
const CONTROL = 'button, a[href], input:not([type="hidden"]), select, textarea, [role="button"], [role="tab"], [role="link"], [tabindex="0"]';
const SEPARATOR = '.ui-toolbar__sep';
const SEARCH = 'input[type="search"]';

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

/** The tracks a computed `grid-template-columns` lists. A `repeat()` counts its tracks that many times; auto-fill and auto-fit count as many. */
function columnTracks(value: string) {
  let count = 0;
  const text = value.replace(/\[[^\]]*\]/g, ' ').replace(/repeat\(\s*(auto-fill|auto-fit|\d+)\s*,((?:[^()]|\([^()]*\))*)\)/g, (_m, times: string, tracks: string) => {
    count += (/\d+/.test(times) ? Number(times) : 2) * columnTracks(tracks);
    return ' ';
  });
  const words = text.match(/[\w.%-]+\([^()]*\)|[^\s()]+/g) ?? [];
  return count + words.filter((t) => t !== 'none').length;
}

/** Whether the sheets lay the element's children out side by side. */
function horizontal(el: Element) {
  const cs = getComputedStyle(el);
  if (/flex$/.test(cs.display)) return !/column/.test(cs.flexDirection);
  if (/grid$/.test(cs.display)) return columnTracks(cs.gridTemplateColumns || 'none') > 1;
  return false;
}

const isControl = (el: Element) => el.matches(CONTROL) || !!el.querySelector(CONTROL);

/** Whether, on one side of the strip, a control stands with no separator between them. */
function openSide(parts: Element[]) {
  for (const el of parts) {
    if (el.matches(SEPARATOR)) return false;
    if (isControl(el)) return true;
  }
  return false;
}

/** Whether the strip shares a side-by-side row with a control and no separator stands between them. */
function openToControl(seg: Element) {
  const { row, self } = rowOf(seg);
  if (!horizontal(row)) return false;
  const parts = [...row.children];
  const at = parts.indexOf(self);
  return openSide(parts.slice(0, at).reverse()) || openSide(parts.slice(at + 1));
}

/** Every strip that a mounted tree shows. */
const strips = (root: ParentNode, where: string): Strip[] => [...root.querySelectorAll('.ui-seg')].map((seg) => {
  const tiles = [...seg.querySelectorAll(':scope > button')];
  const wordless = tiles.length > 0 && tiles.every((tile) => tile.classList.contains('ui-seg--icon'));
  return { where, options: tiles.length, dont: !!seg.closest('[data-specimen="dont"]'), open: openToControl(seg),
    viewSwitch: wordless && tiles.length === 2 && seg.getAttribute('aria-label') === 'View' && !!rowOf(seg).row.querySelector(SEARCH) };
});

/** The strips that break the rule: tiles beside a control with no separator, outside a don't picture, except the view switch. */
const faults = (found: Strip[]) => found.filter((s) => !s.dont && s.open && !s.viewSwitch)
  .map((s) => `${s.where}: ${s.options} tiles beside a control with no separator`);

const PERIODS = [{ label: 'Month', value: 'm' }, { label: 'Quarter', value: 'q' }, { label: 'Year', value: 'y' }];
const VIEWS = [{ label: 'Table', value: 'table', icon: 'table', iconOnly: true }, { label: 'Board', value: 'board', icon: 'kanban', iconOnly: true }];

const SEP = <span className="ui-toolbar__sep" aria-hidden="true" />;
type RowOptions = { options?: typeof PERIODS; label?: string; after?: ReactNode; style?: CSSProperties; row?: string };

/** Renders a strip after the given part, in the given row, and returns what the gate finds in it. */
function rowWith(before: ReactNode, { options = PERIODS, label = 'Period', after = null, style, row = 'ui-toolbar' }: RowOptions = {}) {
  const host = document.body.appendChild(document.createElement('div'));
  const root = createRoot(host);
  act(() => root.render(<div className={row} style={style}>{before}
    <Segmented label={label} value={options[0].value} onChange={() => {}} options={options} />{after}</div>));
  const found = faults(strips(host, 'mutation'));
  act(() => root.unmount());
  host.remove();
  return found;
}

const fault = (n: number) => [`mutation: ${n} tiles beside a control with no separator`];
const BUTTON = <button type="button">All filters</button>;
const SEARCHING = <SearchField ariaLabel="Search tasks" placeholder="Search" />;

describe('tiles stand alone, or as a filter with a separator beside each control', () => {
  const found: Strip[] = [];
  let problems: string[] = [];
  // The walk mounts every story, which takes longer than vitest's 10s hook limit on a busy machine.
  beforeAll(() => { problems = mountStories((where, page) => found.push(...strips(page, where))); }, 120_000);

  it('every story renders, and every strip in it is counted', () => {
    expect(problems, 'a story could not be rendered, so its strips were never counted').toEqual([]);
    expect(found.filter((s) => !s.dont).length, 'strips counted outside a don\'t picture').toBe(EXPECTED.strips);
    expect(found.filter((s) => s.dont).length, 'strips counted in a don\'t picture').toBe(EXPECTED.donts);
  });

  it('no story, showcase or guideline picture shows tiles beside a control with no separator', () => {
    expect(faults(found)).toEqual([]);
  });

  it('the gate sees the fault in the guideline don\'t', () => {
    expect(found.some((s) => s.dont && s.open && !s.viewSwitch), 'no don\'t picture was counted with tiles beside a control').toBe(true);
  });

  // One mutation of each kind of control, with 2 tiles, so no count saves a strip.
  it('fails tiles beside a search, a select, a text field, a button or a link with no separator, whatever the count', () => {
    const two = { options: PERIODS.slice(0, 2) };
    expect(rowWith(<SearchField ariaLabel="Search payouts" placeholder="Reference" />, two), 'beside a search').toEqual(fault(2));
    expect(rowWith(<Dropdown variant="select" ariaLabel="Status" value="Paid" selectedValue="paid"
      items={[{ label: 'Paid', value: 'paid' }, { label: 'Failed', value: 'failed' }]} onSelect={() => {}} />, two), 'beside a select').toEqual(fault(2));
    expect(rowWith(<TextField label="Reference" />, two), 'beside a text field').toEqual(fault(2));
    expect(rowWith(BUTTON, two), 'beside a button').toEqual(fault(2));
    expect(rowWith(<a href="#report">Report</a>, two), 'beside a link').toEqual(fault(2));
    expect(rowWith(BUTTON), '3 tiles beside a button').toEqual(fault(3));
  });

  it('fails a separator on one side only, and a separator that stands past the control', () => {
    expect(rowWith(<>{SEARCHING}{SEP}</>, { after: BUTTON }), 'a control after the tiles with no separator').toEqual(fault(3));
    expect(rowWith(null, { after: <>{BUTTON}{SEP}</> }), 'the separator past the button').toEqual(fault(3));
  });

  it('passes filter tiles with a separator beside each control', () => {
    expect(rowWith(null, { after: <>{SEP}{BUTTON}</> }), 'tiles, a separator, then a button').toEqual([]);
    expect(rowWith(<>{SEARCHING}{SEP}</>, { after: <>{SEP}{BUTTON}</> }), 'a separator on each side').toEqual([]);
  });

  it('passes tiles alone, tiles in a column and tiles in a grid of one column', () => {
    expect(rowWith(null), 'alone').toEqual([]);
    expect(rowWith(BUTTON, { row: 'ui-card-stack' }), 'in a flex column').toEqual([]);
    expect(rowWith(BUTTON, { row: '', style: { display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)' } }), 'in a grid of one column').toEqual([]);
    expect(rowWith(BUTTON, { row: '', style: { display: 'grid', gridTemplateColumns: 'repeat(1, 1fr)' } }), 'in a repeat of one column').toEqual([]);
    expect(rowWith(BUTTON, { row: '', style: { display: 'grid', gridTemplateColumns: 'auto minmax(0, 1fr)' } }), 'in a grid of two columns').toEqual(fault(3));
  });

  it('passes only the 2-option wordless view switch, and only in a row that holds a search', () => {
    expect(rowWith(SEARCHING, { options: VIEWS, label: 'View' }), 'beside a search').toEqual([]);
    expect(rowWith(<>{SEARCHING}{BUTTON}</>, { options: VIEWS, label: 'View' }), 'in a row with a search and a button').toEqual([]);
    expect(rowWith(BUTTON, { options: VIEWS, label: 'View' }), 'beside a button, with no search').toEqual(fault(2));
    expect(rowWith(SEARCHING, { options: VIEWS, label: 'Align' }), 'a wordless switch that is not the view').toEqual(fault(2));
    expect(rowWith(SEARCHING, { options: [...VIEWS, { label: 'List', value: 'list', icon: 'list', iconOnly: true }], label: 'View' }),
      'a wordless switch of 3').toEqual(fault(3));
    expect(rowWith(SEARCHING, { options: PERIODS.slice(0, 2), label: 'View' }), 'a worded switch of 2').toEqual(fault(2));
  });
});
