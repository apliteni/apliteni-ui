import { loadGuideline } from './_markdown.js';
const content = await loadGuideline('button-labels.md', new URL('../../guidelines/button-labels.md', import.meta.url));
export const TITLE = content.title;
export const BLURB = content.blurb;
export const RULES = content.rules;
// The shape of a rule: AGENTS.md#the-guidelines-collection

export const SPEC_CSS = `
  <style>
    .gl-stage--row { display: flex; align-items: center; gap: var(--space-3); flex-wrap: wrap; }
    .gl-clause { display: flex; flex-direction: column; gap: var(--space-3); }
    .bl-square .ui-btn { border-radius: var(--radius-sm); }
    .bl-square .ui-input { border-radius: var(--radius-pill); }
    .bl-held { --bl-held: color-mix(in srgb, var(--accent) 22%, transparent); background: var(--bl-held); border-radius: 3px; box-shadow: 0 0 0 3px var(--bl-held); }
    .bl-square .ui-seg button { border-radius: var(--radius-pill); }
  </style>`;
