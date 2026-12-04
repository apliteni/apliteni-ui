// A switch holds 2 options. A choice of 3 or more is a quiet dropdown. Every story, showcase and
// guideline picture is mounted for real, and each `.ui-seg` in it is counted. A guideline
// don't picture may show the fault, and it must, so the gate proves that it sees one. #987
/* Limits: only the stories in this repository are mounted, in the light theme, in their first
 * state. A switch that a story shows only after a click, or only in the dark theme, is not
 * counted. An option counts as one button in the switch, disabled or not. */
import { createRoot } from 'react-dom/client';
import { act } from 'react';
import { describe, expect, it } from 'vitest';
import { Segmented } from './Segmented';
import { mountStories } from './story-mount';

type Switch = { where: string; options: number; dont: boolean };

// The switches the catalogue renders. Set them to the count the failure prints once a change
// is meant. Of the 20 in a don't picture, two have 3 or more options: the two Component choice
// don'ts, three filters and four sentences.
const EXPECTED = { switches: 101, donts: 20 };

/** Every switch that a mounted tree shows. */
const switches = (root: ParentNode, where: string): Switch[] => [...root.querySelectorAll('.ui-seg')].map((seg) => ({
  where, options: seg.querySelectorAll(':scope > button').length, dont: !!seg.closest('[data-specimen="dont"]'),
}));

/** The switches that break the rule: 3 or more options outside a don't picture. */
const faults = (found: Switch[]) => found.filter((s) => !s.dont && s.options > 2).map((s) => `${s.where}: a switch with ${s.options} options`);

function walk() {
  const found: Switch[] = [];
  const problems = mountStories((where, page) => found.push(...switches(page, where)));
  return { found, problems };
}

describe('a switch holds 2 options', () => {
  const { found, problems } = walk();

  it('every story renders, and every switch in it is counted', () => {
    expect(problems, 'a story could not be rendered, so its switches were never counted').toEqual([]);
    expect(found.filter((s) => !s.dont).length, 'switches counted outside a don\'t picture').toBe(EXPECTED.switches);
    expect(found.filter((s) => s.dont).length, 'switches counted in a don\'t picture').toBe(EXPECTED.donts);
  });

  it('no story, showcase or guideline picture shows a switch with 3 or more options', () => {
    expect(faults(found)).toEqual([]);
  });

  it('the gate sees the fault: the guideline don\'t, and a 3-option switch written on purpose', () => {
    expect(found.some((s) => s.dont && s.options > 2), 'no don\'t picture was counted with a 3-option switch').toBe(true);
    const host = document.body.appendChild(document.createElement('div'));
    const root = createRoot(host);
    act(() => root.render(<Segmented label="Period" value="m" onChange={() => {}}
      options={[{ label: 'Month', value: 'm' }, { label: 'Quarter', value: 'q' }, { label: 'Year', value: 'y' }]} />));
    expect(faults(switches(host, 'mutation'))).toEqual(['mutation: a switch with 3 options']);
    act(() => root.unmount());
    host.remove();
  });
});
