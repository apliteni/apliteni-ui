import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';

const here = path.dirname(fileURLToPath(import.meta.url));
const BASE = readFileSync(path.join(here, 'base.css'), 'utf8');
const CARD = readFileSync(path.join(here, 'card.css'), 'utf8');

// Why: JSDOM matches no :hover, :active or :focus-visible, so each state pseudo-class is
// written as a class the link takes, and the cascade is read for the same states.
const SIMULATED = (css) => css.replace(/:hover/g, '.hv').replace(/:active/g, '.act').replace(/:focus-visible/g, '.fv');

const STATES = [['rest', ''], ['hover', 'hv'], ['press', 'act'], ['focus', 'fv']];

const failures = (cardCss) => {
  const { window } = new JSDOM('<!doctype html><body></body>');
  window.document.documentElement.setAttribute('data-theme', 'light');
  const style = window.document.createElement('style');
  style.textContent = SIMULATED(`${BASE}\n${cardCss}`);
  window.document.head.append(style);
  const titleLink = (quiet) => {
    const card = window.document.createElement('div');
    card.className = 'ui-card ui-card--movable';
    card.innerHTML = `<div class="ui-card__body"><h3 class="ui-card__title">${quiet ? '<a class="ui-link--quiet" href="#t">Title</a>' : '<a href="#t">Title</a>'}</h3></div>`;
    window.document.body.append(card);
    return card.querySelector('a');
  };
  const underlined = (a) => window.getComputedStyle(a).textDecorationLine.split(' ').includes('underline');
  const bad = [];
  for (const [kind, quiet] of [['quiet', true], ['none', false]]) {
    const a = titleLink(quiet);
    for (const [state, cls] of STATES) {
      a.className = [quiet ? 'ui-link--quiet' : '', cls].filter(Boolean).join(' ');
      if (underlined(a)) bad.push(`${kind} link on ${state}`);
    }
  }
  return bad;
};

test('the board card title link shows no underline in each state, with a quiet class or with none', () => {
  assert.deepEqual(failures(CARD), []);
});

test('the gate rejects an underline, a rule scoped to the pointer, or a missing rule', () => {
  const rule = '.ui-card--movable .ui-card__title a { text-decoration: none; }';
  const mutations = [
    ['the underline kept', (css) => css.replace(rule, '.ui-card--movable .ui-card__title a { text-decoration: underline; }')],
    ['the rule scoped to the pointer', (css) => css.replace(rule, '.ui-card--movable .ui-card__title a:hover { text-decoration: none; }')],
    ['the rule deleted', (css) => css.replace(`${rule}\n`, '')],
  ];
  const caught = [];
  for (const [what, mutate] of mutations) {
    const mutated = mutate(CARD);
    assert.notEqual(mutated, CARD, `the mutation must change card.css: ${what}`);
    if (failures(mutated).length > 0) caught.push(what);
  }
  assert.deepEqual(caught, mutations.map(([what]) => what), 'a board card title link that kept its underline passed the gate');
});
