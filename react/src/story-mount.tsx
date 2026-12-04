// Mounts every story of the catalogue in the light theme, one at a time, and hands each mounted
// page to a gate. Shared by the gates that read every story, so none repeats the walk. #987
import type { ReactElement } from 'react';
import { createRoot } from 'react-dom/client';
import { act } from 'react';

type Story = { render?: (args: unknown, ctx: unknown) => ReactElement; args?: Record<string, unknown> };
type StoryModule = { default?: Story } & Record<string, unknown>;
const modules = import.meta.glob<StoryModule>(['./**/*.stories.tsx', '../../stories/**/*.stories.tsx'], { eager: true });

/** Calls `visit` with `file:Story` and the document body of each mounted story. Returns the stories that threw. */
export function mountStories(visit: (where: string, page: HTMLElement) => void): string[] {
  document.documentElement.setAttribute('data-theme', 'light');
  const problems: string[] = [];
  for (const file of Object.keys(modules).sort()) {
    const def = modules[file].default || {};
    for (const [name, story] of Object.entries(modules[file])) {
      const render = name !== 'default' && story && typeof story === 'object' ? (story as Story).render || def.render : undefined;
      if (typeof render !== 'function') continue;
      const args = { ...def.args, ...(story as Story).args };
      const StoryRender = () => render(args, { globals: { theme: 'light' }, args });
      const host = document.body.appendChild(document.createElement('div'));
      const root = createRoot(host);
      try {
        act(() => root.render(<StoryRender />));
        visit(`${file}:${name}`, document.body);
      } catch (err) {
        problems.push(`${file}:${name} → render threw: ${(err as Error)?.message}`);
      }
      act(() => root.unmount());
      host.remove();
    }
  }
  return problems;
}
