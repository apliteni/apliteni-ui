// Why: on a phone the kit top bar is a grid with no place for the site nav links. See #1457.
import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { topbar, CHROME_CSS } from './chrome.mjs';

const phone = CHROME_CSS.slice(CHROME_CSS.indexOf('@media (max-width: 560px)'));
const rule = (sel) => (phone.match(new RegExp(`${sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\{([^}]*)\\}`)) || [])[1] || '';
const tracks = (v) => v.trim().split(/\s+(?![^(]*\))/).length;

test('on a phone every nav link and the theme switch stay in the first row of the top bar', () => {
  const { document } = new JSDOM(topbar()).window;
  const links = document.querySelectorAll('.topbar__in > .lk:not(.hide-sm)').length;
  assert.ok(links > 0, 'the top bar shows no nav link on a phone, so this check has no subject.');
  const columns = (rule('.site-topbar .topbar__in').match(/grid-template-columns\s*:\s*([^;]+)/) || [])[1];
  assert.ok(columns, 'the phone bar keeps the kit grid of four columns, so the second link wraps to a second row.');
  assert.equal(tracks(columns), 2 + links + 1, 'the brand spans 2 columns, then one column for each link and one for the theme switch.');
  assert.match(rule('.site-topbar .lk'), /grid-row\s*:\s*1\b/, 'a nav link can wrap to a second row of the phone bar.');
  assert.match(rule('.site-topbar .topbar__in > .toggle'), new RegExp(`grid-area\\s*:\\s*1\\s*/\\s*${2 + links + 1}\\b`),
    'the theme switch does not take the last column of the first row.');
});

test('the home page describes the focus ring that the tokens draw', async () => {
  const { readFileSync } = await import('node:fs');
  const tokens = readFileSync(new URL('../src/tokens/tokens.css', import.meta.url), 'utf8');
  const home = readFileSync(new URL('./index.html', import.meta.url), 'utf8');
  const words = { '1px': 'one-pixel', '2px': 'two pixels', 'var(--text)': 'text colour' };
  for (const name of ['--ring-width', '--ring-gap-width', '--ring-color']) {
    const value = tokens.match(new RegExp(`${name}:\\s*([^;]+);`))[1].trim();
    assert.ok(words[value], `${name} is ${value}, which the home page copy does not name`);
    assert.ok(home.includes(words[value]), `the home page focus text does not say "${words[value]}" for ${name}`);
  }
});
