/* Rule: at 560px and below the account window floats with a --space-4 gap on each side, or
 * the safe-area inset where that is wider. It takes the safe screen height, so a section change
 * does not change its height. It shows one screen: the section, with a head row of the back
 * button, the title and the close, or the screen of sections. Only the section's body scrolls.
 * Tab through the body scrolls each control in with its whole ring, at both text sizes (#795).
 * The back button and a press on a section move focus to the new screen, and its ring shows
 * whole (#885).
 *
 * It reads the 560px block of AccountWindow.css and checks that the window keeps all four
 * clearances, a dvh height, the modal radius and one screen. It proves rejection against the
 * full-screen block #795 replaced and the content height #885 replaced. The browser
 * measurement is reported by hand in the pull request.
 *
 * why: docs/components/overlays.md#account-window
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SHEET = path.join(root, 'react/src/AccountWindow.css');
const SIDES = ['top', 'right', 'bottom', 'left'];

/** The window rule inside the 560px block, as one string, or null. */
const phoneRule = (css) => {
  const at = css.indexOf('@media (max-width: 560px)');
  if (at < 0) return null;
  const rule = css.slice(at).match(/\.rx-modal\.rx-account\s*\{([^}]*)\}/);
  return rule ? rule[1] : null;
};

/** What the 560px window rule is missing, in words. */
const phoneFaults = (css) => {
  const rule = phoneRule(css);
  if (rule === null) return ['no .rx-modal.rx-account rule at 560px'];
  const faults = [];
  const margin = rule.match(/margin:([^;]*);/)?.[1] ?? '';
  for (const side of SIDES) {
    if (!margin.includes(`max(var(--space-4), env(safe-area-inset-${side}))`)) faults.push(`no ${side} clearance in the margin`);
  }
  if (!/(^|[;\s])height:\s*calc\(100dvh\s*-[^;]*safe-area-inset-top[^;]*safe-area-inset-bottom/.test(rule)) faults.push('no dvh height less both clearances');
  if (!/width:\s*calc\(100vw\s*-[^;]*safe-area-inset-left[^;]*safe-area-inset-right/.test(rule)) faults.push('no width less both clearances');
  if (/(^|[;\s])height:\s*auto/.test(rule)) faults.push('the height follows the content');
  if (/border-radius/.test(rule)) faults.push('the window drops the modal radius');
  const block = css.slice(css.indexOf('@media (max-width: 560px)'));
  if (!/\[data-view="section"\] \.rx-account__rail,\s*\.rx-account\[data-view="sections"\] \.rx-account__pane \{ display: none;[^}]*\}/.test(block)) {
    faults.push('the window does not show one screen');
  }
  return faults;
};

test('the 560px window keeps its four clearances, a dvh height, the modal radius and one screen', () => {
  assert.deepEqual(phoneFaults(readFileSync(SHEET, 'utf8')), []);
});

test('the source check rejects the full-screen window #795 replaced', () => {
  const before = `@media (max-width: 560px) {
  .rx-modal.rx-account { width: 100vw; height: 100vh; height: 100dvh; border-radius: 0;
    flex-direction: column; } }`;
  const faults = phoneFaults(before);
  assert.ok(faults.length >= 6, `the old block passed: ${faults.join(', ')}`);
  assert.ok(faults.includes('the window drops the modal radius'));
});

test('the source check rejects the content height and the tabs #885 replaced', () => {
  const clear = SIDES.map((side) => `max(var(--space-4), env(safe-area-inset-${side}))`).join(' ');
  const before = `@media (max-width: 560px) {
  .rx-modal.rx-account { flex-direction: column; height: auto; margin: ${clear};
    width: calc(100vw - max(var(--space-4), env(safe-area-inset-left)) - max(var(--space-4), env(safe-area-inset-right)));
    max-height: calc(100dvh - max(var(--space-4), env(safe-area-inset-top)) - max(var(--space-4), env(safe-area-inset-bottom))); }
  .rx-account__tabs, .rx-account__who > .ui-btn { display: flex; } }`;
  assert.deepEqual(phoneFaults(before), ['no dvh height less both clearances', 'the height follows the content',
    'the window does not show one screen']);
});
