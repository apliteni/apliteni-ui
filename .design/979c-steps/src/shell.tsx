import { useEffect, useState, type MouseEvent, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import '../../../src/index.css';
import { AppShell } from '../../../react/src/AppShell';
import { SelectField } from '../../../react/src/Field';
import { Toast } from '../../../react/src/Toast';
import './proto.css';

export type Choice = { value: string; label: string };
export type ProtoPage = {
  title: string;
  pathname: string;
  layouts: Choice[];
  states: Choice[];
  render: (layout: string, state: string) => ReactNode;
};

const sections = [
  { href: '/home', label: 'Home', icon: 'home' },
  { href: '/account', label: 'Account', icon: 'bank' },
  { href: '/team', label: 'Team', icon: 'user' },
  { href: '/audit', label: 'Audit log', icon: 'clock' },
  { href: '/settings', label: 'Settings', icon: 'gear' },
];

const read = (page: ProtoPage) => {
  const [layout, state] = location.hash.slice(1).split('/');
  return {
    layout: page.layouts.some(choice => choice.value === layout) ? layout : page.layouts[0].value,
    state: page.states.some(choice => choice.value === state) ? state : page.states[0].value,
  };
};

function Screen({ page }: { page: ProtoPage }) {
  const [at, setAt] = useState({ ...read(page), run: 0 });
  useEffect(() => {
    const reload = () => setAt(now => ({ ...read(page), run: now.run + 1 }));
    window.addEventListener('hashchange', reload);
    return () => window.removeEventListener('hashchange', reload);
  }, [page]);
  const go = (layout: string, state: string) => { location.hash = `${layout}/${state}`; };
  const stay = (event: MouseEvent) => {
    if ((event.target as Element).closest('a[href^="/"]')) event.preventDefault();
  };
  return <div onClick={stay}>
    <AppShell word="Ledger" pathname={page.pathname} title={page.title} sections={sections}
      account={{ name: 'Demo User', email: 'demo@example.com' }} onSignOut={() => {}}>
      <div className="proto-page">
        <div className="proto-bar" role="group" aria-label="Prototype controls">
          <SelectField label="Prototype layout" size="sm" value={at.layout} onChange={event => go(event.target.value, at.state)}>
            {page.layouts.map(choice => <option key={choice.value} value={choice.value}>{choice.label}</option>)}
          </SelectField>
          <SelectField label="Prototype state" size="sm" value={at.state} onChange={event => go(at.layout, event.target.value)}>
            {page.states.map(choice => <option key={choice.value} value={choice.value}>{choice.label}</option>)}
          </SelectField>
        </div>
        <Toast key={`${at.layout}/${at.state}/${at.run}`}>{page.render(at.layout, at.state)}</Toast>
      </div>
    </AppShell>
  </div>;
}

const submitOf = (target: EventTarget | null) => {
  const button = target instanceof Element ? target.closest<HTMLButtonElement>('button[type="submit"]') : null;
  return button?.form ?? null;
};
const send = (form: HTMLFormElement, event: Event) => {
  event.preventDefault();
  form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
};

// Why: a sandboxed preview frame blocks form submission, so a kit form would not answer there.
function keepForms() {
  document.addEventListener('click', event => {
    const form = submitOf(event.target);
    if (form) send(form, event);
  }, true);
  document.addEventListener('keydown', event => {
    const field = event.target;
    if (event.key !== 'Enter' || event.shiftKey || event.isComposing) return;
    if (!(field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement) || !field.form) return;
    event.stopPropagation();
    send(field.form, event);
  }, true);
}

export function mount(page: ProtoPage) {
  keepForms();
  createRoot(document.getElementById('root')!).render(<Screen page={page} />);
}
