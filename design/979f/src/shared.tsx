import '../../../src/index.css';
import './proto.css';
import { useEffect, useState, type ComponentType, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { Toast } from '../../../react/src';

declare global {
  const VARIANT: 'a' | 'b' | 'c';
}

const read = (allowed: readonly string[]) => {
  const key = location.hash.slice(1);
  return allowed.includes(key) ? key : allowed[0];
};

/** The state that the hash names, read at load and on each hash change. `turn` counts the reads, so a page can start a state again. */
export function useHashState<Key extends string>(allowed: readonly Key[]) {
  const [state, setState] = useState(() => ({ key: read(allowed) as Key, turn: 0 }));
  useEffect(() => {
    const onHash = () => setState(now => ({ key: read(allowed) as Key, turn: now.turn + 1 }));
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, [allowed]);
  return state;
}

export function Page({ title, lede, wide, children }: { title: string; lede?: string; wide?: boolean; children: ReactNode }) {
  return <main className={wide ? 'ui-app__main px-page px-page--wide' : 'ui-app__main px-page'}>
    <h1>{title}</h1>
    {lede && <p className="ui-app__sub">{lede}</p>}
    <div className="ui-app__body">{children}</div>
    <p className="px-sample">All data is fabricated.</p>
  </main>;
}

/** One frame for each interactive state of the new part, with the state's name under it. */
export function StateSheet({ title, wide, items }: { title: string; wide?: boolean; items: readonly { name: string; node: ReactNode }[] }) {
  return <main className="ui-app__main px-page px-page--wide">
    <h1>{title}</h1>
    <ul className={wide ? 'px-states px-states--wide' : 'px-states'}>
      {items.map(({ name, node }) => <li key={name} className="px-states__item">
        <div className="px-states__frame">{node}</div>
        <p className="px-states__name">{name}</p>
      </li>)}
    </ul>
    <p className="px-sample">All data is fabricated.</p>
  </main>;
}

export const shown = (state?: string) => (state && state !== 'rest' ? ` is-${state}` : '');

export function mount(App: ComponentType) {
  const theme = new URLSearchParams(location.search).get('theme');
  if (theme === 'dark' || theme === 'light') document.documentElement.dataset.theme = theme;
  createRoot(document.getElementById('root')!).render(<Toast><App /></Toast>);
}
