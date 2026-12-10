// The stylesheet reading the motion gates share: motion-tokens, motion-coverage and
// reduced-motion ask different questions of the same sheets, so they read them one way.
//
// Share the calculation but check each workspace separately.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const at = (rel) => path.join(root, rel);
export const read = (rel) => readFileSync(at(rel), 'utf8');

/** A CSS time, in milliseconds. `0.25s` and `250ms` are the same number. */
export const ms = (literal) => {
  const m = /^(-?\d*\.?\d+)(m?s)$/.exec(literal.trim());
  return m === null ? null : Number(m[1]) * (m[2] === 's' ? 1000 : 1);
};

/** Blank out comments, keeping newlines so line numbers stay true. */
export const decomment = (css) => css.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));

/** Every .css under a tree, at whatever depth it was put, as `{ where, text }`. */
export const sheetsUnder = (dir) => {
  const out = [];
  for (const f of readdirSync(at(dir)).sort()) {
    const rel = `${dir}/${f}`;
    if (statSync(at(rel)).isDirectory()) out.push(...sheetsUnder(rel));
    else if (f.endsWith('.css')) out.push({ where: rel, text: read(rel) });
  }
  return out;
};

/** Both trees that ship CSS: the kit's own, and the React package's. */
export const sheets = () => [...sheetsUnder('src'), ...sheetsUnder('react/src')];

/** Every script under a tree, tests and type declarations left out, as `{ where, text }`. */
export const scriptsUnder = (dir) => {
  const out = [];
  for (const f of readdirSync(at(dir)).sort()) {
    const rel = `${dir}/${f}`;
    if (statSync(at(rel)).isDirectory()) { if (f !== 'test') out.push(...scriptsUnder(rel)); } else if (/\.(js|ts|tsx)$/.test(f) && !/\.test\.|\.d\.ts$/.test(f)) {
      out.push({ where: rel, text: read(rel) });
    }
  }
  return out;
};

/** Both trees that ship scripts: the kit's own, and the React package's. */
export const scripts = () => [...scriptsUnder('src'), ...scriptsUnder('react/src')];

/** Blank comments out of a script, keeping strings and newlines. */
export const decommentJs = (js) => {
  let out = '';
  let quote = null;
  for (let i = 0; i < js.length; i += 1) {
    const ch = js[i];
    if (quote) {
      out += ch;
      if (ch === '\\') { out += js[i + 1] ?? ''; i += 1; } else if (ch === quote) quote = null;
    } else if (ch === '/' && js[i + 1] === '/') {
      while (i < js.length && js[i] !== '\n') { out += ' '; i += 1; }
      out += js[i] ?? '';
    } else if (ch === '/' && js[i + 1] === '*') {
      const end = js.indexOf('*/', i + 2);
      const stop = end === -1 ? js.length : end + 2;
      out += js.slice(i, stop).replace(/[^\n]/g, ' ');
      i = stop - 1;
    } else {
      if (ch === '\'' || ch === '"' || ch === '`') quote = ch;
      out += ch;
    }
  }
  return out;
};

// The query that asks for less motion, and nothing else: `no-preference` and a
// `not (…: reduce)` are the reader who did not ask, and a block under either is not the net.
const REDUCE = /^@media\b(?![^{]*\bnot\b)[^{]*prefers-reduced-motion\s*:\s*reduce\b/;

/** `[start, end]` of every `@media (prefers-reduced-motion: reduce) { … }` block. */
export const netBlocks = (src) => {
  const spans = [];
  for (const m of src.matchAll(/@media\b[^{]*\{/g)) {
    if (!REDUCE.test(m[0])) continue;
    let depth = 1;
    let i = m.index + m[0].length;
    while (i < src.length && depth > 0) {
      if (src[i] === '{') depth += 1;
      else if (src[i] === '}') depth -= 1;
      i += 1;
    }
    spans.push([m.index, i]);
  }
  return spans;
};

/**
 * Every leaf rule in a sheet, nested ones included, as
 * `{ selector, line, at, decls: [{ prop, value, important, line }] }`.
 *
 * `at` is the chain of at-rule preludes around the rule, outermost first, so a
 * caller can tell a rule inside `@media (prefers-reduced-motion: reduce)` from
 * one outside it. Keyframe steps are not rules and are left out; `keyframes()`
 * reads them. Line numbers are the raw file's, because comments are blanked
 * rather than removed.
 */
export const leafRules = (text) => {
  const src = decomment(text);
  const starts = [0];
  for (let i = 0; i < src.length; i += 1) if (src[i] === '\n') starts.push(i + 1);
  const lineOf = (offset) => {
    let lo = 0;
    let hi = starts.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (starts[mid] <= offset) lo = mid; else hi = mid - 1;
    }
    return lo + 1;
  };

  const out = [];
  const open = [];
  let from = 0;
  for (let i = 0; i < src.length; i += 1) {
    const ch = src[i];
    if (ch === '{') {
      const raw = src.slice(from, i);
      const lead = raw.length - raw.trimStart().length;
      open.push({ prelude: raw.trim(), at: from + lead, body: i + 1, nested: false });
      if (open.length > 1) open[open.length - 2].nested = true;
      from = i + 1;
    } else if (ch === '}') {
      const block = open.pop();
      from = i + 1;
      if (!block || block.nested || block.prelude.startsWith('@')) continue;
      const chain = open.map((b) => b.prelude);
      if (chain.some((p) => p.startsWith('@keyframes'))) continue;
      const decls = [];
      let offset = block.body;
      for (const part of src.slice(block.body, i).split(';')) {
        const colon = part.indexOf(':');
        if (colon > 0) {
          const lead = part.length - part.trimStart().length;
          const value = part.slice(colon + 1).trim();
          decls.push({
            prop: part.slice(0, colon).trim().toLowerCase(),
            value: value.replace(/\s*!\s*important\s*$/i, ''),
            important: /!\s*important\s*$/i.test(value),
            line: lineOf(offset + lead),
          });
        }
        offset += part.length + 1;
      }
      out.push({ selector: block.prelude, line: lineOf(block.at), at: chain, decls });
    } else if (ch === ';' && open.length === 0) {
      from = i + 1;
    }
  }
  return out;
};

/** `name → body` for every `@keyframes` in a sheet, comments blanked. */
export const keyframes = (text) => {
  const src = decomment(text);
  const out = new Map();
  for (const m of src.matchAll(/@keyframes\s+([\w-]+)\s*\{/g)) {
    let depth = 1;
    let i = m.index + m[0].length;
    while (i < src.length && depth > 0) {
      if (src[i] === '{') depth += 1;
      else if (src[i] === '}') depth -= 1;
      i += 1;
    }
    out.set(m[1], src.slice(m.index + m[0].length, i - 1));
  }
  return out;
};

/** True when a rule sits inside a `prefers-reduced-motion: reduce` block. */
export const inNet = (rule) => rule.at.some((p) => REDUCE.test(p));

/* -- Selectors: which element a rule part paints ------------------------------ */

// The state hooks a selector names: a class or attribute that a script or the
// platform switches. A compound is the same element with or without one.
export const HOOKS = [
  '[hidden]', '[open]', ':checked', '.is-open', '.open', '.show', '.is-visible', '.is-leaving', '.is-revealed',
  '.is-collapsed', '.is-selected', '.is-active', '.is-up', '.is-seen', '.is-away', '[data-view',
];

export const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// Rebuilt at each use, for the lastIndex reason motion-tokens.test.js gives.
export const hooks = () => new RegExp(HOOKS.map((h) => `${escRe(h)}(?![\\w-])`).join('|'), 'g');

/** Split on a character outside (), [] and strings. */
export const splitTop = (s, isSep) => {
  const out = [];
  let buf = '';
  let depth = 0;
  for (const ch of s) {
    if (ch === '(' || ch === '[') depth += 1;
    else if (ch === ')' || ch === ']') depth -= 1;
    if (depth === 0 && isSep(ch)) { if (buf.trim()) out.push(buf.trim()); buf = ''; continue; }
    buf += ch;
  }
  if (buf.trim()) out.push(buf.trim());
  return out;
};
export const partsOf = (selector) => splitTop(selector, (c) => c === ',');
export const compounds = (part) => splitTop(part, (c) => /[\s>+~]/.test(c));

/** Drop every `:name( … )` group — a hook inside `:not()` is the state's absence. */
export const dropFunctional = (s) => {
  let out = '';
  for (let i = 0; i < s.length; i += 1) {
    const m = /^:[\w-]+\(/.exec(s.slice(i));
    if (!m) { out += s[i]; continue; }
    let depth = 1;
    i += m[0].length;
    while (i < s.length && depth > 0) {
      if (s[i] === '(') depth += 1;
      else if (s[i] === ')') depth -= 1;
      i += 1;
    }
    i -= 1;
  }
  return out;
};

/** What a compound says the element IS: its classes, attributes and type, and its pseudo-element. */
export const identity = (compound) => {
  const c = dropFunctional(compound);
  const pseudo = (/::[\w-]+/.exec(c) || [''])[0];
  const bare = c.replace(/::?[\w-]+/g, '').replace(hooks(), '');
  const type = /^[a-z][\w-]*/i.exec(bare);
  const toks = new Set([...(type ? [type[0]] : []), ...(bare.match(/\.[\w-]+|\[[^\]]+\]/g) || [])]);
  return { pseudo, toks };
};

/** A BEM modifier is always written beside its base: `x--portal` is also `x`. */
export const expand = (toks) => new Set([...toks].flatMap((t) => (t.includes('--') ? [t, t.slice(0, t.indexOf('--'))] : [t])));

/**
 * Does candidate part `c` select the element subject part `s` selects? Compared
 * right to left until a compound with a class or attribute has matched. `extras`
 * are classes `c` adds on its rightmost compound — the entrance class a script puts
 * on — and are allowed only where the caller allows them.
 */
export const sameElement = (s, c, allowExtras) => {
  const S = compounds(s).reverse();
  const C = compounds(c).reverse();
  const extras = [];
  for (let i = 0; i < C.length && i < S.length; i += 1) {
    const si = identity(S[i]);
    const ci = identity(C[i]);
    if (i === 0 && si.pseudo !== ci.pseudo) return null;
    const known = expand(si.toks);
    const shared = [...ci.toks].filter((t) => known.has(t));
    const extra = [...ci.toks].filter((t) => !known.has(t));
    if (extra.length > 0 && !(i === 0 && allowExtras && extra.every((t) => t.startsWith('.')))) return null;
    extras.push(...(i === 0 ? extra : []));
    if (shared.some((t) => /^[.[]/.test(t))) return { extras };
    if (shared.length === 0) return null;
  }
  return null;
};
