// The kit rule table behind scripts/kit-rules.mjs. Each rule is one numbered
// floor from the declared system, and its probe is the in-page measurement that
// reads whether a rendered story holds it. Each probe is self-contained, so the
// browser gate can evaluate it with no reference to this module; the pure
// helpers beside it are the changed-story mapping and the report lines.
//
// why: docs/foundations.md#a-field-is-16px-on-a-touch-screen
import { FIELD_MIN, TARGET_MIN } from '../../stories/guidelines/_accessibility-floor.js';

export const SIZES = [
  { name: 'phone', width: 390, height: 844 },
  { name: 'tablet', width: 820, height: 1180 },
  { name: 'laptop', width: 1280, height: 800 },
];

// A field a reader types into, on a coarse pointer. The kit's own net sizes
// these to 16px; a story that shrinks one below that is the break this probe
// reports. why: guidelines/accessibility-floor.md#touch-field-text
export const fieldTextProbe = (bound) => {
  const TYPELESS = ['button', 'checkbox', 'color', 'file', 'hidden', 'image', 'radio', 'range', 'reset', 'submit'];
  const describe = (el) => {
    const cls = typeof el.className === 'string' ? el.className.trim().split(/\s+/)[0] : '';
    const label = (el.getAttribute('aria-label') || (el.textContent || '').replace(/\s+/g, ' ').trim()).slice(0, 32);
    return [el.tagName.toLowerCase(), cls ? `.${cls}` : '', label ? `"${label}"` : ''].filter(Boolean).join(' ');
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
    measured.push({ target: describe(el), value: size, pass: size >= bound - 0.5 });
  }
  return measured;
};

// WCAG 2.5.8 AA: every pointer target reaches 24x24, read through the real hit
// box — the drawn box widened by any absolutely positioned pseudo-element a
// pointer lands on. A control whose target a line of text decides is the
// inline-in-a-sentence exception and is left alone.
// why: guidelines/accessibility-floor.md#minimum-target-size
export const targetSizeProbe = (bound) => {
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

export const RULES = [
  { id: 'touch-field-size', title: 'Touch field text', bound: FIELD_MIN,
    source: 'guidelines/accessibility-floor.md#touch-field-text', probe: fieldTextProbe },
  { id: 'target-size', title: 'Minimum target size', bound: TARGET_MIN,
    source: 'guidelines/accessibility-floor.md#minimum-target-size', probe: targetSizeProbe },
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
  const reading = Array.isArray(value) ? `${value.join('x')}px` : `${value}px`;
  return `${rule.title} (${rule.id}): ${story.title} > ${story.name} at ${width}x${height}: `
    + `${target} is ${reading}, floor ${rule.bound}px`;
}
