/* Rule: the Overview lists every guideline page, and every link it builds is a
 * story id Storybook actually publishes. See AGENTS.md#the-guidelines-collection.
 *
 * An index that misses a page is worse than no index — the reader believes they
 * have seen the collection. So this gate never enumerates the pages: it
 * discovers them, the way the discovery rule asks a gate to.
 *
 * The ids the index links are held against the React stories by
 * react/src/guidelines.test.tsx, which reads the .stories.tsx modules and
 * Storybook's own id rule. This node gate holds the content half.
 *
 * Discover subjects from source and check the coverage count.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

import { PAGES, LINKS, GROUPS } from './_overview.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const files = readdirSync(here).filter((f) => f.endsWith('.js') && !f.endsWith('.test.js')).sort();

/** Every content module beside this test that publishes RULES — a guideline page. */
const contentPages = [];
for (const file of files) {
  const mod = await import(path.join(here, file));
  if (Array.isArray(mod.RULES)) contentPages.push({ file, mod });
}

test('the pages discovered on disk are the pages the Overview lists', () => {
  assert.ok(contentPages.length > 0, 'no content module publishes RULES — this gate is checking nothing');

  const listed = new Map(PAGES.map((p) => [p.title, p]));
  const problems = [];

  for (const { file, mod } of contentPages) {
    const page = listed.get(mod.TITLE);
    if (!page) {
      problems.push(`stories/guidelines/${file} publishes ${mod.RULES.length} rules under `
        + `"${mod.TITLE}", and the Overview does not list it. A reader of the index would `
        + 'never learn the page exists — add the module to ENTRIES in '
        + 'stories/guidelines/_overview.js.');
      continue;
    }
    listed.delete(mod.TITLE);
  }

  for (const title of listed.keys()) {
    problems.push(`the Overview lists "${title}", and no content module in stories/guidelines/ `
      + 'publishes RULES under that title — the row links somewhere nobody maintains.');
  }

  assert.deepStrictEqual(problems, [], `the Overview index and the pages on disk disagree:\n  ${problems.join('\n  ')}`);
});

// The files that link the Overview by id — a story id is the kind of string that
// is right when it is written and wrong a rename later. The Overview's own id is
// `guidelines-overview--overview`, which the React Overview story publishes.
test('the pointers into the collection name the Overview story', () => {
  const found = [];
  for (const file of ['README.md', 'docs/README.md', 'site/index.html']) {
    const text = readFileSync(path.join(root, file), 'utf8');
    for (const m of text.matchAll(/\/\?path=\/story\/(guidelines-overview--overview)/g)) {
      found.push(`${file} → ${m[1]}`);
    }
  }
  assert.ok(found.length > 0, 'nothing outside Storybook links the guidelines — the collection is unreachable');
});

// The ids the last static build actually published. Gitignored, so absent in a
// fresh clone and in any job that tests before it builds — checked when it is
// there, and never a reason to fail when it is not.
test('the built Storybook publishes the ids the index links', { skip: !existsSync(path.join(root, 'storybook-static/index.json')) && 'no storybook-static/index.json — run npm run build-storybook' }, () => {
  const built = JSON.parse(readFileSync(path.join(root, 'storybook-static/index.json'), 'utf8'));
  const problems = PAGES
    .filter((p) => !built.entries[p.id])
    .map((p) => `the Overview links "${p.title}" to story ${p.id}, and the build in `
      + 'storybook-static/ published no such story. If the page was renamed, rebuild with '
      + '`npm run build-storybook` and look again.');

  assert.deepStrictEqual(problems, [], `an index link is missing from the built Storybook:\n  ${problems.join('\n  ')}`);
});

import { parseGuideline } from './_markdown.js';

test('the packaged Overview links every Markdown page and Storybook reads that index', () => {
  const directory = path.join(root, 'guidelines');
  const index = parseGuideline(readFileSync(path.join(directory, 'overview.md'), 'utf8'));
  assert.equal(index.blurb, '');
  assert.deepEqual(LINKS.map(link => link.title), PAGES.map(page => page.title));
  assert.deepEqual(LINKS.map(link => link.href), PAGES.map(page => page.href));
  assert.deepEqual(LINKS.map(link => link.summary), PAGES.map(page => page.summary));
  const rules = PAGES.reduce((count, page) => count + page.rules.length, 0);
  // 150: Dense tables gained top-align (#806). Notifications added three rules (#798).
  // 152: Dense tables gained control-size (#822). Button labels gained one-shape (#823).
  // 151: Component choice lost one-category (#832).
  // 152: The page gained sidebar (#843).
  // 153: The page gained bar-end (#847). Labels and titles gained category-compact (#852).
  // 155: The page gained branded-background (#850).
  // 160: Session expired added five rules (#854).
  // 161: The page gained sign-in-note (#850).
  // 162: Dashboards and reports gained soft-lines-between-blocks (#850).
  // 163: Text length gained field-length (#850).
  // 164: Dashboards and reports gained bar-labels (#863).
  // 165: Colour and theming gained neutral-selection (#867).
  // 170: Three-column page added three rules and Wizard four (#871).
  // 172: Three-column page gained selected-parent and replace-children (#871).
  // 173: Three-column page gained column-header (#871).
  // 174: Drawers gained save-under-form (#887).
  // 177: Dropdown added group-labels (#886).
  // 178: Drawers gained status-after-title (#868).
  // 179: Dropdown added trigger-value (#899).
  // 180: Motion gained hover-at-once (#865).
  // 181: Motion gained every-change (#900).
  // 182: The page gained sidebar-column (#869).
  // 183: Dashboards and reports gained trend-in-head (#863).
  // 184: Dense tables added filter-chip-width (#915).
  // 188: Selection bar added three rules and Component choice selection-bar (#902).
  // 190: Toast added two rules (#907).
  // 193: Task list added task-board and task-head, and Notification email added task-mail (#866).
  // 192: Colour and theming lost both-themes, a contributor's step before a PR (#877).
  // 194: Dashboards and reports gained card-parts and chart-kind (#870).
  // 196: Pagination added load-more and infinite-list (#969).
  // 197: Button labels gained field-action (#979).
  // 198: Component choice gained choice-form (#979).
  // 201: Dropdown added panel-error, panel-head and unread-rows (#970).
  // 202: Dropdown added row-parts (#970).
  // 215: Cards added twelve rules and Spacing flat-gap (#987).
  // 214: the Success panel left the kit with Match confirmation scale (#1009).
  // 215: Destructive actions gained quiet-buttons (#1043).
  // 216: Labels and titles gained distinct-facts (#1044).
  // 226: Wizard gained row-step-name (#1234).
  // 229: Wizard gained step-description, step-line and actions-row (#1233).
  // 234: Drawers gained widest-for-a-table and one-scroll (#1272).
  // 237: Charts gained day-grid-no-legend (#1280).
  assert.equal(rules, 237);
  // Each is named. The unread row weight and the dropdown error part landed in #970, so
  // no rule waits on the kit now.
  const gaps = PAGES.flatMap(page => page.gaps);
  assert.deepEqual(gaps.map(rule => `${rule.id} #${rule.unmet.issue}`),
    [],
    'update the Overview when a rule becomes unmet or its gap closes');
});

// The index draws one card for each group and lists a page only in its own
// group's card, so a page with no line or an unknown group drops out of view.
test('every page has a line and a card on the Overview', () => {
  const problems = PAGES.flatMap((page) => [
    ...(typeof page.summary === 'string' && page.summary.trim() ? [] : [`"${page.title}" has no one-line summary in ENTRIES`]),
    ...(GROUPS.includes(page.group) ? [] : [`"${page.title}" is in group "${page.group}", which is not in GROUPS`]),
  ]);
  for (const group of GROUPS) {
    if (!PAGES.some((page) => page.group === group)) problems.push(`the card "${group}" lists no page`);
  }
  assert.deepStrictEqual(problems, [], `the Overview would hide a page or draw an empty card:\n  ${problems.join('\n  ')}`);
});
