import { loadGuideline } from './_markdown.js';
const content = await loadGuideline('the-page.md', new URL('../../guidelines/the-page.md', import.meta.url));
export const TITLE = content.title;
export const BLURB = content.blurb;
export const RULES = content.rules;
// The shape of a rule: AGENTS.md#the-guidelines-collection

export const REFERENCE_POLICY = 'code-free';

// The three limits the rules are stated in. They are here rather than in the
// prose because react/src/the-page.test.tsx measures the kit's own
// screens against these names — a number edited in the sentence and not in the
// gate is the drift this whole collection exists to stop.
export const LIMITS = { outline: 3, primary: 1, lede: 2 };

// The outline uses labels for heading levels.
export const SPEC_CSS = `
  <style>
    .tp-out { display: flex; flex-direction: column; gap: var(--space-2); }
    /* The rail's own ground, so the current row's plate shows as it does in the shell. */
    .tp-side { background: var(--bg); border-radius: var(--radius-md); padding: var(--space-2); }
    /* The shell's rail in a cell: it keeps its paint and gives up the window's height.
       It also stays on a phone, where the shell hides its own rail. */
    .tp-rail { display: block; min-height: 0; background: none; }
    .tp-rail .ui-app__rail { display: flex; position: static; height: auto; border-radius: var(--radius-md); }
    /* The avatar moved onto the names' edge: the symbol box and its gap. */
    .tp-rail.tp-av--off > .ui-app__rail .ui-app__user .ui-app__av { margin-inline-start: calc(var(--space-2) + var(--ui-app-av) + var(--space-2)); }
    .tp-out__row { display: flex; align-items: baseline; gap: var(--space-3);
      font: var(--weight-normal) var(--text-base)/var(--line-body) var(--font-sans); color: var(--text); }
    /* Rank chip, at the keyboard-shortcut rank: the same 12px mono, the detail
       line, and normal weight, so it reads as a note, not a heading. */
    .tp-out__rank { font-family: var(--font-mono); font-size: var(--text-xs);
      line-height: var(--line-detail); font-weight: var(--weight-normal); color: var(--text);
      border-radius: var(--radius-xs); padding: 1px 6px; flex: none; }
    .tp-out__row--2 { padding-left: var(--space-4); }
    .tp-out__row--3 { padding-left: var(--space-8); }
    .tp-out__row--4 { padding-left: var(--space-10); }
    .tp-out__row--bad .tp-out__rank { color: var(--pink);
      background: color-mix(in srgb, var(--pink) 16%, transparent); }


    /* The layout and width specimens. A shell cannot be photographed at life size in
       a 420px cell either, so these are drawn to scale: the rail, the band and the
       content column as blocks, and the page's content as the bars a reader skims.
       The ratio is true and the pixels are not, which the captions say. */
    .tp-lay { display: flex; gap: 5px; height: 150px; }
    .tp-lay__rail { width: 20px; flex: none; border-radius: 3px;
      background: var(--surface-2); box-shadow: inset 0 0 0 1px var(--border); }
    .tp-lay__well { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 5px; }
    .tp-lay__bar { height: 13px; flex: none; border-radius: 3px;
      background: var(--surface-2); box-shadow: inset 0 0 0 1px var(--border); }
    .tp-lay__col { flex: 1; min-width: 0; border-radius: 3px; padding: 7px;
      display: flex; flex-direction: column; gap: 5px;
      background: var(--surface); box-shadow: inset 0 0 0 1px var(--border); }
    .tp-lay__col--centered { width: 58%; margin-inline: auto; }
    .tp-lay__ln { height: 4px; border-radius: 2px; flex: none;
      background: color-mix(in srgb, var(--muted) 55%, transparent); }
    /* The one thing a too-narrow column does to a table: the last column leaves. */
    .tp-lay__col--clip { overflow: hidden; }
    .tp-lay__ln--over { width: 150%; flex: none; }

    /* The shell's parts drawn in a cell: the band and the main column keep their
       own paint, and give up the room and the stickiness a whole window gives them. */
    .tp-head { padding: 0; max-width: none; }
    .tp-screen { padding: 0; overflow: hidden; }
    .tp-screen .tp-head { padding: var(--space-4); }
    .tp-bar { position: static; height: 52px; padding-inline: var(--space-4); }
    .tp-rest { position: relative; height: 240px; overflow: hidden; }
    .tp-rest .ui-drawer { position: absolute; }
    .tp-rest .ui-drawer__panel { width: 70%; }

    .tp-acts { display: flex; gap: var(--space-2); flex-wrap: wrap; }
    .tp-rows { display: flex; flex-direction: column; gap: var(--space-4); }

    /* One ink, and size carries the rank. Every text below is var(--text), and
       every size is a row of the table in docs/foundations.md#labels-and-titles
       rather than a number of this page's own: page-title, section, body,
       caption. The selectors
       belong to stories/guidelines/_layout.js, which draws sixteen other
       guideline pages, so they are restated here — after it — and only this page
       moves. The caption claims its rank in a note, which #310 taught the gate to
       read on a story; noting the three above it is that sweep's next step.
       why: #298, decided by Artur on 2026-09-13 */
    .gc > h1 { font-size: var(--text-2xl); font-weight: var(--weight-bold);
      line-height: var(--line-page); color: var(--text); }
    .gc-imperative { font-size: var(--text-xl); font-weight: var(--weight-semibold);
      line-height: var(--line-section); color: var(--text); }
    /* --prose-body, because the why is body size now; the shared sheet's
       --prose-dense is the step for prose set below 13px. The top margin is what
       one ink costs: the shared sheet leaves 0px under a caption, which ink used
       to separate and no longer does. --space-3 is the step the imperative gives
       on the other side of the figure and is larger than the --space-2 a cell
       gives its caption, so the caption's bond upward stays the tighter of the
       two; it collapses on a rule with no specimen pair.
       why: #298 — the caption's own rank arrived in #310 */
    .gc-why { font-size: var(--text-base); font-weight: var(--weight-normal);
      line-height: var(--line-body); color: var(--text);
      margin-block-start: var(--space-3);
      max-width: var(--prose-body); }
    /* The caption's own row, #310: 13px at the body's weight, so the smaller
       line under a specimen stops reading as the bolder of the two. Not the
       label's --muted ink either — one ink on this page. The leading is written
       out because the rank takes the detail line and the shared sheet's shorthand
       pinned 1.55: dropping the property here would leave that number standing. */
    .gc-cell__cap {
      /* rank: caption */
      font-size: var(--text-sm); font-weight: var(--weight-normal);
      line-height: inherit; color: var(--text); }

    /* The width exception: the form's track holds at most the reading column, the sidebar
       one third of the page, and the two stack below the 860px breakpoint. */
    .tp-tab { display: grid; grid-template-columns: minmax(0, 2fr) minmax(0, 1fr); gap: var(--space-5); align-items: start; }
    .tp-tab > :first-child { max-width: var(--measure); }
    .tp-form { display: flex; flex-direction: column; gap: var(--space-4); }
    .tp-acts--stack { flex-direction: column; }
    @media (max-width: 860px) { .tp-tab { grid-template-columns: minmax(0, 1fr); } }
    .gc-exception { margin-top: var(--space-4); }

    /* The branded-ground specimen: the auth page shrunk to a cell, so the dialog
       and the ground it stands on are both on the card without a viewport. */
    .tp-auth { min-height: 0; height: 230px; padding: var(--space-4); place-items: start; }
    .tp-auth-card { max-width: 100%; padding: var(--space-4); }
    .tp-on-ground { position: absolute; top: var(--space-3); right: var(--space-3); }
  </style>`;

// Two limits the same gate walks that this page does not draw. They are not
// decisions anybody takes per screen — the kit has already taken them, and a
// designer looking at a mock cannot break either one — so what they guarantee
// is stated in docs/components/page-structure.md#page-shell, and the ids stay here because
// react/src/the-page.test.tsx keys one check to each.
export const GATED_ELSEWHERE = [
  { id: 'shell', states: 'An application page is the shell’s, and it draws one main region.' },
  { id: 'navs', states: 'Every navigation landmark is named, and no two on a page share a name.' },
];
