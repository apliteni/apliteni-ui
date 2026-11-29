// Each rule heading on a guideline page carries its own anchor: the `id` the Markdown
// writes as `<!-- rule: id -->`. A guideline story opened with that fragment then scrolls
// the rule into view. The Overview is an index with no rules, so it is left out.
//
// Discover subjects from source and fail when a page is not measured. Weaken the rule and
// confirm that its test fails, as the mutation below does.
//
// Limits: JSDOM lays nothing out, so whether the fragment actually scrolls is the
// browser's question; this file holds the structure a scroll depends on.
import { act, type ReactElement } from 'react';
import { createRoot } from 'react-dom/client';
import { render } from '@testing-library/react';
import { afterAll, describe, expect, it } from 'vitest';

type Meta_ = { title: string };
type StoryModule = { default: Meta_ } & Record<string, { render: () => ReactElement }>;

const modules = import.meta.glob<StoryModule>('../../stories/guidelines/*.stories.tsx', { eager: true });
const pages = Object.keys(modules).sort().map(file => {
  const mod = modules[file];
  const [name, story] = Object.entries(mod).find(([key]) => key !== 'default')!;
  return { file, story };
});

const roots: ReturnType<typeof createRoot>[] = [];
const view = (page: (typeof pages)[number]) => {
  const host = document.createElement('div');
  const root = createRoot(host);
  act(() => root.render(page.story.render()));
  roots.push(root);
  return host;
};
afterAll(() => roots.forEach(root => act(() => root.unmount())));

/** `[data-rule="x"] → h2 id "y"` for every rule section whose `h2` id is not its rule id. */
const ruleHeadingIds = (root: Element) => {
  const problems: string[] = [];
  for (const section of root.querySelectorAll('[data-rule]')) {
    const id = section.getAttribute('data-rule');
    const heading = section.querySelector('h2');
    if (!heading || heading.id !== id) problems.push(`[data-rule="${id}"] → h2 id "${heading?.id ?? ''}"`);
  }
  return problems;
};

describe('guideline pages: every rule heading carries its anchor', () => {
  it.each(pages.filter(page => !page.file.endsWith('/Overview.stories.tsx')).map(page => [page.file, page] as const))('%s', (_, page) => {
    const root = view(page);
    expect(root.querySelectorAll('[data-rule]').length, 'no rule sections found: the page is not measured').toBeGreaterThan(0);
    expect(ruleHeadingIds(root)).toEqual([]);
  });
  it('the check reports a rule heading without its id', () => {
    const { container } = render(<section data-rule="text"><h2>Keep words readable</h2></section>);
    expect(ruleHeadingIds(container)).toEqual(['[data-rule="text"] → h2 id ""']);
  });
});
