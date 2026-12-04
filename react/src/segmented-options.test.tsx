// Tiles hold 2 options in any row. They hold 3 or more only on a row with no other field: beside a
// search, a select or a text field, a choice of 3 or more is a quiet dropdown. Every story,
// showcase and guideline picture is mounted for real, and each `.ui-seg` in it is counted. A
// guideline don't picture may show the fault, and it must, so the gate proves that it sees one. #987
/* Limits: only the stories in this repository are mounted, in the light theme, in their first
 * state. A strip that a story shows only after a click, or only in the dark theme, is not
 * counted. An option counts as one button in the strip, disabled or not. The row is the strip's
 * parent element, read in the DOM: a field in another element on the same visual line is not
 * seen, and a field that wraps to the next line still counts. */
import { createRoot } from 'react-dom/client';
import { act, type ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { Dropdown } from './Dropdown';
import { TextField } from './Field';
import { SearchField } from './SearchField';
import { Segmented } from './Segmented';
import { mountStories } from './story-mount';

type Strip = { where: string; options: number; dont: boolean; field: boolean };

// The strips the catalogue renders. Set them to the count the failure prints once a change is
// meant. Of the strips in a don't picture, one has 3 options beside a field: the Component choice
// don't for the form of a choice.
const EXPECTED = { strips: 101, donts: 19 };

// A field the user types in or picks a value from. A select dropdown's trigger opens a listbox; a
// menu of actions is not a field.
const FIELD = 'input:not([type="checkbox"], [type="radio"], [type="hidden"]), select, textarea, [aria-haspopup="listbox"]';

/** Whether another part of the strip's row is a field or holds one. */
const besideField = (seg: Element) => [...(seg.parentElement?.children ?? [])]
  .some((el) => el !== seg && (el.matches(FIELD) || !!el.querySelector(FIELD)));

/** Every strip that a mounted tree shows. */
const strips = (root: ParentNode, where: string): Strip[] => [...root.querySelectorAll('.ui-seg')].map((seg) => ({
  where, options: seg.querySelectorAll(':scope > button').length, dont: !!seg.closest('[data-specimen="dont"]'), field: besideField(seg),
}));

/** The strips that break the rule: 3 or more options beside a field, outside a don't picture. */
const faults = (found: Strip[]) => found.filter((s) => !s.dont && s.field && s.options > 2)
  .map((s) => `${s.where}: ${s.options} tiles beside a field`);

function walk() {
  const found: Strip[] = [];
  const problems = mountStories((where, page) => found.push(...strips(page, where)));
  return { found, problems };
}

const PERIODS = [{ label: 'Month', value: 'm' }, { label: 'Quarter', value: 'q' }, { label: 'Year', value: 'y' }];

/** Renders a row of 3 tiles with the given neighbour, and returns what the gate finds in it. */
function rowWith(neighbour: ReactNode) {
  const host = document.body.appendChild(document.createElement('div'));
  const root = createRoot(host);
  act(() => root.render(<div className="ui-toolbar">{neighbour}
    <Segmented label="Period" value="m" onChange={() => {}} options={PERIODS} /></div>));
  const found = faults(strips(host, 'mutation'));
  act(() => root.unmount());
  host.remove();
  return found;
}

describe('tiles hold 3 or more options only on a row with no other field', () => {
  const { found, problems } = walk();

  it('every story renders, and every strip in it is counted', () => {
    expect(problems, 'a story could not be rendered, so its strips were never counted').toEqual([]);
    expect(found.filter((s) => !s.dont).length, 'strips counted outside a don\'t picture').toBe(EXPECTED.strips);
    expect(found.filter((s) => s.dont).length, 'strips counted in a don\'t picture').toBe(EXPECTED.donts);
  });

  it('no story, showcase or guideline picture shows 3 or more tiles beside a field', () => {
    expect(faults(found)).toEqual([]);
  });

  it('the gate sees the fault in the guideline don\'t', () => {
    expect(found.some((s) => s.dont && s.field && s.options > 2), 'no don\'t picture was counted with 3 tiles beside a field').toBe(true);
  });

  // One mutation of each kind of field the rule names, and the case the rule allows.
  it('fails 3 tiles beside a search, a select or a text field', () => {
    const fault = ['mutation: 3 tiles beside a field'];
    expect(rowWith(<SearchField ariaLabel="Search payouts" placeholder="Reference" />), 'beside a search').toEqual(fault);
    expect(rowWith(<Dropdown variant="select" ariaLabel="Status" value="Paid" selectedValue="paid"
      items={[{ label: 'Paid', value: 'paid' }, { label: 'Failed', value: 'failed' }]} onSelect={() => {}} />), 'beside a select').toEqual(fault);
    expect(rowWith(<TextField label="Reference" />), 'beside a text field').toEqual(fault);
  });

  it('passes 3 tiles alone and 3 tiles beside a button', () => {
    expect(rowWith(null), 'alone').toEqual([]);
    expect(rowWith(<button type="button">Export CSV</button>), 'beside a button').toEqual([]);
  });
});
