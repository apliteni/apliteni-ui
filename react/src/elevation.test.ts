// The elevation rule, for the React workspace.
//
// why: docs/foundations.md#elevation
// Share the calculation but check each workspace separately.
// Check every shadow layer, including resolved custom properties.
//
// Same rule as stories/elevation.test.js, over the same reader and the same
// resolver (scripts/lib/box-shadow.js), and its ledger applies here unchanged.
// The walk and the cascade are this workspace's own: `import.meta.glob` is
// evaluated for its keys only, and these sheets' declarations are layered onto
// the kit's before the winners are picked — without that a custom property
// declared here was invisible, and a cast parked behind one read as all zeros.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  boxShadowsIn, layersOf, isCast, customPropertiesIn, resolutionsOf, dropOffences, LADDER_LAYERS,
} from '../../scripts/lib/box-shadow.js';
// @ts-expect-error -- untyped JS module, deliberately shared across the two gates.
import { declarationsFor, winnersOf, substitute, TOKEN_FILES } from '../../stories/lib/contrast.js';

const SHEETS = Object.keys(import.meta.glob('./**/*.css')).sort();
const read = (rel: string) =>
  readFileSync(fileURLToPath(new URL(rel, import.meta.url)), 'utf8');

const THEMES = ['dark', 'light'] as const;

type Sheet = { name: string; css: string };
const onDisk = (): Sheet[] => SHEETS.map((name) => ({ name, css: read(name) }));
const where = (name: string) => `react/src${name.slice(1)}`;

/** The kit's cascade with this workspace's declarations layered onto it, so a
 *  name declared here is a value the resolver will try. */
const cascadeFor = (theme: string, sheets: Sheet[]) => {
  // declarationsFor() memoises and hands back the map it keeps; copy it.
  const decls = new Map<string, { file: string; selector: string; root: boolean; value: string }[]>();
  for (const [name, entries] of declarationsFor(theme)) decls.set(name, [...entries]);
  for (const { name, css } of sheets) {
    for (const d of customPropertiesIn(css)) {
      if (d.selector.startsWith('@')) continue;
      if (!decls.has(d.name)) decls.set(d.name, []);
      decls.get(d.name)!.push({ file: where(name), selector: d.selector, root: false, value: d.value });
    }
  }
  return { vars: winnersOf(decls), decls, substitute };
};

/** Every layer these sheets declare that resolves to a cast, and how many carry
 *  the floating drops. */
function walk(sheets: Sheet[], theme: string) {
  const cascade = cascadeFor(theme, sheets);
  // The drops themselves, read rather than counted: this workspace can declare
  // `:root { --elev-drop: … }` as easily as the kit's own sheets can, and both
  // gates passed one. #314 round 3, finding 1.
  const offences: string[] = dropOffences(cascade, TOKEN_FILES).map((o: string) => `(${theme})  ${o}`);
  let floating = 0;
  for (const { name, css } of sheets) {
    for (const d of boxShadowsIn(css)) {
      for (const raw of layersOf(d.value)) {
        if (LADDER_LAYERS.includes(raw)) { floating += 1; continue; }
        // No exception for the focus band: it is an `outline` since #578.
        if (!resolutionsOf(raw, cascade).some((v: string) => layersOf(v).some(isCast))) continue;
        offences.push(`${where(name)}:${d.line} (${theme})  ${d.selector} { … ${raw} … }`);
      }
    }
  }
  return { offences, floating };
}

describe('elevation', () => {
  it('sweeps every stylesheet this workspace ships', () => {
    expect(SHEETS).toEqual(['./AccountWindow.css', './AppShell.css', './AuthShell.css', './ColumnResizer.css', './Crossfade.css', './DataTable.css', './DatePicker.css', './Dropdown.css', './Field.css', './FinanceComposition.css', './KeyValueList.css', './Modal.css', './Popover.css', './ProposedValue.css', './QuerySearch.css', './SelectionBar.css', './SidebarNav.css', './SplitLayout.css', './StepForm.css', './ThemeChoice.css', './ThemeToggle.css', './ThreeColumnPage.css', './Timeline.css', './TimelineDays.css', './Toast.css', './Wizard.css', './filter-kinds.css', './showcases/Auth.css', './showcases/Notifications.css', './showcases/ProjectDrawer.css', './showcases/RuleStart.css', './showcases/SplitLayout.css', './showcases/TaskMail.css', './showcases/Tasks.css']);
  });

  it('casts nothing but a rung of the ladder', () => {
    const sheets = onDisk();
    const offences: string[] = [];
    let floating = 0;
    for (const theme of THEMES) {
      const got = walk(sheets, theme);
      offences.push(...got.offences);
      floating += got.floating;
    }
    expect(offences).toEqual([]);
    // Both themes are walked, so the modal's one declaration is counted twice. This
    // workspace ships no card and no rail of its own — it reads the kit's sheets
    // for both — so the floating rung is the only one it writes. #531 adds nothing
    // here: a focused body answers with an outline, which is not a layer of the
    // shadow list, so the modal never has to re-state the rung it rests on. #902's
    // selection bar floats over the rows on the same drop, which makes 4.
    expect(floating).toBe(4);
  });

  /* #730 round 1, finding 1. Light draws every raised level with its line, and the
   * modal drew only its drop. Dark keeps the deep scrim as the modal's edge, so its
   * line stays invisible there. The line is read from the sheet on disk. */
  it('#730 draws the light modal line and keeps the dark modal without one', () => {
    const css = read('./Modal.css');
    const lineOf = (theme: string) => {
      const { vars } = cascadeFor(theme, [{ name: './Modal.css', css }]);
      const modal = boxShadowsIn(css).find((d: { selector: string }) => d.selector === '.rx-modal');
      const inset = (modal ? layersOf(modal.value) : [])
        .map((raw: string) => substitute(raw, vars).trim())
        .find((v: string) => v.startsWith('inset 0 0 0 1px '));
      return { line: inset?.slice('inset 0 0 0 1px '.length), edge: substitute('var(--float-edge)', vars).trim() };
    };
    const light = lineOf('light');
    expect(light.line).toBe(light.edge);
    expect(lineOf('dark').line).toBe('transparent');
  });

  /* Round 1's finding 4, on this side: a genuine drop parked in a custom property
   * this workspace declares, read by a declaration that looks like the treatment.
   * The gate passed this before the cascade above reached `react/src/*.css` —
   * `--rx-lift` resolved to nothing and the layer read as all zeros. The pair is
   * the proof: the plant is refused, and the same sheet without it is clean. */
  it('#314 sees a cast parked in a custom property this workspace declares', () => {
    const line = 'inset 0 0 0 1px var(--elev-edge, var(--float-edge-inner)), var(--elev-drop)';
    const planted = `.rx-modal {\n  --rx-lift: 0 12px 24px rgba(0,0,0,0.6);\n  box-shadow: var(--rx-lift), ${line};\n}\n`;
    const clean = `.rx-modal {\n  box-shadow: ${line};\n}\n`;

    const sheet = './Planted.css';
    const caught = walk([{ name: sheet, css: planted }], 'dark');
    // Line 3 is the box-shadow's own, not the line --rx-lift ends on.
    expect(caught.offences).toEqual([
      `${where(sheet)}:3 (dark)  .rx-modal { … var(--rx-lift) … }`,
    ]);
    expect(walk([{ name: sheet, css: clean }], 'dark').offences).toEqual([]);
  });

  /* Round 3's plant, on this side. `var(--elev-drop)` was counted by its spelling
   * and never read, and this workspace's `root: false` declarations lose to the
   * palette in winnersOf() — so a `:root` rule here re-pointed the kit's one
   * shadow at a tight dark cast and both gates stayed green. The pair again: the
   * plant is refused, the same sheet without it is clean. */
  it('#314 sees this workspace re-point the drop at :root', () => {
    const line = 'inset 0 0 0 1px var(--elev-edge, var(--float-edge-inner)), var(--elev-drop)';
    const sheet = './Planted.css';
    const drop = ':root { --elev-drop: 0 40px 80px rgba(0,0,0,0.9); }';
    const planted = `${drop}\n.rx-modal {\n  box-shadow: ${line};\n}\n`;
    const clean = `.rx-modal {\n  box-shadow: ${line};\n}\n`;

    expect(walk([{ name: sheet, css: planted }], 'dark').offences).toEqual([
      '(dark)  react/src/Planted.css  :root { --elev-drop: 0 40px 80px rgba(0,0,0,0.9) } — the '
      + 'palette is the only place this token is declared at :root, and a component sheet '
      + 'declaring it there changes a shadow every surface on that rung reads',
      '(dark)  var(--elev-drop) resolves to "0 40px 80px rgba(0,0,0,0.9)" — 1 layer, where the '
      + 'drop is two',
    ]);
    expect(walk([{ name: sheet, css: clean }], 'dark').offences).toEqual([]);
  });
  it('gives a table in the modal body the modal surface, not the base canvas', () => {
    const css = read('./Modal.css');
    for (const theme of ['dark', 'light']) {
      const { vars } = cascadeFor(theme, [{ name: './Modal.css', css }]);
      const panel = css.match(/\.rx-modal \{[^}]*background: ([^;]+);/)?.[1] ?? '';
      const table = css.match(/\.rx-modal__body \{[^}]*--table-bg: ([^;]+);/)?.[1] ?? '';
      expect(substitute(table, vars).trim()).toBe(substitute(panel, vars).trim());
    }
    const { vars } = cascadeFor('dark', [{ name: './Modal.css', css }]);
    expect(substitute('var(--bg-elevated)', vars).trim()).not.toBe(substitute('var(--bg)', vars).trim());
  });
});
