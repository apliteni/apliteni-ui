import '../../../src/index.css';
import './proto.css';
import { useEffect, useState, type ComponentType, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';

declare global {
  const PROTO: { row?: string; words?: string; check?: string; edit?: string; proposal?: string; variant?: string };
}

const read = (allowed: readonly string[]) => {
  const key = location.hash.slice(1);
  return allowed.includes(key) ? key : allowed[0];
};

/** The state that the hash names, read at load and on each hash change. `turn` counts the reads, so a page can start a state again. */
export function useHashState(allowed: readonly string[]) {
  const [state, setState] = useState(() => ({ key: read(allowed), turn: 0 }));
  useEffect(() => {
    const onHash = () => setState(now => ({ key: read(allowed), turn: now.turn + 1 }));
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, [allowed]);
  return state;
}

export function Page({ title, wide, children, disclosure = true }: { title: string; wide?: boolean; disclosure?: boolean; children: ReactNode }) {
  return <main className={wide ? 'ui-app__main proto-page proto-page--wide' : 'ui-app__main proto-page'}>
    <h1>{title}</h1>
    {disclosure && <p className="ui-wizard__state">All data is fabricated.</p>}
    <div className="ui-app__body">{children}</div>
  </main>;
}

export function mount(App: ComponentType) {
  document.documentElement.dataset.theme = new URLSearchParams(location.search).get('theme') === 'dark' ? 'dark' : 'light';
  createRoot(document.getElementById('root')!).render(<App />);
}
