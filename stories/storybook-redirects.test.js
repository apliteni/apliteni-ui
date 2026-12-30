/* Rule: every link the vanilla Storybook published still opens a story (#429, PR 4).
 * The owner chose to keep the old links: the 70 ids the one Storybook still publishes
 * as they were, and a redirect for each old component id to the React story that
 * shows the same part. Both lists are frozen in .storybook/redirects.js.
 *
 * The stories are read the way Storybook indexes them: each React story file is
 * parsed by Storybook's own CSF reader, and its ids come out of that, not out of a
 * list kept here.
 *
 * Discover subjects from source and check the coverage count.
 * Weaken the rule and confirm that its test fails.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, globSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadCsf } from 'storybook/internal/csf-tools';
import { sortStoriesV7 } from 'storybook/preview-api';
import mainConfig from '../.storybook/main.js';
import { KEPT, REDIRECTS, redirectedSearch } from '../.storybook/redirects.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// The globs .storybook/main.js gives Storybook.
const files = ['react/src/**/*.stories.@(tsx|ts)', 'stories/**/*.stories.@(tsx|ts)']
  .flatMap(glob => globSync(glob.replace('@(tsx|ts)', '{tsx,ts}'), { cwd: root }));
const idsIn = (file) => loadCsf(readFileSync(path.join(root, file), 'utf8'), { fileName: file, makeTitle: t => t })
  .parse().stories.map(story => story.id);
const metaTitleOf = (file) => loadCsf(readFileSync(path.join(root, file), 'utf8'), { fileName: file, makeTitle: t => t })
  .parse().meta.title;
const published = new Set(files.flatMap(idsIn));

// #1157 fixes the top-level reading order. The second-level order of each section
// stays in the storySorts config, so the checks hold the fixed top level and the
// config's own second-level lists. A title in no list falls after the listed ones.
const TOP_SECTIONS = ['Foundations', 'Guidelines', 'Components', 'Showcases'];
const subsectionsIn = (order) => {
  const subsections = {};
  order.forEach((item, i) => {
    if (typeof item === 'string' && Array.isArray(order[i + 1])) subsections[item] = order[i + 1];
  });
  return subsections;
};
const sectionsOf = (entries) => [...new Set(entries.map((e) => e.title.split('/')[0]))];
const subsectionsOf = (entries, section) => [...new Set(
  entries.filter((e) => e.title.split('/')[0] === section).map((e) => e.title.split('/')[1]),
)];
// Asserts the fixed top-level order, and in each section the second-level titles
// the config lists lead in the listed order.
const checkOrder = (entries, order) => {
  assert.deepEqual(sectionsOf(entries), TOP_SECTIONS,
    'top-level sections are Foundations, Guidelines, Components, Showcases');
  const subsections = subsectionsIn(order);
  for (const section of TOP_SECTIONS) {
    const observed = subsectionsOf(entries, section);
    const listed = subsections[section].filter((t) => observed.includes(t));
    assert.deepEqual(observed.slice(0, listed.length), listed,
      `${section} second-level titles follow the order list`);
  }
};

const missingTargets = (redirects, ids) => Object.entries(redirects).filter(([, to]) => !ids.has(to)).map(([from, to]) => `${from} -> ${to}`);

test('the walk reads the story files Storybook indexes', () => {
  assert.ok(files.length >= 90, `only ${files.length} story files found`);
  assert.ok(published.size > 300, `only ${published.size} story ids found`);
});

test('the sidebar has Components, Foundations, Guidelines and Showcases, and no two titles clash', () => {
  const titles = files.map(metaTitleOf);
  const sections = [...new Set(titles.map((t) => t.split('/')[0]))].sort();
  assert.deepEqual(sections, ['Components', 'Foundations', 'Guidelines', 'Showcases']);
  const clash = titles.filter((t, i) => titles.indexOf(t) !== i);
  assert.deepEqual([...new Set(clash)], [], 'two story files declare the same title');
});

// #1157: the sidebar reads its top-level order from storySorts in main.js, so the
// sections show Foundations, Guidelines, Components, Showcases — Foundations first.
// The check applies Storybook's own sorter to the titles the walk finds, not a
// re-read of the strings in main.js, so a config Storybook ignores cannot pass.
// Limits: the sorter check reads the config, not the built sidebar; the built-index
// check below covers the build and skips when storybook-static is not built.
test('the storySorts config orders the sections and their second-level titles', () => {
  assert.ok(Array.isArray(mainConfig.storySorts) && mainConfig.storySorts.length === 1,
    'main.js declares one storySorts sorter');
  const entries = files.map((file, i) => ({
    id: `walk-${i}`, title: metaTitleOf(file), name: 'Default', importPath: file,
  }));
  const sorted = sortStoriesV7(entries, mainConfig.storySorts[0], files);
  checkOrder(sorted, mainConfig.storySorts[0].order);
});

// The built index.json is the order Storybook really emitted, so a build where
// Storybook ignores main.js storySorts fails here even if the sorter check passes.
// npm test runs before build-storybook, so it skips here; STORYBOOK_BUILT=1 turns
// the skip into a failure and make check-slow re-runs it after the build.
const builtIndex = path.join(root, 'storybook-static', 'index.json');
test('the built storybook index keeps the same order', {
  skip: !process.env.STORYBOOK_BUILT && !existsSync(builtIndex)
    ? 'storybook-static/index.json is not built; build Storybook or set STORYBOOK_BUILT=1'
    : false,
}, () => {
  assert.ok(existsSync(builtIndex), 'STORYBOOK_BUILT=1 but storybook-static/index.json is missing');
  const built = JSON.parse(readFileSync(builtIndex, 'utf8'));
  const entries = Object.values(built.entries).map((e) => ({ title: e.title }));
  checkOrder(entries, mainConfig.storySorts[0].order);
});

// Storybook shows a file with one story as one sidebar entry only when the story's
// name is the last part of the title. Dense tables showed "Dense Tables" inside a
// "Dense tables" group until #877.
test('each guideline page shows one sidebar entry under its own title', () => {
  const pages = files.filter(f => metaTitleOf(f).startsWith('Guidelines/'));
  assert.ok(pages.length >= 30, `only ${pages.length} guideline story files found`);
  const nested = pages.flatMap(file => {
    const csf = loadCsf(readFileSync(path.join(root, file), 'utf8'), { fileName: file, makeTitle: t => t }).parse();
    const last = csf.meta.title.split('/').at(-1);
    return csf.stories.length === 1 && csf.stories[0].name === last ? [] : [`${file}: ${csf.stories.map(s => s.name).join(', ')} under ${last}`];
  });
  assert.deepEqual(nested, []);
});

test('every id the one Storybook keeps is still published', () => {
  assert.equal(KEPT.length, 68, 'foundations 20, guidelines 23 and showcases 25');
  assert.deepEqual(KEPT.filter(id => !published.has(id)), []);
});

test('every old component link lands on a story that exists', () => {
  assert.equal(Object.keys(REDIRECTS).length, 138, 'the 130 vanilla component ids, the 2 removed React Breadcrumbs ids, the removed Signal contrast page, the 2 guideline pages that Charts holds, the 2 renamed guideline pages and the moved Permission denied story');
  assert.equal(REDIRECTS['components-feature-grid--default'], 'guidelines-component-choice--component-choice',
    'the Feature grid went with its classes (#877)');
  assert.deepEqual(['guidelines-stat-bands--stat-bands', 'guidelines-hover-readouts--hover-readouts'].map(id => REDIRECTS[id]),
    ['guidelines-charts--charts', 'guidelines-charts--charts'], 'the Charts page holds their rules (#877)');
  assert.deepEqual(['react-breadcrumbs--trail', 'react-breadcrumbs--with-icon'].map(id => REDIRECTS[id]),
    ['react-backlink--short', 'react-backlink--short'], 'the React Breadcrumbs stories went with the component (#736)');
  assert.deepEqual(['guidelines-layout-and-density--layout-and-density', 'guidelines-density-and-accents--density-and-accents'].map(id => REDIRECTS[id]),
    ['guidelines-layout--layout', 'guidelines-content-emphasis--content-emphasis'], 'the two guideline pages kept their rules under new names (#877)');
  assert.equal(REDIRECTS['react-loading-denied--permission-denied'], 'showcases-denied--permission-denied',
    'Permission denied moved to Showcases / Denied (#1009)');
  assert.deepEqual(missingTargets(REDIRECTS, published), []);
});

test('no redirect hides a story that is still published under its old id', () => {
  assert.deepEqual(Object.keys(REDIRECTS).filter(id => published.has(id)), []);
});

test('the check reports a redirect to a story that is gone', () => {
  assert.deepEqual(missingTargets({ 'components-x--y': 'react-gone--away' }, published), ['components-x--y -> react-gone--away']);
});

test('the address is rewritten in the manager and the preview, and left alone otherwise', () => {
  assert.equal(redirectedSearch('?path=/story/components-button--variants'), '?path=%2Fstory%2Freact-button--brand-icon');
  assert.equal(redirectedSearch('?path=/docs/components-table--empty&globals=theme:light'),
    '?path=%2Fdocs%2Freact-datatable-ledgers--empty&globals=theme%3Alight');
  assert.equal(redirectedSearch('?id=components-table--finance-data&viewMode=story'), '?id=react-datatable-ledgers--finance-data&viewMode=story');
  assert.equal(redirectedSearch('?path=/story/guidelines-layout-and-density--layout-and-density#use-the-measure-token'),
    '?path=%2Fstory%2Fguidelines-layout--layout%23use-the-measure-token');
  assert.equal(redirectedSearch('?path=/story/guidelines-spacing--spacing'), null);
  assert.equal(redirectedSearch(''), null);
});
