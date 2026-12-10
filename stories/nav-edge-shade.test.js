/* Rule: a fitting tab row paints only its rule, with no edge cover or shade. It reads
 * the declaration, not the paint, so the browser measurement recorded on the pull
 * request measures a fitted row on the surface ground (#877).
 * why: docs/components/forms.md#tabs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// A fitting row hides no tab. Its covers would paint the page ground on a stage or any
// other ground, as the dark Colour and theming page showed (#877, owner round r12 d3).
test('a fitting tab row paints only its rule, with no edge cover or shade', () => {
  const sheet = readFileSync(new URL('../src/styles/nav.css', import.meta.url), 'utf8');
  const rule = /\.ui-nav--tabs\[data-nav-fit\]\s*\{([^}]*)\}/.exec(sheet);
  assert.ok(rule, 'no fitting-row rule in nav.css: the gate is checking nothing');
  assert.match(rule[1], /background-image:\s*linear-gradient\(var\(--border\), var\(--border\)\);/);
});
