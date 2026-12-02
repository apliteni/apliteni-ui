// The guideline pages, found by their story files, for the guideline page tests.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { ReactElement } from 'react';
import { render } from '@testing-library/react';
import { storyNameFromExport, toId } from 'storybook/internal/csf';

type Meta_ = { id?: string; title: string };
type StoryModule = { default: Meta_ } & Record<string, { render: (args: unknown, ctx: unknown) => ReactElement }>;

const modules = import.meta.glob<StoryModule>('../../../stories/guidelines/*.stories.tsx', { eager: true });
// A path is read from react/src, as the tests that call it are.
export const read = (rel: string) => readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', rel), 'utf8');

export const pages = Object.keys(modules).sort().map(file => {
  const mod = modules[file];
  const [name, story] = Object.entries(mod).find(([key]) => key !== 'default')!;
  return { file: file.replace('../../../', '../../'), id: toId(mod.default.id ?? mod.default.title, storyNameFromExport(name)), story };
});
export type Page = typeof pages[number];
export const mount = (page: Page) => render(page.story.render({}, {})).container;
