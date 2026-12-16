/* The Accessibility minimums walks on the React stories (#429): the minimum target size,
 * the ring against every ground it lands on in every accent, and the legibility of a
 * disabled control. The same walks as the vanilla gate (stories/lib/accessibility-walks.js)
 * over every React story, mounted with its portals, and with the React components' own
 * sheets added to the kit's. The thresholds are the page's own
 * (stories/guidelines/_accessibility-floor.js).
 *
 * Limits are the walks': JSDOM lays nothing out, so geometry is read through the probes
 * in stories/lib/target-geometry.js, and colours are composited from the source cascade. */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { ReactElement } from 'react';
import { createRoot } from 'react-dom/client';
import { act } from 'react';
import { describe, expect, it } from 'vitest';
import { Dropdown } from './Dropdown';
// @ts-expect-error -- shared, independently tested JS modules.
import { THEMES, CELLS, targetRun, ringCell, disabledCell, disabledRules } from '../../stories/lib/accessibility-walks.js';
import { pxCalc } from '../../stories/lib/target-geometry.js';
// @ts-expect-error -- plain JS story module.
import { TARGET_MIN, RING_MIN, RING_FLOOR, DISABLED_MIN, DISABLED_FLOOR, DISABLED_OPTION_FLOOR, isDisabledOption, TARGET_EXEMPT } from '../../stories/guidelines/_accessibility-floor.js';

/* eslint-disable @typescript-eslint/no-explicit-any */
type Any = any;
const here = path.dirname(fileURLToPath(import.meta.url));
const EXTRA = Object.keys(import.meta.glob('./**/*.css')).sort()
  .map((rel) => readFileSync(path.join(here, rel), 'utf8')).join('\n');

type Story = { render?: (args: unknown, ctx: unknown) => ReactElement; args?: Record<string, unknown> };
type StoryModule = { default?: Story } & Record<string, unknown>;
const modules = import.meta.glob<StoryModule>(['./**/*.stories.tsx', '../../stories/**/*.stories.tsx'], { eager: true });

/** Every React story, mounted once, as the whole document it leaves. */
const subjects: { where: string; html: string }[] = [];
const problems: string[] = [];
for (const file of Object.keys(modules).sort()) {
  const mod = modules[file];
  const def = mod.default || {};
  for (const [name, story] of Object.entries(mod)) {
    if (name === 'default' || !story || typeof story !== 'object') continue;
    const render = (story as Story).render || def.render;
    if (typeof render !== 'function') continue;
    const args = { ...def.args, ...(story as Story).args };
    const StoryRender = () => render(args, { globals: {}, args });
    const host = document.body.appendChild(document.createElement('div'));
    const reactRoot = createRoot(host);
    try {
      act(() => reactRoot.render(<StoryRender />));
      subjects.push({ where: `${file}:${name}`, html: document.body.innerHTML });
    } catch (err) {
      problems.push(`${file}:${name} → render threw: ${(err as Error)?.message}`);
    }
    act(() => reactRoot.unmount());
    host.remove();
  }
}

// Found when #429 gave the React stories these walks; none of it comes from the vanilla
// removal, and each part is one only React draws. Listed rather than skipped: a control
// not listed here fails, and a listed one that comes clean fails until it is taken off.
// Each fix changes how the part looks, so it waits for the owner.
const KNOWN_SHORT: Record<string, string> = {
  // The reading-surface pass (#987) raised the table and body lines to --line-body, which
  // cleared the sort button and the Modal disclosure. Both now stand at 24px.
};
const KNOWN_SAME: Record<string, string> = {
  '.ui-check-item:has(input:disabled) .ui-check__hint': 'a disabled checkbox hint paints what the enabled hint paints',
  '.ui-drop.is-disabled .ui-drop__row': 'a disabled file drop row paints what the enabled row paints',
  '.ui-tile:disabled': 'a disabled tile line gives the reason, so it keeps the body ink of the enabled line',
};
// A ring the sheet keys that a React part never draws, listed by its selector and ground.
// A landing listed here that the walk no longer finds fails until it is taken off.
const NEVER_DRAWN: Record<string, string> = {
  // The bar's lists are DOM children of its inverse ground. A React panel has no
  // tabindex and holds focusable rows, so the panel itself never takes the focus. #902
  '.ui-dropdown__panel:focus-visible|inverse': 'a React dropdown panel never takes the focus',
};
const neverDrawn = (l: Any) => `${l.selector}|inverse` in NEVER_DRAWN && /\bsection\.ui-selection-bar\b/.test(l.path);

const target: Any = await targetRun({ subjects, extraCss: EXTRA });
const rings: Any[] = [];
for (const { theme, accent } of CELLS as { theme: string; accent: string }[]) rings.push(await ringCell(theme, accent, { subjects, extraCss: EXTRA }));
const disabled: Record<string, Any> = {};
for (const theme of THEMES as string[]) disabled[theme] = await disabledCell(theme, { subjects, extraCss: EXTRA });

/* The selected option became unavailable, so the row is `is-selected is-disabled`: no
 * story draws it, and the classes split the part the option floor covers. */
const unavailable = document.body.appendChild(document.createElement('div'));
const unavailableRoot = createRoot(unavailable);
act(() => unavailableRoot.render(<Dropdown variant="select" ariaLabel="Category" open onOpenChange={() => {}} selectedValue="training"
  items={[{ label: 'Staff training', value: 'training', disabled: true }, { label: 'Job adverts', value: 'adverts' }]} />));
const selectedDisabled = [{ where: 'selected disabled option', html: document.body.innerHTML }];
act(() => unavailableRoot.unmount());
unavailable.remove();
const selectedFound: Any[] = [];
for (const theme of THEMES as string[]) selectedFound.push(...(await disabledCell(theme, { subjects: selectedDisabled, extraCss: EXTRA }))
  .found.filter((f: Any) => f.labelled && /\.is-selected\b/.test(f.path)).map((f: Any) => ({ ...f, theme })));

describe('target size: React stories', () => {
  it('every control the stories render is measured, none skipped', () => {
    expect(problems, 'a story that will not render is a hole in the measurement').toEqual([]);
    expect(target.problems).toEqual([]);
    expect(target.controls.length).toBeGreaterThan(40);
  });

  it(`no control is shorter or narrower than ${TARGET_MIN}px unless it is named exempt`, () => {
    const exempt = new Set([...(TARGET_EXEMPT as { control: string }[]).map((e) => e.control), ...Object.keys(KNOWN_SHORT)]);
    expect(Object.keys(KNOWN_SHORT).filter((key) => !target.controls.some((c: Any) => c.key === key && (c.height < TARGET_MIN || (c.width != null && c.width < TARGET_MIN)))),
      'it clears the floor now, or no story draws it: take it off the list').toEqual([]);
    expect(target.controls.filter((c: Any) => c.height < TARGET_MIN && !exempt.has(c.key)).map((c: Any) => `${c.key} — ${c.height}px high (${c.where})`)).toEqual([]);
    expect(target.controls.filter((c: Any) => c.width != null && c.width < TARGET_MIN && !exempt.has(c.key)).map((c: Any) => `${c.key} — ${c.width}px wide (${c.where})`)).toEqual([]);
  });

  it('no control carries an overlay this gate cannot measure', () => {
    expect(target.controls.filter((c: Any) => c.unreadable.length).map((c: Any) => `${c.key} — ${c.unreadable.join(', ')} (${c.where})`)).toEqual([]);
  });
});

describe('ring: React stories', () => {
  it(`${RING_MIN}:1 against every ground it lands on, in every accent, and nothing below the ${RING_FLOOR}:1 ratchet`, () => {
    const all = rings.flatMap((run) => run.landings.map((l: Any) => ({ ...l, cell: `${run.theme}/${run.accent}` })));
    expect(all.length, 'no ring landed anywhere').toBeGreaterThan(0);
    expect(Object.keys(NEVER_DRAWN).filter((key) => !all.some((l: Any) => neverDrawn(l) && `${l.selector}|inverse` === key)),
      'no story lands this ring now: take it off the list').toEqual([]);
    const judged = all.filter((l: Any) => !neverDrawn(l));
    expect(judged.filter((l: Any) => l.ratio != null && l.ratio < RING_MIN).map((l: Any) => `${l.cell}: ${l.selector} on ${l.ground} — ${l.ratio.toFixed(2)}:1`)).toEqual([]);
    expect(judged.filter((l: Any) => l.ratio != null && Math.round(l.ratio * 100) / 100 < RING_FLOOR).map((l: Any) => `${l.cell}: ${l.selector} on ${l.ground} — ${l.ratio.toFixed(2)}:1`)).toEqual([]);
  });
});

/** The labelled disabled text under its floor: a dropdown option's own, or DISABLED_FLOOR. */
const underFloor = (all: Any[]) => all.filter((f: Any) => f.labelled
  && Math.round(f.ratio * 100) / 100 < (isDisabledOption(f.path) ? DISABLED_OPTION_FLOOR : DISABLED_FLOOR))
  .map((f: Any) => `${f.theme} ${f.path} — ${f.ratio.toFixed(2)}:1`);

describe('disabled: React stories', () => {
  it('reads a live condition as no disabled rule, and still finds the disabled one beside it', () => {
    const found = (css: string) => disabledRules(css).map((r: Any) => r.selector);
    expect(found('.t:not([aria-disabled]):hover { background: red; }')).toEqual([]);
    expect(found('.t:not(.is-disabled) { color: red; }')).toEqual([]);
    expect(found('.t[aria-disabled="true"]:hover, .t:not([aria-disabled]) { color: red; }')).toEqual(['.t[aria-disabled="true"]:hover']);
  });
  it(`every label a disabled control shows clears ${DISABLED_MIN}:1, and nothing is below the ${DISABLED_FLOOR}:1 ratchet, or ${DISABLED_OPTION_FLOOR}:1 for a dropdown option`, () => {
    for (const theme of THEMES as string[]) expect(disabled[theme].found.length, `${theme}: no disabled text measured`).toBeGreaterThan(0);
    const all = (THEMES as string[]).flatMap((theme) => disabled[theme].found.map((f: Any) => ({ ...f, theme })));
    for (const theme of THEMES as string[]) expect(all.some((f: Any) => f.theme === theme && f.labelled && isDisabledOption(f.path)),
      `${theme}: no disabled dropdown option measured`).toBe(true);
    expect(all.filter((f: Any) => f.labelled && f.ratio < DISABLED_MIN).map((f: Any) => `${f.theme} ${f.path} — ${f.ratio.toFixed(2)}:1`)).toEqual([]);
    expect(underFloor(all)).toEqual([]);
  });

  it('the floors reject a dropdown option at 3.4:1, a selected one too, and any other control at 3.88:1', () => {
    const option = { labelled: true, theme: 'light', path: 'div.ui-dropdown > div.ui-dropdown__item.is-disabled > span' };
    const button = { labelled: true, theme: 'light', path: 'button.ui-btn' };
    expect(underFloor([{ ...option, ratio: 3.4 }, { ...option, ratio: 3.88 }])).toEqual([`light ${option.path} — 3.40:1`]);
    expect(underFloor([{ ...button, ratio: 3.88 }])).toEqual(['light button.ui-btn — 3.88:1']);
    // The selected option, as the walk measured it: is-selected splits its classes.
    for (const theme of THEMES as string[]) expect(selectedFound.some((f: Any) => f.theme === theme), `${theme}: the selected disabled option was not measured`).toBe(true);
    expect(underFloor(selectedFound)).toEqual([]);
    const selected = selectedFound.find((f: Any) => f.theme === 'light');
    expect(selected.path).toMatch(/\.is-selected\.is-disabled\b/);
    expect(underFloor([{ ...selected, ratio: 3.88 }, { ...selected, ratio: 3.4 }])).toEqual([`light ${selected.path} — 3.40:1`]);
  });

  it('the state repaints, and a rule that fades with opacity has no label under it', () => {
    const all = (THEMES as string[]).flatMap((theme) => disabled[theme].found.map((f: Any) => ({ ...f, theme })));
    expect(all.filter((f: Any) => !f.repaints && !KNOWN_SAME[f.selector]).map((f: Any) => `${f.theme} ${f.path} — ${f.selector}`)).toEqual([]);
    expect(Object.keys(KNOWN_SAME).filter((sel) => !all.some((f: Any) => !f.repaints && f.selector === sel)), 'it repaints now: take it off the list').toEqual([]);
    expect(all.filter((f: Any) => f.opacity < 1 && f.labelled).map((f: Any) => `${f.theme} ${f.path} — ${f.selector} at opacity ${f.opacity}`)).toEqual([]);
  });
});

// A filter chip's trigger fills the chip with a calc() over a round() (#822). Read as
// nothing, the trigger measured 23.6px. A browser fills it to 30px in a 40px chip.
// Limit: px and plain numbers only, so a % or em length stays unread.
describe('target size: the geometry reads a calc() length', () => {
  it('resolves calc() and round() over px, and nothing else', () => {
    expect(pxCalc('calc(round(up, calc(2px + 2 * 4px + 1.5 * 17px), 1px) - 2px - 2 * 4px)')).toBe(26);
    expect(pxCalc('calc(32px - 2px)')).toBe(30);
    expect(pxCalc('30px')).toBe(30);
    for (const unread of ['calc(100% - 2px)', 'calc(1em + 2px)', 'calc(2px + alert(1))', 'auto']) expect(pxCalc(unread)).toBeNull();
  });
});
