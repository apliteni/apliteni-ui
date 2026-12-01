import { loadGuideline } from './_markdown.js';
const content = await loadGuideline('going-back.md', new URL('../../guidelines/going-back.md', import.meta.url));
export const TITLE = content.title;
export const BLURB = content.blurb;
export const RULES = content.rules;
// The shape of a rule: AGENTS.md#the-guidelines-collection

// Each specimen is a page in the shell's own parts: the link, the title row and the page's
// content under them, at the shell's steps. The stage draws the title in the page's own face
// at a size that fits the panel. A <p>, not an <h1>: one guideline page must not carry a
// dozen h1s.
export const SPEC_CSS = `
  <style>
    /* The shell column, at the stage's width and inset. */
    .gb-stage .gb-head { padding: 0; max-width: none; margin: 0; }
    .gb-head > .ui-btn { margin-bottom: var(--space-5); }
    .gb-title { flex: 1 1 auto; min-width: 0; margin: 0; font-family: var(--font-display); font-size: var(--text-xl);
      font-weight: var(--weight-bold); line-height: var(--leading-tight);
      letter-spacing: var(--tracking-tight); color: var(--strong); }
    .gb-page { display: grid; grid-template-columns: max-content minmax(0, 1fr); gap: var(--space-8); align-items: start; }
  </style>`;
