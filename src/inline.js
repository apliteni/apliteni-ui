// Inline CSS for server-render consumers (e.g. the strategy portal, which
// inlines stylesheets into the HTML it serves rather than linking them).
//
// Node reads the package's own .css files and returns them as strings. Import
// only what a page needs:
//
//   import { tokensCss, topbarCss, cssText } from '@apliteni/apliteni-ui/inline'
//
// Browser/bundler builds should import the .css directly ('@apliteni/apliteni-ui/css').
import { readFileSync } from 'node:fs';

const read = (rel) => readFileSync(new URL(`./${rel}`, import.meta.url), 'utf8');

// Tokens = brand primitives (synced from design-system) + base scale +
// dark/light + accent sub-themes. The single source for every `:root{ --… }`
// definition. brand.generated.css goes first so the cascade is right.
export const tokensCss =
  read('tokens/brand.generated.css') + '\n' +
  read('tokens/tokens.css') + '\n' +
  read('tokens/accents.css');

// Base reset, ambient glow, focus ring, default icon sizing.
export const baseCss = read('styles/base.css');

// Canonical topbar (same class names the portal already uses).
export const topbarCss = read('styles/topbar.css');

// Individual sheets.
export const styles = {
  base: baseCss,
  reducedMotion: read('styles/reduced-motion.css'),
  fieldZoom: read('styles/field-zoom.css'),
  tapZone: read('styles/tap-zone.css'),
  motion: read('styles/motion.css'),
  button: read('styles/button.css'),
  card: read('styles/card.css'),
  choiceCard: read('styles/choice-card.css'),
  rowCard: read('styles/row-card.css'),
  badge: read('styles/badge.css'),
  avatar: read('styles/avatar.css'),
  segmented: read('styles/segmented.css'),
  tile: read('styles/tile.css'),
  assistantDock: read('styles/assistant-dock.css'),
  tabs: read('styles/tabs.css'),
  input: read('styles/input.css'),
  fileDrop: read('styles/file-drop.css'),
  dropdown: read('styles/dropdown.css'),
  notificationPanel: read('styles/notification-panel.css'),
  tooltip: read('styles/tooltip.css'),
  nav: read('styles/nav.css'),
  back: read('styles/back.css'),
  drawer: read('styles/drawer.css'),
  confirm: read('styles/confirm.css'),
  commandPalette: read('styles/command-palette.css'),
  table: read('styles/table.css'),
  filterBar: read('styles/filter-bar.css'),
  pagination: read('styles/pagination.css'),
  stat: read('styles/stat.css'),
  chart: read('styles/chart.css'),
  empty: read('styles/empty.css'),
  callout: read('styles/callout.css'),
  coachmark: read('styles/coachmark.css'),
  code: read('styles/code.css'),
  topbar: topbarCss,
  footer: read('styles/footer.css'),
  layout: read('styles/layout.css'),
  success: read('styles/success.css'),
  loading: read('styles/loading.css'),
};

// Everything, in the same order as index.css. `tokensCss` first so cascade is right.
export const cssText = [
  tokensCss,
  styles.base,
  styles.reducedMotion,
  styles.fieldZoom,
  styles.motion,
  styles.button,
  styles.card,
  styles.choiceCard,
  styles.rowCard,
  styles.badge,
  styles.avatar,
  styles.segmented,
  styles.tile,
  styles.assistantDock,
  styles.tabs,
  styles.input,
  styles.fileDrop,
  styles.dropdown,
  styles.notificationPanel,
  styles.tooltip,
  styles.nav,
  styles.back,
  styles.drawer,
  styles.confirm,
  styles.commandPalette,
  styles.table,
  styles.filterBar,
  styles.pagination,
  styles.stat,
  styles.chart,
  styles.empty,
  styles.callout,
  styles.coachmark,
  styles.code,
  styles.topbar,
  styles.footer,
  styles.layout,
  styles.success,
  styles.loading,
  // Last in the list for the reason src/index.css imports it last: it opens a
  // gap a component sheet set, so it is read after every one of them.
  styles.tapZone,
].join('\n');
