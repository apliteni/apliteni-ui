import { loadGuideline, withSpecimens } from './_markdown.js';
const content = await loadGuideline('file-drop.md', new URL('../../guidelines/file-drop.md', import.meta.url));
export const TITLE = content.title;
export const BLURB = content.blurb;
// The shape of a rule: AGENTS.md#the-guidelines-collection
import { icon } from '../../src/assets/icons.js';

// Each pair is drawn at the width of a panel, because that is where a drop row
// lives: beside the list it feeds, not on a page of its own. The target is
// absolute, so every specimen that shows one holds it inside a frame.
export const SPEC_CSS = `
  <style>
    .gf-frame { background: var(--bg); border-radius: var(--radius-md);
      box-shadow: inset 0 0 0 1px var(--border); padding: var(--space-4); }
    .gf-panel { background: var(--surface); border-radius: var(--radius-md);
      box-shadow: inset 0 0 0 1px var(--border); padding: var(--space-4); }
    .gf-panel + .gf-rows, .gf-rows + .gf-panel { margin-top: var(--space-3); }
    .gf-panel + .gf-panel { margin-top: var(--space-3); }
    .gf-text { margin: 0; font: var(--weight-normal) var(--text-base)/var(--line-body) var(--font-sans); color: var(--text); }
    .gf-head { font: var(--weight-medium) var(--text-base)/var(--line-body) var(--font-sans); color: var(--strong); margin-bottom: var(--space-3); }
    .gf-rows__row { display: flex; justify-content: space-between; gap: var(--space-4);
      font: var(--weight-normal) var(--text-sm)/var(--line-compact) var(--font-sans); color: var(--text); padding-block: var(--space-1); }
    /* The kit ring, shown at rest, because a specimen cannot be focused. */
    .gf-ring { outline: var(--ring); outline-offset: var(--ring-offset); }
    /* The faults the page draws. They are written here because nothing in the kit
       emits them: the tall box is what a product draws for itself, and the kit's
       own field-sized picker is styled by the React workspace's sheet, which this
       Storybook does not load. */
    .gf-box { display: flex; flex-direction: column; align-items: center; gap: var(--space-2);
      padding: var(--space-6); border: 1px dashed var(--field-edge); border-radius: var(--radius-md);
      font: var(--weight-normal) var(--text-sm)/var(--line-compact) var(--font-sans); color: var(--text); text-align: center; }
    .gf-box__glyph { display: flex; padding: var(--space-3); border-radius: var(--radius-md); background: var(--surface-3); }
    .gf-box__glyph svg { width: 24px; height: 24px; }
    .gf-box .ui-btn { margin-top: var(--space-2); }
    .gf-card { margin-top: var(--space-3); background: var(--surface);
      border-radius: var(--radius-md); box-shadow: inset 0 0 0 1px var(--border); padding: var(--space-4);
      font: var(--weight-normal) var(--text-sm)/var(--line-compact) var(--font-sans); color: var(--text); }
    .gf-card .ui-drop__bar { margin-top: var(--space-2); }
    .gf-repeat { margin: var(--space-2) 0 0; font: var(--weight-normal) var(--text-sm)/var(--line-detail) var(--font-sans); color: var(--text); }
  </style>`;

const btn = (label, { size = 'sm', variant = 'secondary', glyph, ring, iconOnly } = {}) =>
  `<button type="button" class="ui-btn ui-btn--${variant}${size === 'md' ? '' : ` ui-btn--${size}`}`
  + `${iconOnly ? ' ui-btn--icon' : ''}${ring ? ' gf-ring' : ''}"${iconOnly ? ` aria-label="${label}"` : ''}>`
  + `${glyph ? `<span aria-hidden="true" style="display:inline-flex">${icon(glyph)}</span>` : ''}`
  + `${iconOnly ? '' : `<span class="ui-btn__label-slot"><span class="ui-btn__label">${label}</span></span>`}</button>`;

/** The two actions, drawn as the component draws them: both carry their word.
 *  `x` is on the kit's icon-only list for close and dismiss, and taking a file
 *  off a row is neither — the row stays and the file leaves it. Remove stays
 *  plain beside Retry's glyph: a dismissing action is not the committing one's
 *  peer. why: guidelines/button-labels.md */
const removeBtn = () => btn('Remove', { variant: 'ghost' });
const retryBtn = () => btn('Retry', { glyph: 'refresh' });

const NOTE = 'PDF or CSV, up to 10 MB';
const note = () => `<p class="ui-drop__note">${NOTE}</p>`;
const bar = (percent) => `<span class="ui-drop__bar" role="progressbar" aria-label="${NAME}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${percent}"><span style="width:${percent}%"></span></span>`;
const target = (words = 'Drop to upload') => `<div class="ui-drop__target">${words}</div>`;
const actions = (inner) => `<span class="ui-drop__actions">${inner}</span>`;

/** The row at rest: the picker and the accepted types, and nothing else. */
const restRow = (extra = '') =>
  `<div class="ui-drop__row">${btn('Upload', { glyph: 'upload' })}${note()}${extra}</div>`;

/** The name, cut the way the component cuts it: the stem gives way, the tail stays. */
const NAME = 'statement-08.pdf';
const fileName = () => `<span class="ui-drop__name" title="${NAME}">`
  + `<span class="ui-drop__stem">${NAME.slice(0, NAME.lastIndexOf('.'))}</span>`
  + `<span class="ui-drop__ext">${NAME.slice(NAME.lastIndexOf('.'))}</span></span>`;

/** The type tile: the quiet fill and the file kind, so the row says what it holds. */
const typeTile = () => `<span class="ui-drop__icon" aria-hidden="true">${icon('doc')}</span>`;

/** The second line: the size, or the word and percent while the upload is measurable. */
const metaLine = (words) => `<span class="ui-drop__meta">${words}</span>`;

/** A refused file's reason, on a line of its own under the name and the actions. */
const errorLine = (words) => `<span class="ui-drop__error" role="alert">${icon('alert')}<span>${words}</span></span>`;

/**
 * The file in hand is a two-line row: a 40px type tile, then the name over its
 * second line, then the actions. A measurable upload draws a full-width track
 * under them, and a refused file's reason takes the same full width.
 */
const fileRow = ({ meta = '', failed = false, acts = '', extra = '' } = {}) =>
  `<div class="ui-drop__row"><div class="ui-drop__file${failed ? ' ui-drop__file--failed' : ''}">
  ${typeTile()}<span class="ui-drop__text">${fileName()}${meta ? metaLine(meta) : ''}</span>${acts}${extra}</div></div>`;

/** Three statements already received, so a row has the list it feeds above it. */
const RECEIVED = [['statement-07.pdf', '241 KB'], ['statement-06.pdf', '236 KB']];
const rows = () => `<div class="gf-rows">${RECEIVED
  .map(([name, size]) => `<div class="gf-rows__row"><span>${name}</span><span>${size}</span></div>`)
  .join('')}</div>`;

const panel = (body, extra = '') =>
  `<div class="gf-panel${extra && ` ${extra}`}"><div class="gf-head">Statements</div>${body}</div>`;

/** The tall box this page is about, drawn as a product draws it. */
const bigBox = () => `<div class="gf-box">
  <span class="gf-box__glyph">${icon('upload')}</span>
  <div>Drop a file here</div>
  <div>or choose one from your device</div>
  ${btn('Choose file')}
</div>`;

export const RULES = withSpecimens(content.rules, [
  {
    id: 'one-row',
    doHtml: () => panel(`${rows()}<div class="ui-drop">${restRow()}</div>`),
    dontHtml: () => panel(`${rows()}${bigBox()}`),
  },
  {
    id: 'on-drag',
    // The accepting panel is the drop itself, so the target's edge is the panel's edge,
    // and the notes panel beside it stays in view. The Do target names what the panel
    // takes. With `over` false no file is over the page, so neither half paints a target.
    // why: #877, rev_410ee3d67d2b/d13
    doHtml: ({ over = true } = {}) => `<div class="gf-frame">${panel(`${rows()}${restRow()}${over ? target('Drop statement here') : ''}`, 'ui-drop')}
      <div class="gf-panel"><div class="gf-head">Account notes</div>
      <p class="gf-text">Statement imports leave these notes unchanged.</p></div></div>`,
    dontHtml: ({ over = true } = {}) => `<div class="gf-frame ui-drop">${panel(
      `${rows()}${restRow()}`,
    )}${rows()}${over ? target() : ''}</div>`,
  },
  {
    id: 'in-the-row',
    doHtml: () => panel(`${rows()}<div class="ui-drop">${fileRow({
      meta: 'Uploading 40% of 248 KB',
      extra: bar(40),
      acts: actions(removeBtn()),
    })}</div>`),
    dontHtml: () => panel(`<div class="ui-drop">${restRow()}</div>
      <div class="gf-card">statement-08.pdf<br>Uploading 40% of 248 KB${bar(40)}</div>${rows()}`),
  },
  {
    id: 'failure',
    doHtml: () => panel(`${rows()}<div class="ui-drop">${fileRow({
      meta: '248 KB',
      failed: true,
      acts: actions(retryBtn() + removeBtn()),
      extra: errorLine('Lost connection'),
    })}</div>`),
    dontHtml: () => panel(`${rows()}<div class="ui-drop"><div class="ui-drop__row">
      ${errorLine('Upload failed')}${btn('Upload', { glyph: 'upload' })}</div></div>`),
  },
  {
    id: 'button-path',
    doHtml: () => panel(`${rows()}<div class="ui-drop"><div class="ui-drop__row">${btn('Upload', { glyph: 'upload', ring: true })}${note()}</div></div>`),
    dontHtml: () => panel(`${rows()}<div class="ui-drop"><div class="ui-drop__row">
      <p class="ui-drop__note">Drag a file here</p></div></div>`),
  },
  {
    id: 'limits-once',
    doHtml: () => panel(`${rows()}<div class="ui-drop">${restRow()}</div>`),
    dontHtml: () => panel(`${rows()}<div class="ui-drop">${restRow()}</div>
      <p class="gf-repeat">${NOTE}</p>
      <p class="gf-repeat">${errorLine(NOTE)}</p>`),
  },
  {
    id: 'which-shape',
    doHtml: () => panel(`${rows()}<div class="ui-drop">${fileRow({
      meta: '248 KB',
      acts: actions(removeBtn()),
    })}</div>`),
    // The dialog asks nothing the row could not: one file, then Upload. It is
    // the React Modal's own markup, held open in the page flow.
    dontHtml: () => `<div class="gl-stage gl-stage--confirm"><div class="rx-modal" role="group" aria-label="Upload statement">
      <div class="rx-modal__head"><h2 class="rx-modal__title">Upload statement</h2>${btn('Close', { variant: 'ghost', glyph: 'x', iconOnly: true })}</div>
      <div class="rx-modal__body"><div class="ui-drop">${fileRow({
        meta: '248 KB',
        acts: actions(removeBtn()),
      })}</div></div>
      <div class="rx-modal__foot">${btn('Cancel', { size: 'md', variant: 'ghost' })}${btn('Upload', { size: 'md', variant: 'primary' })}</div>
    </div></div>`,
  },
]);
