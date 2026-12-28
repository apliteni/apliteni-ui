// The kit rule table behind scripts/kit-rules.mjs. Each rule is one numbered
// floor from the declared system, and its probe is the in-page measurement that
// reads whether a rendered story holds it. Each probe is self-contained, so the
// browser gate can evaluate it with no reference to this module; the pure
// helpers beside it are the changed-story mapping and the report lines.
//
// why: docs/foundations.md#a-field-is-16px-on-a-touch-screen
import {
  FIELD_MIN, TARGET_MIN, TAP_MIN, RING_MIN, DISABLED_MIN, TAP_EXEMPT,
} from '../../stories/guidelines/_accessibility-floor.js';

export const SIZES = [
  { name: 'phone', width: 390, height: 844 },
  { name: 'tablet', width: 820, height: 1180 },
  { name: 'laptop', width: 1280, height: 800 },
];

// A field a reader types into, on a coarse pointer. The kit's own net sizes
// these to 16px; a story that shrinks one below that is the break this probe
// reports. why: guidelines/accessibility-floor.md#touch-field-text
export const fieldTextProbe = (config) => {
  const bound = config.bound;
  const TYPELESS = ['button', 'checkbox', 'color', 'file', 'hidden', 'image', 'radio', 'range', 'reset', 'submit'];
  const describe = (el) => {
    const cls = typeof el.className === 'string' ? el.className.trim().split(/\s+/)[0] : '';
    const label = (el.getAttribute('aria-label') || (el.textContent || '').replace(/\s+/g, ' ').trim()).slice(0, 32);
    return [el.tagName.toLowerCase(), cls ? `.${cls}` : '', label ? `"${label}"` : ''].filter(Boolean).join(' ');
  };
  const scale = (el) => {
    const mats = [];
    for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
      const t = getComputedStyle(n).transform;
      if (t && t !== 'none') mats.push(new DOMMatrixReadOnly(t));
    }
    let combined = null;
    for (let i = mats.length - 1; i >= 0; i -= 1) {
      combined = combined ? combined.multiply(mats[i]) : mats[i];
    }
    if (!combined) return 1;
    return Math.min(
      Math.hypot(combined.m11, combined.m12, combined.m13),
      Math.hypot(combined.m21, combined.m22, combined.m23),
    );
  };
  const measured = [];
  for (const el of document.querySelectorAll('input, select, textarea')) {
    if (el.tagName === 'INPUT' && TYPELESS.includes((el.getAttribute('type') || 'text').toLowerCase())) continue;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    if (Number(cs.opacity || '1') === 0) continue;
    if (el.disabled || el.getAttribute('aria-disabled') === 'true') continue;
    if (el.closest('[hidden], [aria-hidden="true"], [inert]')) continue;
    const box = el.getBoundingClientRect();
    if (box.width < 1 && box.height < 1) continue;
    const size = parseFloat(cs.fontSize);
    if (!Number.isFinite(size)) continue;
    const effective = Math.round(size * scale(el) * 100) / 100;
    measured.push({ target: describe(el), value: effective, pass: effective >= bound - 0.5 });
  }
  return measured;
};

// WCAG 2.5.8 AA: every pointer target reaches 24x24, read through the real hit
// box — the drawn box widened by any absolutely positioned pseudo-element a
// pointer lands on. A control whose target a line of text decides is the
// inline-in-a-sentence exception and is left alone.
// why: guidelines/accessibility-floor.md#minimum-target-size
export const targetSizeProbe = (config) => {
  const bound = config.bound;
  const exempt = config.exempt || [];
  const INTERACTIVE = [
    'button', 'a[href]', 'input', 'select', 'textarea', 'summary',
    '[role="button"]', '[role="link"]', '[role="tab"]', '[role="switch"]',
    '[role="checkbox"]', '[role="radio"]', '[role="menuitem"]', '[role="option"]',
    '[role="menuitemcheckbox"]', '[role="menuitemradio"]',
  ].join(', ');
  const describe = (el) => {
    const cls = typeof el.className === 'string' ? el.className.trim().split(/\s+/)[0] : '';
    const label = (el.getAttribute('aria-label') || (el.textContent || '').replace(/\s+/g, ' ').trim()).slice(0, 32);
    return [el.tagName.toLowerCase(), cls ? `.${cls}` : '', label ? `"${label}"` : ''].filter(Boolean).join(' ');
  };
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
  const measured = [];
  for (const el of document.querySelectorAll(INTERACTIVE)) {
    if (exempt.some((sel) => el.closest(sel))) continue;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    if (Number(cs.opacity || '1') === 0) continue;
    if (el.disabled || el.getAttribute('aria-disabled') === 'true') continue;
    if (el.closest('[hidden], [aria-hidden="true"], [inert]')) continue;
    const box = el.getBoundingClientRect();
    const pseudo = pseudoHit(el);
    const w = Math.max(box.width, pseudo.w);
    const h = Math.max(box.height, pseudo.h);
    if (w < 1 && h < 1) continue;
    if (!definite(cs, pseudo.has)) continue;
    const round = (n) => Math.round(n * 100) / 100;
    measured.push({ target: describe(el), value: [round(w), round(h)],
      pass: w >= bound - 0.5 && h >= bound - 0.5 });
  }
  return measured;
};

export const ringContrastProbe = (config) => {
  const bound = config.bound;
  const parseColour = (value) => {
    if (!value) return null;
    const s = String(value).trim();
    let m = /^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,/\s]+([\d.%]+))?\s*\)$/.exec(s);
    if (m) return [+m[1], +m[2], +m[3], m[4] == null ? 1 : (m[4].endsWith('%') ? parseFloat(m[4]) / 100 : +m[4])];
    m = /^color\(srgb\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*([\d.]+))?\s*\)$/.exec(s);
    if (m) return [+m[1] * 255, +m[2] * 255, +m[3] * 255, m[4] == null ? 1 : +m[4]];
    m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(s);
    if (m) {
      const h = m[1].length === 3 ? [...m[1]].map((c) => c + c).join('') : m[1];
      return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16), 1];
    }
    if (s === 'transparent') return [0, 0, 0, 0];
    return null;
  };
  const composite = (fg, bg) => [0, 1, 2].map((i) => fg[i] * fg[3] + bg[i] * (1 - fg[3])).concat(1);
  const luminance = (c) => {
    const f = (x) => { const v = x / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
    return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]);
  };
  const ratio = (a, b) => {
    const [hi, lo] = [luminance(a), luminance(b)].sort((p, q) => q - p);
    return (hi + 0.05) / (lo + 0.05);
  };
  const ground = (el) => {
    const layers = [];
    for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
      const cs = getComputedStyle(n);
      if (cs.backgroundImage && cs.backgroundImage !== 'none') return 'IMAGE';
      const c = parseColour(cs.backgroundColor);
      if (c && c[3] > 0) { layers.push(c); if (c[3] >= 0.999) break; }
    }
    const last = layers[layers.length - 1];
    if (!last || last[3] < 0.999) layers.push(parseColour(getComputedStyle(document.body).backgroundColor) || [255, 255, 255, 1]);
    let bg = layers.pop();
    while (layers.length) bg = composite(layers.pop(), bg);
    return bg;
  };
  const describe = (el) => {
    const cls = typeof el.className === 'string' ? el.className.trim().split(/\s+/)[0] : '';
    const label = (el.getAttribute('aria-label') || (el.textContent || '').replace(/\s+/g, ' ').trim()).slice(0, 32);
    return [el.tagName.toLowerCase(), cls ? `.${cls}` : '', label ? `"${label}"` : ''].filter(Boolean).join(' ');
  };
  const FOCUSABLE = 'a[href], button, input, select, textarea, summary, [tabindex], [contenteditable="true"], '
    + '[role="button"], [role="link"], [role="tab"], [role="switch"], [role="checkbox"], [role="radio"], '
    + '[role="menuitem"], [role="option"], [role="menuitemcheckbox"], [role="menuitemradio"]';
  const shared = getComputedStyle(document.documentElement).getPropertyValue('--ring-color').trim();
  const measured = [];
  for (const el of document.querySelectorAll(FOCUSABLE)) {
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    if (Number(cs.opacity || '1') === 0) continue;
    if (el.disabled || el.getAttribute('aria-disabled') === 'true') continue;
    if (el.closest('[hidden], [aria-hidden="true"], [inert]')) continue;
    const box = el.getBoundingClientRect();
    if (box.width < 1 && box.height < 1) continue;
    const colour = parseColour(cs.getPropertyValue('--ring-color').trim()) || parseColour(shared);
    if (!colour) continue;
    const bg = ground(el.parentElement || el);
    if (bg === 'IMAGE') continue;
    const r = ratio(composite(colour, bg), bg);
    measured.push({ target: describe(el), value: Math.round(r * 100) / 100, pass: r >= bound - 0.01 });
  }
  return measured;
};

export const disabledContrastProbe = (config) => {
  const bound = config.bound;
  const parseColour = (value) => {
    if (!value) return null;
    const s = String(value).trim();
    let m = /^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,/\s]+([\d.%]+))?\s*\)$/.exec(s);
    if (m) return [+m[1], +m[2], +m[3], m[4] == null ? 1 : (m[4].endsWith('%') ? parseFloat(m[4]) / 100 : +m[4])];
    m = /^color\(srgb\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*([\d.]+))?\s*\)$/.exec(s);
    if (m) return [+m[1] * 255, +m[2] * 255, +m[3] * 255, m[4] == null ? 1 : +m[4]];
    m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(s);
    if (m) {
      const h = m[1].length === 3 ? [...m[1]].map((c) => c + c).join('') : m[1];
      return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16), 1];
    }
    if (s === 'transparent') return [0, 0, 0, 0];
    return null;
  };
  const composite = (fg, bg) => [0, 1, 2].map((i) => fg[i] * fg[3] + bg[i] * (1 - fg[3])).concat(1);
  const luminance = (c) => {
    const f = (x) => { const v = x / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
    return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]);
  };
  const ratio = (a, b) => {
    const [hi, lo] = [luminance(a), luminance(b)].sort((p, q) => q - p);
    return (hi + 0.05) / (lo + 0.05);
  };
  const ground = (el) => {
    const layers = [];
    for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
      const cs = getComputedStyle(n);
      if (cs.backgroundImage && cs.backgroundImage !== 'none') return 'IMAGE';
      const c = parseColour(cs.backgroundColor);
      if (c && c[3] > 0) { layers.push(c); if (c[3] >= 0.999) break; }
    }
    const last = layers[layers.length - 1];
    if (!last || last[3] < 0.999) layers.push(parseColour(getComputedStyle(document.body).backgroundColor) || [255, 255, 255, 1]);
    let bg = layers.pop();
    while (layers.length) bg = composite(layers.pop(), bg);
    return bg;
  };
  const describe = (el) => {
    const cls = typeof el.className === 'string' ? el.className.trim().split(/\s+/)[0] : '';
    const label = (el.getAttribute('aria-label') || (el.textContent || '').replace(/\s+/g, ' ').trim()).slice(0, 32);
    return [el.tagName.toLowerCase(), cls ? `.${cls}` : '', label ? `"${label}"` : ''].filter(Boolean).join(' ');
  };
  const hasOwnText = (el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
  const measured = [];
  for (const el of document.querySelectorAll('[disabled], [aria-disabled="true"], .is-disabled')) {
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    if (Number(cs.opacity || '1') === 0) continue;
    if (el.getAttribute('aria-busy') === 'true') continue;
    if (el.closest('[hidden], [aria-hidden="true"], [inert]')) continue;
    let alpha = parseFloat(cs.opacity || '1');
    for (let n = el.parentElement; n && n.nodeType === 1; n = n.parentElement) {
      const o = parseFloat(getComputedStyle(n).opacity || '1');
      if (Number.isFinite(o) && o < 1) alpha *= o;
    }
    const bg = ground(el.parentElement || el);
    if (bg === 'IMAGE') continue;
    const subjects = [el, ...[...el.querySelectorAll('*')].filter(hasOwnText)];
    for (const t of subjects) {
      const tcs = getComputedStyle(t);
      const ink = parseColour(tcs.color);
      if (!ink) continue;
      const own = ground(t);
      if (own === 'IMAGE') continue;
      const fade = (c) => [c[0], c[1], c[2], (c[3] ?? 1) * alpha];
      const paintedBg = composite(fade(own), bg);
      const paintedFg = composite(fade([ink[0], ink[1], ink[2], ink[3] ?? 1]), paintedBg);
      const r = ratio(paintedFg, paintedBg);
      measured.push({ target: describe(t), value: Math.round(r * 100) / 100, pass: r >= bound - 0.01 });
    }
  }
  return measured;
};

export const RULES = [
  { id: 'target-size', title: 'Minimum target size', bound: TARGET_MIN, unit: 'px',
    source: 'guidelines/accessibility-floor.md#minimum-target-size', probe: targetSizeProbe },
  { id: 'tap-zone', title: 'Tap target on a touch screen', bound: TAP_MIN, unit: 'px',
    source: 'guidelines/accessibility-floor.md#tap-target-on-a-touch-screen', probe: targetSizeProbe,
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

export function findingLine({ rule, story, width, height, target, value }) {
  const unit = rule.unit || 'px';
  const reading = Array.isArray(value) ? `${value.join('x')}${unit}` : `${value}${unit}`;
  return `${rule.title} (${rule.id}): ${story.title} > ${story.name} at ${width}x${height}: `
    + `${target} is ${reading}, floor ${rule.bound}${unit}`;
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
