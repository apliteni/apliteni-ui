# Design evidence

This branch is a design artifact. It must not merge. No kit source changed.

The audience edits a short repository list. The main action saves the edited list. The title leads, followed by fields, Add row, and Save.

The selection criteria were compact rows, removal beside each field, existing kit paint, and operation at all requested widths.

## Composition

- Cards: Separate a short list with space, from `guidelines/cards.md`.
- Remove: Quiet destructive buttons, from `guidelines/destructive-actions.md`.
- EmptyState: Explain what is missing and show the next step, from `guidelines/empty-states.md`.
- Glyphs: The brief explicitly requests an icon remove button. Remove is absent from the closed list in `guidelines/iconography.md`.

The last point needs a kit policy decision before implementation. This design follows the explicit brief and does not change that policy.

The existing card row stacks children below 560px. A nested grid keeps the field and button together without changing the card class.

The row gap uses `--space-3`, which resolves to 12px. The default accent is Nebula. No accent attribute is set.

The prototype changes the root scrollbar gutter only to prevent capture clipping. Its other CSS places components. It adds no paint, type, or motion.

The kit supplies the Lucide trash, plus, folder, and close glyphs. Google Fonts supplies IBM Plex Sans and Poppins.

## Checks

Self-review used `design/references/app-screens.md`. All requested views show the fields beside their remove buttons. Both variants use the same empty state.

The browser walk checked add, remove, Cancel recovery, Save, and reopening for each variant. All passed. Values stay in memory only.

Sixteen axe scans reported zero violations. Each scan left button-label contrast incomplete because kit label layers overlap. This is not a full contrast pass.

The DOM slop scan flags Add row, which the brief requires. It also reads unused styles in the full kit bundle and cannot read remote fonts.

The placeholder warning concerns the required repository-name example, not real data. The unused rules are `.ui-hero__title .grad`, `.ui-proposed__text`, and `.ui-drop--page`.

The rendered review found no added decoration. The screenshots retain the kit's initial focus. Focus after add or remove is outside this design.

`stories/story-css.test.js` passed. `react/src/story-css.test.ts` passed through Vitest. These gates do not cover the prototype folder.

`make check` stopped at the font URL inventory: 19 URLs found, 17 expected. The two prototype HTML files add the URLs.

No kit test inventory was changed for this branch. Storybook and the site build passed. The separate React suite ended with exit 143 before it produced a test result. Its result is unverified.

Device captures use Chromium viewport sizes. Real touch devices, 200% text, long names, and server validation are not verified.

The branch commits passed the repository secret scan.

## Rebuild

From the repository root, run `npm ci`, then `node .design/1152/build.mjs`.
