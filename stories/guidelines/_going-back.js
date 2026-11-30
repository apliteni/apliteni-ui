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
    /* The link's label starts on the title's edge and the chevron hangs to its left:
       the link's start padding, the 16px glyph and the gap, given back. The target
       keeps its size. The stage and the rail gap grow by the same amount, so the hung
       link and its hover ground stay inside them. why: #877, rev_410ee3d67d2b/d15 */
    .gb-head > .ui-back { margin-inline-start: calc(-1 * (var(--space-2) + 16px + var(--space-1))); }
    .gb-stage { padding-inline: var(--space-8); }
    .gb-title { flex: 1 1 auto; min-width: 0; margin: 0; font-family: var(--font-display); font-size: var(--text-xl);
      font-weight: var(--weight-bold); line-height: var(--leading-tight);
      letter-spacing: var(--tracking-tight); color: var(--strong); }
    .gb-page { display: grid; grid-template-columns: max-content minmax(0, 1fr); gap: var(--space-8); align-items: start; }
  </style>`;
