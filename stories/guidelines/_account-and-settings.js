import { loadGuideline } from './_markdown.js';
const content = await loadGuideline('account-and-settings.md', new URL('../../guidelines/account-and-settings.md', import.meta.url));
export const TITLE = content.title;
export const BLURB = content.blurb;
export const RULES = content.rules;
// The shape of a rule: AGENTS.md#the-guidelines-collection

// The account window portals over the whole page, so the specimens draw it at a small
// scale: the two-step edge and raised ground every kit overlay wears, around a real nav
// and real rows. The product behind it uses the block vocabulary of _the-page.js.
export const SPEC_CSS = `
  <style>
    .gas-shell { position: relative; height: 180px; display: flex; gap: 5px;
      border-radius: var(--radius-sm); overflow: hidden; }
    .gas-shell__rail { width: 40px; flex: none; border-radius: 3px; padding: 6px 5px;
      display: flex; flex-direction: column; gap: 6px;
      background: var(--surface);
      box-shadow: inset 0 0 0 1px var(--border); }
    .gas-shell__well { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 5px; }
    .gas-shell__bar { height: 18px; flex: none; border-radius: 3px;
      background: var(--surface);
      box-shadow: inset 0 0 0 1px var(--border); }
    .gas-shell__col { flex: 1; min-width: 0; border-radius: 3px; padding: 8px;
      display: flex; flex-direction: column; gap: 6px;
      background: var(--surface);
      box-shadow: inset 0 0 0 1px var(--border); }
    .gas-row { height: 6px; border-radius: 2px; flex: none;
      background: color-mix(in srgb, var(--muted) 45%, transparent); }
    .gas-row--cur { background: var(--accent); }
    .gas-ln { height: 5px; border-radius: 2px; flex: none;
      background: color-mix(in srgb, var(--muted) 45%, transparent); }
    .gas-ln--short { width: 44%; }
    .gas-ln--half { width: 62%; }

    /* What an overlay does to the page under it, at the same scale. */
    .gas-scrim { position: absolute; inset: 0; background: var(--scrim); }
    .gas-over { position: absolute; background: var(--bg-elevated);
      border: 1px solid var(--border-strong);
      box-shadow: inset 0 0 0 1px var(--elev-edge, var(--border)), var(--elev-drop);
      display: flex; gap: 6px; padding: 8px; }
    .gas-over__pane { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 6px; }

    /* A whole screen does not fit a 420px cell at life size, so both halves of the
       pair are drawn to scale: the product, the scrim, and the overlay's own shape. */
    .gas-frame { position: relative; height: 300px; display: flex; gap: 5px;
      border-radius: var(--radius-sm); overflow: hidden; }
    .gas-frame .gas-shell { height: 100%; flex: 1; }
    .gas-over--modal { inset: 14% 10%; border-radius: var(--radius-sm); }
    .gas-over__nav { width: 30%; flex: none; display: flex; flex-direction: column; gap: 6px;
      padding-right: 6px; border-right: 1px solid var(--border); }

    /* The account modal at life size, where the navigation is the subject: the panel's
       ground and edge, a head over it, the nav beside the pane. The drawn product goes
       under the scrim, because a scrim over nothing composites to a grey mat in light. */
    .gas-modal { position: relative; padding: var(--space-5) var(--space-4);
      border-radius: var(--radius-md); overflow: hidden; }
    .gas-modal__bg { position: absolute; inset: 0; }
    .gas-modal__bg .gas-shell { height: 100%; border-radius: 0; }
    /* Under a scrim the rail's accent dash names a page nobody is on, so it goes
       neutral wherever a scrim covers it. The overlay's own row is the "here". */
    .gas-modal__bg .gas-row--cur,
    .gas-frame .gas-shell__rail .gas-row--cur {
      background: color-mix(in srgb, var(--muted) 45%, transparent); }
    .gas-modal__panel { position: relative; border-radius: var(--radius-md); overflow: hidden;
      background: var(--bg-elevated);
      border: 1px solid var(--border-strong);
      box-shadow: inset 0 0 0 1px var(--elev-edge, var(--border)), var(--elev-drop); }
    .gas-modal__head { display: flex; align-items: center; justify-content: space-between;
      gap: var(--space-3); padding: var(--space-2) var(--space-2) var(--space-2) var(--space-4);
      border-bottom: 1px solid var(--border); }
    .gas-modal__title { margin: 0; font-family: var(--font-sans);
      font-weight: var(--weight-normal); font-size: var(--text-base); color: var(--text); }
    .gas-modal__body { display: flex; min-height: var(--gas-body, 300px); }
    /* The one-field don't shows a pane with a single row in it, so its body needs
       no room for five. The floor is the variable, not a second panel. */
    .gas-modal--short { --gas-body: 100px; }
    /* One body height across the pair, so the half with no navigation is cut where
       its scroll begins — the fault the rule is about, drawn rather than described. */
    .gas-modal--nav .gas-modal__body { height: 330px; min-height: 0; }
    /* The window with its navigation takes two thirds of the row, so its pane has the
       room to show every session whole. Its body grows past the shared height rather
       than cut a row. Stacked, each half takes the full width. why: #877, rev_410ee3d67d2b/d16 */
    .gc-rule[data-rule="nav"] .gc-pair { display: flex; flex-wrap: wrap; }
    .gc-rule[data-rule="nav"] .gc-cell[data-specimen="do"] { flex: 2 1 var(--gl-cell); }
    .gc-rule[data-rule="nav"] .gc-cell[data-specimen="dont"] { flex: 1 1 calc(var(--gl-cell) / 2); }
    .gas-modal--whole .gas-modal__body { height: auto; min-height: 330px; }
    /* The caption takes the card title's rank without being a heading: a specimen is
       a picture, and the document's outline is the rule headings. */
    .gas-modal__cap { font-family: var(--font-sans); font-size: var(--text-lg);
      font-weight: var(--weight-semibold); line-height: var(--leading-snug);
      color: var(--strong); margin-bottom: var(--space-1); }
    .gas-modal__nav { flex: 0 1 auto; min-width: 0; padding: var(--space-3) var(--space-2);
      border-right: 1px solid var(--border); }
    .gas-modal__pane { flex: 1 1 0; min-width: 0; padding: var(--space-4);
      display: flex; flex-direction: column; gap: var(--space-3); overflow: hidden; }

    /* Below the fold the pane has no room beside a column of names, so the navigation
       goes above it. */
    @media (max-width: 720px) {
      .gas-modal__body, .gas-modal--nav .gas-modal__body { display: block; height: auto; }
      .gas-modal__nav { width: auto; padding: var(--space-2);
        border-right: 0; border-bottom: 1px solid var(--border); }
      /* The rail's open column is wider than the drawn panel at 320, which clipped
         58px off every row. Each row takes the width it is given instead. */
      .gas-modal__nav .ui-nav--side { --ui-nav-col: 100%; }
      /* The panel at 320 is narrower than two of the five names, and this rule is
         about reading them, so a name too long for its row wraps rather than clips. */
      .gas-modal__nav .ui-nav__label { white-space: normal; }
    }

    .gas-acts { display: flex; justify-content: flex-end; gap: var(--space-3);
      margin-top: var(--space-4); }

    /* The account menu, in the flow and at its shipped width. A pair drawn at two
       heights stops being a comparison, so side by side both cells take the grid's
       shared row height rather than a floor, which stacked would print empty card. */
    .gc-cell:has(.gas-menu) > .gl-stage { flex: 1; }
    .gas-menu { display: flex; justify-content: center; }
    .gas-menu .acct { display: block; }
    .gas-menu .amenu { position: static; opacity: 1; visibility: visible;
      pointer-events: auto; transform: none; transition: none; }
  </style>`;
