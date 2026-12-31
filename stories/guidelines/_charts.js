import { loadGuideline } from './_markdown.js';
const content = await loadGuideline('charts.md', new URL('../../guidelines/charts.md', import.meta.url));
export const TITLE = content.title;
export const BLURB = content.blurb;
export const RULES = content.rules;
// The shape of a rule: AGENTS.md#the-guidelines-collection
import { CHART_CSS } from '../_chart.js';

// Each rule draws its own figures, so no Do repeats the plot of another rule. The halves
// of a pair share their data and differ in one decision.
//
// Every readout is rendered open, at the anchor the wiring would have measured, so the
// gates can read it. Those charts are fixed-size for the same reason: a readout placed in
// pixels has to sit on a chart drawn in pixels. The hosts carry no [data-tip-host], so the
// preview's wiring leaves the pictures be.
export const SPEC_CSS = `${CHART_CSS}
  <style>
    .gs-stage { position: relative; background: var(--bg); border-radius: var(--radius-lg); padding: var(--space-4); }

    /* The Don't of "Switch a chart to its table" stacks the chart above the
       table, so the chart keeps one step of room before the table's header. */
    .gd-chart { margin-bottom: var(--space-4); }
    .gd-report { display: flex; flex-direction: column; gap: var(--space-4); padding: var(--space-4);
      border-radius: var(--radius-lg); background: var(--bg); box-shadow: inset 0 0 0 1px var(--border); }
    /* The Don't of "Put the trend in the chart's head" sets the trend in the
       plot's top corner, where a chart without a head would carry it. */
    .gd-on-plot { position: relative; }
    .gd-on-plot > .gd-plot-trend { position: absolute; top: var(--space-2); right: var(--space-4); }
    .gh-stack { display: flex; flex-direction: column; gap: var(--space-4); }
    .gh-figure { margin: var(--space-2) 0 var(--space-4); font: var(--weight-semibold) var(--text-xl)/var(--line-section) var(--font-display);
      color: var(--strong); font-variant-numeric: tabular-nums; }
    /* The don't's readout is a line of ordinary card text, styled as the one it
       replaces would be — what is wrong with it is where it is. */
    .gh-inline { margin: var(--space-2) 0 0; font-size: var(--text-sm); line-height: var(--line-detail);
      font-weight: var(--weight-normal); color: var(--text);
      font-variant-numeric: tabular-nums; }
    .gg-name { fill: var(--text); font: var(--weight-normal) var(--text-xs)/1 var(--font-sans); }
    .gg-day { fill: var(--surface-3); }
    .gg-day--1 { fill: color-mix(in srgb, var(--accent) 30%, var(--surface)); }
    .gg-day--2 { fill: color-mix(in srgb, var(--accent) 55%, var(--surface)); }
    .gg-day--3 { fill: color-mix(in srgb, var(--accent) 78%, var(--surface)); }
    .gg-day--4 { fill: var(--accent); }
    .gg-open { fill: none; stroke: var(--strong); stroke-width: 2; }
    .gg-key { display: flex; align-items: center; gap: var(--space-1); margin-top: var(--space-3);
      font-size: var(--text-xs); color: var(--text); }
    .gh-room { padding-top: var(--space-16); }
    .gh-room--tall { padding-top: calc(var(--space-16) * 2); }
    /* A region that hides its overflow, the way a scrolling table or a clipped
       card body does, with less room above the tallest bar than a readout needs. */
    .gh-clip { overflow: hidden; border-radius: var(--radius-sm);
      box-shadow: inset 0 0 0 1px var(--border); padding: var(--space-8) var(--space-3) 0;
      /* A size container, so the phone clamp below reads the clip's own content
         width, inset included, instead of 100vw, which counts a vertical
         scrollbar the clip's box does not. */
      container-type: inline-size; }
    /* The open readouts sit at fixed pixel anchors, so on a phone the long one can
       reach past the column. Clamp it the way the wiring does: the horizontal
       translate is the smaller of the centred half-width and the distance that
       keeps the box inside the column, and max-width makes it wrap to the column.
       why: docs/foundations.md#boxes-below-the-page */
    @media (max-width: 560px) {
      .gh-host .ui-tip {
        max-width: calc(100vw - var(--space-10) * 2);
        translate: min(-50%, calc(100vw - var(--space-10) * 2 - var(--ui-tip-x) - 100%))
          calc(-100% - var(--ui-tip-gap));
      }
      .gh-host .ui-tip.is-below {
        translate: min(-50%, calc(100vw - var(--space-10) * 2 - var(--ui-tip-x) - 100%))
          var(--ui-tip-gap);
      }
      /* The clipping region's own side inset: a readout clamped to the page
         column would sit on the box's edge and lose its border under the clip's
         inset edge. Clamp it to the box's content, inset included. 100cqw is the
         clip's content-box width — the width behind the inset, and the scrollbar
         is already outside it, where 100vw counted the scrollbar too. */
      .gh-clip .gh-host .ui-tip {
        max-width: 100cqw;
        translate: min(-50%, calc(100cqw - var(--ui-tip-x) - 100%))
          calc(-100% - var(--ui-tip-gap));
      }
      .gh-clip .gh-host .ui-tip.is-below {
        translate: min(-50%, calc(100cqw - var(--ui-tip-x) - 100%))
          var(--ui-tip-gap);
      }
    }
  </style>`;
