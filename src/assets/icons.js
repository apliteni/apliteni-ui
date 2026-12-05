// Line-icon set — 24×24, stroke=currentColor, 1.7 weight, round caps/joins,
// Lucide house style. Delivery is inline SVG strings, so there is no runtime
// dependency and every glyph inherits `currentColor`.
//
// Each value is the INNER markup; icon() wraps it in the shared <svg>. Glyphs
// are grouped by domain — the flat ICONS map is what icon() looks up, and
// iconCategories drives the Storybook grid.
//
// Naming, grouping and provenance, and the gates that hold them:
// Use Lucide paths and name each glyph for what it depicts.
import { esc } from '../html.js';
const NAV = {
  chevronDown: '<path d="M6 9l6 6 6-6" stroke-linecap="round" stroke-linejoin="round"/>',
  chevronUp: '<polyline points="18 15 12 9 6 15"/>',
  chevronLeft: '<polyline points="15 18 9 12 15 6"/>',
  chevronRight: '<path d="M9 18l6-6-6-6" stroke-linecap="round" stroke-linejoin="round"/>',
  // Lucide chevrons-left: the pager's First step (#953).
  chevronsLeft: '<path d="m11 17-5-5 5-5"/><path d="m18 17-5-5 5-5"/>',
  arrowRight: '<path d="M5 12h14M12 5l7 7-7 7" stroke-linecap="round" stroke-linejoin="round"/>',
  arrowLeft: '<path d="M19 12H5M12 19l-7-7 7-7" stroke-linecap="round" stroke-linejoin="round"/>',
  arrowUp: '<line x1="12" y1="19" x2="12" y2="5"/><polyline points="5 12 12 5 19 12"/>',
  arrowDown: '<line x1="12" y1="5" x2="12" y2="19"/><polyline points="19 12 12 19 5 12"/>',
  menu: '<path d="M3 12h18M3 6h18M3 18h18" stroke-linecap="round"/>',
  x: '<path d="M18 6L6 18M6 6l12 12" stroke-linecap="round"/>',
  externalLink: '<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>',
  home: '<path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/>',
  search: '<path d="M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z" stroke-linecap="round"/>',
  compass: '<circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/>',
  globe: '<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>',
};

const ACTIONS = {
  plus: '<path d="M12 5v14M5 12h14" stroke-linecap="round"/>',
  minus: '<path d="M5 12h14" stroke-linecap="round"/>',
  check: '<path d="M20 6L9 17l-5-5" stroke-linecap="round" stroke-linejoin="round"/>',
  // Lucide check-check: a menu panel head's Mark all read (#970).
  checkCheck: '<path d="M18 6 7 17l-5-5"/><path d="m22 10-7.5 7.5L13 16"/>',
  // Lucide archive: a menu panel row's Archive (#970).
  archive: '<rect width="20" height="5" x="2" y="3" rx="1"/><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8"/><path d="M10 12h4"/>',
  edit: '<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>',
  copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  trash: '<path d="M3 6h18M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M7 10l5 5 5-5"/><path d="M12 15V3"/>',
  upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M17 8l-5-5-5 5"/><path d="M12 3v12"/>',
  share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/>',
  refresh: '<path d="M23 4v6h-6"/><path d="M1 20v-6h6"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>',
  filter: '<path d="M22 3H2l8 9.46V19l4 2v-8.54L22 3z"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
  moreHorizontal: '<circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/>',
  moreVertical: '<circle cx="12" cy="12" r="1"/><circle cx="12" cy="5" r="1"/><circle cx="12" cy="19" r="1"/>',
  code: '<path d="M16 18l6-6-6-6M8 6l-6 6 6 6"/>',
  droplet: '<path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/>',
  type: '<polyline points="4 7 4 4 20 4 20 7"/><line x1="9" y1="20" x2="15" y2="20"/><line x1="12" y1="4" x2="12" y2="20"/>',
};

const STATUS = {
  circleCheck: '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><path d="M22 4L12 14.01l-3-3"/>',
  circleAlert: '<circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>',
  alert: '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><path stroke-linecap="round" d="M12 9v4"/><path stroke-linecap="round" d="M12 17h.01"/>',
  info: '<circle cx="12" cy="12" r="10"/><path stroke-linecap="round" d="M12 16v-4"/><path stroke-linecap="round" d="M12 8h.01"/>',
  bell: '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>',
  clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  // Lucide eye and eye-off (lucide-static 1.87.0): a field's show and hide actions (#979).
  eye: '<path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/>',
  eyeOff: '<path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.8 10.8 0 0 1-1.444 2.49"/><path d="M14.084 14.158a3 3 0 0 1-4.242-4.242"/><path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143"/><path d="m2 2 20 20"/>',
  lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  unlock: '<rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
  key: '<path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4"/>',
  star: '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
  heart: '<path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>',
  circleX: '<circle cx="12" cy="12" r="10"/><path d="M15 9l-6 6M9 9l6 6"/>',
  target: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
  sun: '<circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>',
  moon: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>',
};

const DATA = {
  card: '<rect x="1" y="4" width="22" height="16" rx="2" ry="2"/><line x1="1" y1="10" x2="23" y2="10"/>',
  wallet: '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
  chart: '<line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/>',
  trendingUp: '<polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/>',
  trendingDown: '<polyline points="23 18 13.5 8.5 8.5 13.5 1 6"/><polyline points="17 18 23 18 23 12"/>',
  table: '<path d="M9 3H5a2 2 0 0 0-2 2v4m6-6h10a2 2 0 0 1 2 2v4M9 3v18m0 0h10a2 2 0 0 0 2-2V9M9 21H5a2 2 0 0 1-2-2V9m0 0h18"/>',
  database: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/>',
  layers: '<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>',
  cube: '<path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/>',
  bolt: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
  grid: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>',
  layout: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/>',
  monitor: '<rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/>',
};

const FILES = {
  doc: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/>',
  // Lucide file-spreadsheet: a file's type tile in the upload row (#987).
  sheet: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M8 13h2"/><path d="M14 13h2"/><path d="M8 17h2"/><path d="M14 17h2"/>',
  // Lucide file-video: a file's type tile in the upload row (#987).
  video: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="m10 11 5 3-5 3v-6Z"/>',
  // Lucide file-audio: a file's type tile in the upload row (#987).
  audio: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M2 18a3 3 0 0 0 3-3V9a3 3 0 0 1 6 0v6a3 3 0 0 0 6 0V6"/>',
  folder: '<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>',
  image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/>',
  play: '<polygon points="5 3 19 12 5 21 5 3"/>',
  pause: '<rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/>',
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
};

const COMMS = {
  mail: '<path d="M4 4h16c1.1 0 2 .9 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6c0-1.1.9-2 2-2z"/><path d="M22 6l-10 7L2 6"/>',
  chat: '<path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>',
  phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>',
  user: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>',
  plug: '<path d="M12 22v-5"/><path d="M15 8V2"/><path d="M17 8a1 1 0 0 1 1 1v4a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1z"/><path d="M9 8V2"/>',
  sparkle: '<path d="M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z"/><path d="M20 2v4"/><path d="M22 4h-4"/><circle cx="4" cy="20" r="2"/>',
};

const BRAND = {
  github: '<path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22"/>',
  linkedin: '<path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"/><rect x="2" y="9" width="4" height="12"/><circle cx="4" cy="4" r="2"/>',
};

const ICONS = { ...NAV, ...ACTIONS, ...STATUS, ...DATA, ...FILES, ...COMMS, ...BRAND };

// Category order + membership for the Storybook grid. Names stay in sync with
// the group consts above, so a new glyph is catalogued the moment it's added.
export const iconCategories = [
  { name: 'Navigation', names: Object.keys(NAV) },
  { name: 'Actions', names: Object.keys(ACTIONS) },
  { name: 'Status', names: Object.keys(STATUS) },
  { name: 'Finance & data', names: Object.keys(DATA) },
  { name: 'Media & files', names: Object.keys(FILES) },
  { name: 'Communication', names: Object.keys(COMMS) },
  { name: 'Brand', names: Object.keys(BRAND) },
];

// Every glyph the kit ships is DECORATIVE: it repeats meaning the control's own
// text or aria-label already carries. So icon() always emits `aria-hidden="true"`
// (never announced) + `focusable="false"` (never a stray tab stop in legacy IE/
// Edge), exactly like the hand-written SVGs elsewhere in the kit.
//
// The corollary is a rule, not a suggestion: an icon-only control must name
// itself — button({ iconOnly }) does it from `label`, everything else needs an
// explicit aria-label. There is no `icon(name, cls, label)` escape hatch on
// purpose; a named graphic would let a caller hang a control's only accessible
// name off a decorative glyph, which is what we just fixed.
export const icon = (name, cls = '') =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"${cls ? ` class="${esc(cls)}"` : ''}>${ICONS[name] || ''}</svg>`;

export const iconNames = Object.keys(ICONS);

// Which controls may be an icon and nothing else — a closed list, not a
// judgement call in review.
//
// The accessibility half was already held: every glyph is aria-hidden, so
// button({ iconOnly }) names itself from `label`. That says a nameless icon
// button cannot ship; it never said when a wordless one SHOULD. This does.
//
// A control whose action is on this list may drop its visible text. Everything
// else carries a label — including glyphs that feel obvious in isolation, like
// `gear` or `externalLink`, because a reader meets them one at a time and a
// toolbar is not a legend. Adding an entry is a decision recorded here, which
// is the point: the alternative rules read well and could not be gated.
//
// Guidelines / Button labels states the three tests an entry passes: the glyph is
// learned everywhere, its action is on this list, and the control keeps a name
// assistive technology reads and a hover shows. button({ iconOnly }) writes
// `aria-label` and `title` together, so a control built from the list below has
// both — and neither reaches a keyboard reader who is not running one.
//
// The shell's folded-rail links and its sidebar toggle are the stated exception:
// they show the label itself beside the glyph on hover and on focus, so they carry
// no `title` — stories/apps/shell-rail.test.js holds them to that. They are a
// separate decision about the shell's own chrome, not entries that passed the
// tests above.
//
// `filter` — Lucide's funnel — fails the first test. Depicting a thing is not the
// fault; `copy` is on this list and depicts one too. The kit reads the funnel alone
// as not saying whether the control filters, sorts or exports — its own inference
// from the sources in docs/foundations.md, not a measured recognition finding.
// See #565.
export const iconOnlyAllowed = {
  // A field's clear action joined close and dismiss on #979: the cross at the end of a field
  // empties that field and nothing else.
  x: 'close or dismiss, or clear a field',
  copy: 'copy to clipboard',
  moreHorizontal: 'overflow menu',
  moreVertical: 'overflow menu',
  chevronDown: 'expand or collapse',
  chevronUp: 'expand or collapse',
  // Added by Artur's review of the Finance report, #505: a report's export is a
  // standing offer sat next to the filters that narrow it, and the tray-and-arrow
  // is the glyph a reader has already met doing this everywhere else. The entry
  // is the decision — review did not infer it from the glyph looking obvious.
  download: 'export or download the rows',
  // The phone shell's menu control, decided in #592: below 720px the icon strip goes away
  // and one button opens the full navigation in a drawer. The three-bar glyph is the
  // reader's own mark for this action.
  menu: 'open the navigation drawer',
  // A document viewer's page and zoom steps, chosen by Artur on #736: a slim row of
  // steppers either side of the readout they move, so the readout names the action.
  // The phone account window's back button, chosen by Artur on #885: the head row of a
  // section goes back to the screen of sections.
  chevronLeft: 'step to the previous page, or back to the list of sections',
  chevronRight: 'step to the next page',
  // The steps pager's First step, decided by Artur on #953: the photo of the finance2 pager.
  chevronsLeft: 'step to the first page',
  minus: 'zoom out',
  // Add beside a named group title, decided by Artur on #987: a round button at the end
  // of the title row adds one item to that group, such as Add account beside Accounts.
  // Only there: the title names what it adds. Its name and hover title say it in full.
  plus: 'zoom in, or add an item to the named group beside it',
  // A chart card's view switch, decided by Artur on #742: the bars and the grid
  // are the two views themselves, side by side in one toolbar at the card's corner.
  chart: 'show the values as a chart',
  table: 'show the values as a table',
  // A list's Table and Board switch, decided by Artur on #832 (rev_4f729c7b8624/d16).
  // The kit has no board glyph; the grid of four squares is the nearest one.
  grid: 'show the items as a board',
  // A proposed value's apply, decided by Artur on #888 (rev_e1c16afad190/d25): "Get back
  // the checkmark instead of Apply text". The bare check confirms, beside the value it applies.
  check: 'apply a proposed value',
  // A guideline rule's link glyph, decided by Artur on #877 (rev_3ef54a8b4229/d4): a press
  // copies the rule's address, and the glyph sits beside the heading it links to.
  link: 'copy the address of a section',
  // A menu panel head's two actions, decided by Artur on #970: the head of a notifications
  // panel has no room for words beside its title. Only a menu panel head may carry them;
  // iconOnlyPanelHead below holds that, and stories/guidelines/iconography.test.js reads it.
  checkCheck: 'mark every item read, in a menu panel head',
  gear: 'open the preferences, in a menu panel head',
  // A menu panel row's Archive, decided by Artur on #970 round 4: "always visible", and a
  // wordless button in the kit. Only a row with parts may carry it; iconOnlyPanelRow holds that.
  archive: 'archive a notification, at the end of a menu panel row',
  // A field's show and hide actions, chosen by Artur on #979: the eye at the end of a
  // password field shows the value, and the crossed eye hides it again.
  eye: 'show the value of a field',
  eyeOff: 'hide the value of a field',
};

// The glyphs above that only a menu panel head may carry wordless (#970). React Dropdown's
// `head` action type names exactly these, and the gate refuses them at any other call site.
export const iconOnlyPanelHead = ['checkCheck', 'gear'];

// The glyph above that only a menu panel row with parts may carry wordless (#970): React
// Dropdown's row draws it, and the gate refuses it at any other call site.
export const iconOnlyPanelRow = ['archive'];

// The word a wordless control's name may open with. The list above says which
// ACTIONS may drop their text; without this, a glyph on it carries any action a
// caller likes — `copy` for Duplicate, `x` for Cancel — and the gate stays green,
// which is what #566's review found. The opening word, not the whole name, so
// "Copy project ID" is Copy naming what it copies.
// stories/guidelines/iconography.test.js reads call sites against both maps.
export const iconOnlyNames = {
  x: ['close', 'dismiss', 'clear'],
  copy: ['copy'],
  moreHorizontal: ['more'],
  moreVertical: ['more'],
  chevronDown: ['expand', 'collapse', 'show', 'hide'],
  chevronUp: ['expand', 'collapse', 'show', 'hide'],
  // The report's export, #505. Export is the word the kit's own call sites open
  // with; download is the reader's other name for the same action, and the glyph
  // depicts it, so a consumer naming it that way is not borrowing the tray for
  // something else.
  download: ['export', 'download'],
  menu: ['menu'],
  chevronLeft: ['previous', 'sections'],
  chevronRight: ['next'],
  chevronsLeft: ['first'],
  minus: ['zoom'],
  plus: ['zoom', 'add'],
  chart: ['chart'],
  table: ['table'],
  grid: ['board'],
  check: ['apply'],
  link: ['copy'],
  checkCheck: ['mark'],
  gear: ['preferences'],
  archive: ['archive'],
  eye: ['show'],
  eyeOff: ['hide'],
};

// What a glyph means when a component picks it for the reader rather than a
// caller naming it. Two rules hold the map together:
//
//   a CIRCLED glyph is a state the system is in — circleCheck, circleX,
//   circleAlert. It is reported to you and you cannot click it.
//   a BARE glyph is an action you can take — x dismisses, check confirms,
//   trash deletes.
//
// That split is what a danger toast needed: it used to render the same bare `x`
// twice, once meaning "this failed" and once meaning "make this go away". The
// bare x is now reserved for the close button, and status took the circle
// family the kit was already shipping and never using.
export const iconMeanings = {
  circleCheck: 'a state: it succeeded',
  circleX: 'a state: it failed',
  circleAlert: 'a state: it needs attention',
  info: 'a state: something worth knowing, no action required',
  bolt: 'a state: it happened, with no verdict attached',
  x: 'an action: close or dismiss this, or clear a field',
  check: 'an action: confirm this',
  trash: 'an action: delete this',
};

export const sun = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
export const moon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>';
