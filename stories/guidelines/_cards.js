import { loadGuideline } from './_markdown.js';
const content = await loadGuideline('cards.md', new URL('../../guidelines/cards.md', import.meta.url));
export const TITLE = content.title;
export const BLURB = content.blurb;
export const RULES = content.rules;
// The shape of a rule: AGENTS.md#the-guidelines-collection

// Layout glue only: a row of cards, a stack of cards and a column of a page. Every card,
// row, section and line is the kit's own.
export const SPEC_CSS = `
  <style>
    .gl-cards { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--space-5); }
    .gl-cards--one { grid-template-columns: minmax(0, 1fr); }
    @media (max-width: 560px) { .gl-cards { grid-template-columns: minmax(0, 1fr); } }
    .gl-cards--top { align-items: start; }
  </style>`;
