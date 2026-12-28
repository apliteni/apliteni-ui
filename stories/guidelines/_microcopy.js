import { loadGuideline } from './_markdown.js';
const content = await loadGuideline('microcopy.md', new URL('../../guidelines/microcopy.md', import.meta.url));
export const TITLE = content.title;
export const BLURB = content.blurb;
export const RULES = content.rules;
// The shape of a rule: AGENTS.md#the-guidelines-collection

// The printed name sits under its control: a label in the card title's ink, then the
// words a screen reader says, so the pair reads as a caption to the row above it.
export const SPEC_CSS = `
  <style>
    .gm-name { margin: var(--space-2) 2px 0; font-family: var(--font-sans); font-size: var(--text-sm);
      line-height: var(--line-detail); font-weight: var(--weight-normal); }
    .gm-name dt { color: var(--strong); font-weight: var(--weight-semibold); }
    .gm-name dd { margin: var(--space-1) 0 0; color: var(--text); }
    .gm-row { display: flex; gap: var(--space-3); flex-wrap: wrap; }
  </style>`;
