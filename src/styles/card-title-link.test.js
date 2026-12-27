import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const decomment = (css) => css.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));
const RAW = readFileSync(path.join(here, 'card.css'), 'utf8');
const CSS = decomment(RAW);

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const HOVER = '.ui-card--movable .ui-card__title a:hover';
const ACTIVE = '.ui-card--movable .ui-card__title a:active';
const RULE = new RegExp(`${escape(HOVER)}\\s*,\\s*${escape(ACTIVE)}\\s*\\{([^}]*)\\}`);

test('the sheet holds a rule that takes the underline off the title link on hover and press', () => {
  const rule = RULE.exec(CSS);
  assert.ok(rule, 'card.css has no hover-and-press rule for a board card title link');
  assert.match(rule[1], /(?:^|;)\s*text-decoration:\s*none\s*;/, 'the board card title link keeps its underline');
});

test('the rule outranks the quiet link hover rule, so no underline survives', () => {
  // Why: .ui-link--quiet:is(:hover, :active) weighs (0,2,0); two card classes, an element and a state weigh (0,3,1).
  assert.match(HOVER, /^\.ui-card--movable \.ui-card__title a:hover$/);
  assert.match(ACTIVE, /^\.ui-card--movable \.ui-card__title a:active$/);
});

test('the gate rejects an underline, a rule scoped off the card, or a missing rule', () => {
  const survived = [];
  const mutations = [
    ['the underline kept', (css) => css.replace(/(a:hover,\s*\.ui-card--movable \.ui-card__title a:active \{ )text-decoration: none/, '$1text-decoration: underline')],
    ['the rule scoped off the card', (css) => css.replace('a:hover,\n.ui-card--movable .ui-card__title a:active', 'a:hover,\n.ui-card__title a:active')],
    ['the rule deleted', (css) => css.replace(/(?:^|\n)\.ui-card--movable \.ui-card__title a:hover,\n\.ui-card--movable \.ui-card__title a:active \{ text-decoration: none; \}/, '')],
  ];
  for (const [what, mutate] of mutations) {
    const mutated = decomment(mutate(RAW));
    if (mutated === CSS) continue;
    const rule = RULE.exec(mutated);
    if (/(?:^|;)\s*text-decoration:\s*none\s*;/.test(rule?.[1] ?? '')) survived.push(what);
  }
  assert.deepStrictEqual(survived, [], 'a board card title link that keeps its underline passed this gate');
});
