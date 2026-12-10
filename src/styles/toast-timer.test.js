// What callout.css guarantees about a toast's timer line under reduced motion and forced
// colours, read as text: JSDOM runs no animation and resolves no @media.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const callout = readFileSync(new URL('./callout.css', import.meta.url), 'utf8');

test('reduced motion hides the timer line, and the ring steps instead of gliding', () => {
  const block = callout.match(/@media \(prefers-reduced-motion: reduce\)\s*\{([\s\S]*?)\n\}/);
  assert.match(block[1], /\.ui-toast__timer\s*\{[^}]*display:\s*none/);
  // The kit's net would end a running ring at once, so the ring drops its animation and the script steps it.
  assert.match(block[1], /\.ui-toast__ring-arc\.is-running\s*\{[^}]*animation:\s*none/);
  assert.doesNotMatch(block[1], /\.ui-toast__ring[^{]*\{[^}]*display:\s*none/);
});

test('forced colours keep the ring and its track, each in its own system colour', () => {
  const block = callout.match(/@media \(forced-colors: active\)\s*\{([\s\S]*?)\n\}/);
  assert.ok(block, 'callout.css has no forced-colours block for the ring');
  assert.match(block[1], /\.ui-toast__ring\s*\{[^}]*color:\s*ButtonText/);
  assert.match(block[1], /\.ui-toast__ring-track\s*\{[^}]*color:\s*GrayText/);
  assert.doesNotMatch(block[1], /display:\s*none/);
});
