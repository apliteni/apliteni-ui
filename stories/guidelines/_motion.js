import { loadGuideline } from './_markdown.js';
const content = await loadGuideline('motion.md', new URL('../../guidelines/motion.md', import.meta.url));
export const TITLE = content.title;
export const BLURB = content.blurb;
// The shape of a rule: AGENTS.md#the-guidelines-collection
//
// Each pair is live: a kit button and the result it changes. Nothing moves on load, and
// the kit's reduced-motion net stops every motion on this page when a reader asks for less.

export const RULES = content.rules;

// The Do halves move with the kit's tokens and classes. The values a Don't writes out, 300ms
// and CSS `ease`, are the specimen's subject: the motion the rule forbids.
export const SPEC_CSS = `
  <style>
    .gm-demo { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-3); min-height: var(--tap-min, 44px); }
    .gm-result { min-width: 0; }
    .gm-count { font-variant-numeric: tabular-nums; }

    .gm-caret { display: inline-flex; transition: transform var(--dur-fast) var(--ease); }
    .gm-caret--slow { transition-duration: 300ms; }
    [aria-expanded="true"] .gm-caret { transform: rotate(180deg); }

    /* The kit's hover lands at once; this Don't fades it in over --dur-fast. */
    .gm-hover-fade.ui-btn { transition: background-color var(--dur-fast) var(--ease),
      border-color var(--dur-fast) var(--ease), color var(--dur-fast) var(--ease); }

    /* A panel slides in on the kit's surface curve; visibility steps on linear. */
    .gm-panel { transition: opacity var(--dur-med) var(--ease), transform var(--dur-med) var(--ease),
      visibility var(--dur-med) linear; }
    .gm-panel:not(.is-open) { opacity: 0; transform: translateX(var(--space-4)); visibility: hidden; }
    .gm-panel--ease { transition-timing-function: ease; }
  </style>`;
