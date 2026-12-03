import { createRoot } from 'react-dom/client';
// @ts-expect-error -- the build appends `export { Requests }` to the story module
import { Requests } from '../../react/src/LoadMore.stories';

// Result prototype for #969: the built LoadMore story, with the built kit CSS and React JS.
// The Amberstone round viewer picks the state with the hash, such as `#error`, and changes
// it on `hashchange` with no reload. It sets `data-theme` on <html> for the theme.
// AUTO is set at build time: false for Load more, true for the infinite list.
declare const AUTO: boolean;
const SIZE = 25;
const ALL = 87;
const FAILED = 'The next requests did not load.';
type Shown = 'live' | 'idle' | 'loading' | 'error' | 'end';
const STATES: Shown[] = ['live', 'idle', 'loading', 'error', 'end'];
const fromHash = (): Shown => STATES.find((s) => s === window.location.hash.slice(1)) ?? 'live';

// The props of each state, as the stories give them. Live is the story as it runs: the
// second load fails once. Idle does not load by itself, so it stays a still picture.
const STATE = {
  live: { auto: AUTO },
  idle: { count: SIZE * 2 },
  loading: { count: SIZE * 2, loading: true, auto: AUTO },
  error: { count: SIZE * 2, error: FAILED, auto: AUTO },
  end: { count: ALL, auto: AUTO },
};

const root = document.documentElement;
const paint = () => { document.body.style.background = getComputedStyle(root).getPropertyValue('--bg').trim(); };
new MutationObserver(paint).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
paint();
const app = createRoot(document.getElementById('root')!);
const render = () => { const s = fromHash(); app.render(<Requests key={s} {...STATE[s]} />); };
window.addEventListener('hashchange', render);
render();
