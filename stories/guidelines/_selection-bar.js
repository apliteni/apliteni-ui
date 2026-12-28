import { loadGuideline } from './_markdown.js';
const content = await loadGuideline('selection-bar.md', new URL('../../guidelines/selection-bar.md', import.meta.url));
export const TITLE = content.title;
export const BLURB = content.blurb;
export const RULES = content.rules;
// The shape of a rule: AGENTS.md#the-guidelines-collection

// The bar's room sticks to the view's bottom on a page. In a picture it stays in the flow.
// The don't paints the bar with the table's surface, and no edge and no shadow. More's panel joins the
// flow, so the stage is as tall as what it shows. The Apply don't sets the button beside the list.
export const SPEC_CSS = `
  <style>
    .gl-stage--bar .ui-selection-room { position: static; }
    .gl-flat-bar .ui-selection-bar { background: var(--surface); border-color: transparent; box-shadow: none; }
    .gl-stage--menu .ui-dropdown { display: flex; flex-direction: column; align-items: flex-start; }
    .gl-stage--menu .ui-dropdown__panel { position: static; transform: none; margin-top: var(--space-2); }
    .gl-stage--apply { display: flex; flex-wrap: wrap; align-items: flex-start; gap: var(--space-2); }
  </style>`;
