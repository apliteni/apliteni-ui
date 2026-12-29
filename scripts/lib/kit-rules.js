// why: docs/foundations.md#a-field-is-16px-on-a-touch-screen
import {
  FIELD_MIN, TARGET_MIN, TAP_MIN, RING_MIN, DISABLED_MIN, TAP_EXEMPT,
} from '../../stories/guidelines/_accessibility-floor.js';
import { parseColour, luminance, ratio, hasOwnText } from '../../stories/lib/contrast.js';

export const SIZES = [
  { name: 'phone', width: 390, height: 844 },
  { name: 'tablet', width: 820, height: 1180 },
  { name: 'laptop', width: 1280, height: 800 },
];

const TYPELESS = ['button', 'checkbox', 'color', 'file', 'hidden', 'image', 'radio', 'range', 'reset', 'submit'];
const INTERACTIVE = [
  'button', 'a[href]', 'input', 'select', 'textarea', 'summary',
  '[role="button"]', '[role="link"]', '[role="tab"]', '[role="switch"]',
  '[role="checkbox"]', '[role="radio"]', '[role="menuitem"]', '[role="option"]',
  '[role="menuitemcheckbox"]', '[role="menuitemradio"]',
].join(', ');
const FOCUSABLE = `${INTERACTIVE}, [tabindex], [contenteditable="true"]`;
const PAPER = [255, 255, 255, 1];
const TAP_TOKENS = ['--tap-min', '--tap-aa', '--tap-clear-x', '--tap-clear-y'];

const describe = (el) => {
  const cls = typeof el.className === 'string' ? el.className.trim().split(/\s+/)[0] : '';
  const label = (el.getAttribute('aria-label') || (el.textContent || '').replace(/\s+/g, ' ').trim()).slice(0, 32);
  return [el.tagName.toLowerCase(), cls ? `.${cls}` : '', label ? `"${label}"` : ''].filter(Boolean).join(' ');
};

const shown = (el) => {
  const cs = getComputedStyle(el);
  if (cs.display === 'none' || cs.visibility === 'hidden') return false;
  if (Number(cs.opacity || '1') === 0) return false;
  return !el.closest('[hidden], [aria-hidden="true"], [inert]');
};

const painted = (el) => {
  if (getComputedStyle(el).visibility === 'hidden') return false;
  for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
    const cs = getComputedStyle(n);
    if (cs.display === 'none' || Number(cs.opacity || '1') === 0) return false;
  }
  return true;
};

const drawn = (el) => {
  const box = el.getBoundingClientRect();
  return box.width >= 1 || box.height >= 1;
};

const unavailable = (el) => el.disabled || el.getAttribute('aria-disabled') === 'true';

const factor = (token) => (String(token).endsWith('%') ? parseFloat(token) / 100 : parseFloat(token));

const effectiveScale = (el) => {
  let combined = new DOMMatrixReadOnly();
  let zoom = 1;
  for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
    const cs = getComputedStyle(n);
    let own = new DOMMatrixReadOnly();
    if (cs.scale && cs.scale !== 'none') {
      const [sx, sy = sx, sz = 1] = cs.scale.trim().split(/\s+/).map(factor);
      own = own.scale(sx, sy, sz);
    }
    if (cs.transform && cs.transform !== 'none') own = own.multiply(new DOMMatrixReadOnly(cs.transform));
    combined = own.multiply(combined);
    const z = factor(cs.zoom);
    if (Number.isFinite(z) && z > 0) zoom *= z;
  }
  return zoom * Math.min(
    Math.hypot(combined.m11, combined.m12, combined.m13),
    Math.hypot(combined.m21, combined.m22, combined.m23),
  );
};

const over = (src, dst) => {
  const a = src[3] + dst[3] * (1 - src[3]);
  if (a === 0) return [0, 0, 0, 0];
  return [0, 1, 2].map((i) => (src[i] * src[3] + dst[i] * dst[3] * (1 - src[3])) / a).concat(a);
};

const seen = (node, ink, inside) => {
  let px = ink || [0, 0, 0, 0];
  for (let n = node; n && n.nodeType === 1; n = n.parentElement) {
    const cs = getComputedStyle(n);
    if (cs.backgroundImage && cs.backgroundImage !== 'none') return 'image';
    const fill = parseColour(cs.backgroundColor);
    if (!fill) return 'unreadable';
    if (n !== node || inside) px = over(px, fill);
    const alpha = parseFloat(cs.opacity);
    if (Number.isFinite(alpha) && alpha < 1) px = [px[0], px[1], px[2], px[3] * alpha];
  }
  return over(px, PAPER);
};

const contrast = (node, ink, inside) => {
  if (!ink) return 'unreadable';
  const fg = seen(node, ink, inside);
  const bg = seen(node, null, inside);
  if (typeof fg === 'string') return fg;
  if (typeof bg === 'string') return bg;
  return ratio(fg, bg);
};

const reading = (target, r, bound) => (typeof r === 'string'
  ? { target, value: r, pass: false }
  : { target, value: Math.round(r * 100) / 100, pass: r >= bound - 0.01 });

export const fieldTextProbe = (config) => {
  const measured = [];
  for (const el of document.querySelectorAll('input, select, textarea')) {
    if (el.tagName === 'INPUT' && TYPELESS.includes((el.getAttribute('type') || 'text').toLowerCase())) continue;
    if (!shown(el) || unavailable(el) || !drawn(el)) continue;
    const size = parseFloat(getComputedStyle(el).fontSize);
    if (!Number.isFinite(size)) continue;
    const effective = Math.round(size * effectiveScale(el) * 100) / 100;
    measured.push({ target: describe(el), value: effective, pass: effective >= config.bound - 0.5 });
  }
  return measured;
};

// WCAG 2.5.8 AA: every pointer target reaches 24x24, read through the real hit
// box — the drawn box widened by any absolutely positioned pseudo-element a
// pointer lands on. A control whose target a line of text decides is the
// inline-in-a-sentence exception and is left alone.
// why: guidelines/accessibility-floor.md#minimum-target-size
const round = (n) => Math.round(n * 100) / 100;

const pseudoHit = (el) => {
  let w = 0;
  let h = 0;
  let has = false;
  for (const which of ['::before', '::after']) {
    const p = getComputedStyle(el, which);
    if (!p.content || p.content === 'none' || p.content === 'normal') continue;
    if (p.pointerEvents === 'none') continue;
    if (!/^(absolute|fixed)$/.test(p.position)) continue;
    has = true;
    const pw = parseFloat(p.width);
    const ph = parseFloat(p.height);
    if (Number.isFinite(pw)) w = Math.max(w, pw);
    if (Number.isFinite(ph)) h = Math.max(h, ph);
  }
  return { w, h, has };
};

const definite = (cs, hasPseudo) => {
  if (hasPseudo) return true;
  if (!/^inline(?: |$)/.test(cs.display)) return true;
  return parseFloat(cs.minWidth) > 0 || parseFloat(cs.minHeight) > 0
    || cs.width !== 'auto' || cs.height !== 'auto';
};

const hitBox = (el) => {
  const box = el.getBoundingClientRect();
  const own = pseudoHit(el);
  const wrapper = /^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName) && el.parentElement ? pseudoHit(el.parentElement) : own;
  const pseudo = { w: Math.max(own.w, wrapper.w), h: Math.max(own.h, wrapper.h), has: own.has || wrapper.has };
  const w = Math.max(box.width, pseudo.w);
  const h = Math.max(box.height, pseudo.h);
  if (w < 1 && h < 1) return null;
  if (!definite(getComputedStyle(el), pseudo.has)) return null;
  return { w, h, padW: el.clientWidth || box.width, padH: el.clientHeight || box.height };
};

const pxOf = (el, name) => {
  const raw = getComputedStyle(el).getPropertyValue(name).trim();
  const ruler = document.createElement('div');
  ruler.style.cssText = 'position: absolute; visibility: hidden; height: 0';
  ruler.style.width = raw;
  if (!raw || !ruler.style.width) return NaN;
  document.body.append(ruler);
  const value = parseFloat(getComputedStyle(ruler).width);
  ruler.remove();
  return value;
};

export const targetSizeProbe = (config) => {
  const bound = config.bound;
  const exempt = config.exempt || [];
  const measured = [];
  for (const el of document.querySelectorAll(INTERACTIVE)) {
    if (exempt.some((sel) => el.closest(sel))) continue;
    if (!shown(el) || unavailable(el)) continue;
    const hit = hitBox(el);
    if (!hit) continue;
    measured.push({ target: describe(el), value: [round(hit.w), round(hit.h)],
      pass: hit.w >= bound - 0.5 && hit.h >= bound - 0.5 });
  }
  return measured;
};

export const tapZoneProbe = (config) => {
  const exempt = config.exempt || [];
  const measured = [];
  for (const el of document.querySelectorAll(INTERACTIVE)) {
    if (exempt.some((sel) => el.closest(sel))) continue;
    if (!shown(el) || unavailable(el)) continue;
    const hit = hitBox(el);
    if (!hit) continue;
    const [tapMin, tapAa, clearX, clearY] = TAP_TOKENS.map((name) => pxOf(el, name));
    const value = [round(hit.w), round(hit.h)];
    if (![tapMin, tapAa, clearX, clearY].every(Number.isFinite)) {
      measured.push({ target: describe(el), value, floor: 'unreadable', pass: false });
      continue;
    }
    const floor = [
      round(Math.max(tapAa, Math.min(tapMin, hit.padW + clearX))),
      round(Math.max(tapAa, Math.min(tapMin, hit.padH + clearY))),
    ];
    measured.push({ target: describe(el), value, floor,
      pass: hit.w >= floor[0] - 0.5 && hit.h >= floor[1] - 0.5 });
  }
  return measured;
};

const outlineOf = (n) => {
  const cs = getComputedStyle(n);
  return [cs.outlineStyle, cs.outlineWidth, cs.outlineColor, cs.outlineOffset].join('|');
};

const bandOf = (n) => {
  const cs = getComputedStyle(n);
  const width = parseFloat(cs.outlineWidth);
  if (['', 'none', 'hidden'].includes(cs.outlineStyle) || !(width > 0)) return null;
  return { colour: parseColour(cs.outlineColor), width, offset: parseFloat(cs.outlineOffset) || 0 };
};

const ringOf = (el, bound) => {
  const nodes = [];
  for (let n = el; n && n.nodeType === 1; n = n.parentElement) nodes.push(n);
  if (document.activeElement && document.activeElement !== document.body && typeof document.activeElement.blur === 'function') {
    document.activeElement.blur();
  }
  const rest = nodes.map(outlineOf);
  el.focus({ preventScroll: true });
  if (document.activeElement !== el) return null;
  const host = nodes.find((n, i) => outlineOf(n) !== rest[i] && bandOf(n));
  if (!host) return reading(describe(el), 'none', bound);
  const band = bandOf(host);
  const reaches = [];
  if (band.offset + band.width > 0) reaches.push(contrast(host, band.colour, false));
  if (band.offset < 0) reaches.push(contrast(host, band.colour, true));
  const unmeasured = reaches.find((r) => typeof r === 'string');
  return reading(describe(el), unmeasured || Math.min(...reaches), bound);
};

export const ringContrastProbe = (config) => {
  const before = document.activeElement;
  const measured = [];
  for (const el of document.querySelectorAll(FOCUSABLE)) {
    if (!shown(el) || unavailable(el) || !drawn(el)) continue;
    const ring = ringOf(el, config.bound);
    if (ring && ring.value !== 'image') measured.push(ring);
  }
  if (before && before !== document.body && typeof before.focus === 'function') before.focus({ preventScroll: true });
  else if (document.activeElement && typeof document.activeElement.blur === 'function') document.activeElement.blur();
  return measured;
};

export const disabledContrastProbe = (config) => {
  const measured = [];
  for (const el of document.querySelectorAll('[disabled], [aria-disabled="true"], .is-disabled')) {
    if (!shown(el) || el.getAttribute('aria-busy') === 'true') continue;
    for (const t of [el, ...[...el.querySelectorAll('*')].filter(hasOwnText)].filter(painted)) {
      const r = contrast(t, parseColour(getComputedStyle(t).color), true);
      if (r === 'image') continue;
      measured.push(reading(describe(t), r, config.bound));
    }
  }
  return measured;
};

const PROBES = { fieldTextProbe, targetSizeProbe, tapZoneProbe, ringContrastProbe, disabledContrastProbe };

export const measure = (rules) => Object.fromEntries(rules.map((rule) => [rule.id, PROBES[rule.probe](rule)]));

const PAGE = {
  parseColour, luminance, ratio, hasOwnText,
  TYPELESS, INTERACTIVE, FOCUSABLE, PAPER, TAP_TOKENS,
  describe, shown, painted, drawn, unavailable, factor, effectiveScale, over, seen, contrast, reading, outlineOf, bandOf, ringOf,
  round, pseudoHit, definite, hitBox, pxOf,
  ...PROBES,
};

export const pageScript = () => [
  'window.kitRules = (() => {',
  ...Object.entries(PAGE).map(([name, value]) => `const ${name} = ${typeof value === 'function' ? value : JSON.stringify(value)};`),
  `const PROBES = { ${Object.keys(PROBES).join(', ')} };`,
  `const measure = ${measure};`,
  'return { measure };',
  '})();',
].join('\n');

export const pageRules = () => RULES.map((rule) => ({
  id: rule.id, bound: rule.bound, exempt: rule.exempt, probe: rule.probe.name,
}));

export const RULES = [
  { id: 'target-size', title: 'Minimum target size', bound: TARGET_MIN, unit: 'px',
    source: 'guidelines/accessibility-floor.md#minimum-target-size', probe: targetSizeProbe },
  { id: 'tap-zone', title: 'Tap target on a touch screen', bound: TAP_MIN, unit: 'px',
    source: 'guidelines/accessibility-floor.md#tap-target-on-a-touch-screen', probe: tapZoneProbe,
    exempt: TAP_EXEMPT.map((e) => e.selector) },
  { id: 'touch-field-size', title: 'Touch field text', bound: FIELD_MIN, unit: 'px',
    source: 'guidelines/accessibility-floor.md#touch-field-text', probe: fieldTextProbe },
  { id: 'ring-contrast', title: 'Focus ring contrast', bound: RING_MIN, unit: ':1',
    source: 'guidelines/accessibility-floor.md#focus-ring-contrast', probe: ringContrastProbe },
  { id: 'disabled-legibility', title: 'Disabled control legibility', bound: DISABLED_MIN, unit: ':1',
    source: 'guidelines/accessibility-floor.md#disabled-control-legibility', probe: disabledContrastProbe },
];

// A Storybook index importPath, read back to the repository-relative story file
// it names. The index writes paths like `./react/src/…` or `../stories/…`, and
// `git diff` writes `react/src/…`, so both are folded to one shape.
export function repoPath(importPath) {
  const parts = [];
  for (const part of String(importPath).replace(/\\/g, '/').split('/')) {
    if (part === '' || part === '.') continue;
    if (part === '..') { parts.pop(); continue; }
    parts.push(part);
  }
  return parts.join('/');
}

// The story entries whose file changed, matched against the built index. A
// changed file that is not a story file matches nothing, which is the point:
// the gate measures stories, not every file in the diff.
export function changedStoryIds(entries, changedFiles) {
  const changed = new Set(changedFiles);
  return entries.filter((entry) => changed.has(repoPath(entry.importPath)));
}

export function findingLine({ rule, story, width, height, target, value, floor = rule.bound }) {
  const unit = rule.unit || 'px';
  const print = (v) => (Array.isArray(v) ? `${v.join('x')}${unit}` : `${v}${unit}`);
  return `${rule.title} (${rule.id}): ${story.title} > ${story.name} at ${width}x${height}: `
    + `${target} is ${print(value)}, floor ${typeof floor === 'string' ? floor : print(floor)}`;
}

export function renderFailure(phase) {
  return phase === 'finished' ? null : `render ${phase}`;
}

export const storyRendered = () => {
  const chrome = (el) => (el.id || '').startsWith('storybook')
    || /(^|\s)sb-/.test(typeof el.className === 'string' ? el.className : '');
  const root = document.getElementById('storybook-root');
  if (root && root.childElementCount > 0) return true;
  for (const el of document.body.children) {
    if (el === root || el.tagName === 'SCRIPT' || el.tagName === 'STYLE') continue;
    if (!chrome(el)) return true;
  }
  return false;
};
