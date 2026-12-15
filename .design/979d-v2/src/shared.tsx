import '../../../src/index.css';
import './proto.css';
import { useEffect, useState, type ComponentType, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';

const read = (allowed: string[]) => {
  const key = location.hash.slice(1);
  return allowed.includes(key) ? key : allowed[0];
};

export function useVariant(allowed: string[] = ['a']) {
  const [variant, setVariant] = useState(() => read(allowed));
  useEffect(() => {
    const onHash = () => setVariant(read(allowed));
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, [allowed]);
  return variant;
}

export function Page({ title, tools, children }: { title: string; tools?: ReactNode; children: ReactNode }) {
  return <main className="ui-app__main proto-page">
    {tools ? <div className="ui-app__title-row"><h1>{title}</h1><div className="ui-app__tools">{tools}</div></div> : <h1>{title}</h1>}
    <div className="ui-app__body">{children}</div>
  </main>;
}

export function mount(App: ComponentType) {
  // Why: the hash is the variant key, so a demo link to a fragment must not change it.
  document.addEventListener('click', (e) => {
    const link = (e.target as Element).closest?.('a[href^="#"]');
    if (link && !['#a', '#b', '#c'].includes(link.getAttribute('href')!)) e.preventDefault();
  });
  createRoot(document.getElementById('root')!).render(<App />);
}
