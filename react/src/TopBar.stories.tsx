import { useEffect, useState, type ReactNode } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { TopBar, ViewSwitch, VersionSwitcher, AccountMenu, type Version } from './TopBar';
import { ThemeToggle } from './ThemeToggle';
import { NavTabs, type NavTabItem } from './NavTabs';

const VERSIONS: Version[] = [
  { value: 'phoenix.2026.002', label: 'phoenix.2026.002', badge: 'live' },
  { value: 'phoenix.2026.001', label: 'phoenix.2026.001', badge: 'archive' },
];
const VIEWS = [{ id: 'deck', label: 'Deck' }, { id: 'text', label: 'Text' }];

const meta: Meta<typeof TopBar> = { id: 'react-topbar', title: 'Components/TopBar', component: TopBar, parameters: { layout: 'fullscreen' } };
export default meta;

// ThemeToggle writes the theme onto the document, so the story puts back what it found.
function KeepTheme({ children }: { children: ReactNode }) {
  const [found] = useState(() => ['data-theme', 'data-theme-choice'].map(
    (name) => [name, document.documentElement.getAttribute(name)] as const));
  useEffect(() => () => {
    for (const [name, value] of found) {
      if (value === null) document.documentElement.removeAttribute(name);
      else document.documentElement.setAttribute(name, value);
    }
  }, [found]);
  return <>{children}</>;
}

function Bar({ view = 'deck', signedOut = false, open = false }: { view?: string; signedOut?: boolean; open?: boolean }) {
  const [version, setVersion] = useState(VERSIONS[0].value);
  const [current, setCurrent] = useState(view);
  return <KeepTheme><TopBar
    view={<ViewSwitch items={VIEWS} active={current} renderLink={(item, props) =>
      <a {...props} onClick={(e) => { e.preventDefault(); setCurrent(item.id); }} />} />}
    version={<VersionSwitcher versions={VERSIONS} value={version} onChange={setVersion} defaultOpen={open} />}
    theme={<ThemeToggle />}
    account={signedOut ? undefined : <AccountMenu name="Ada Lovelace" email="ada@apliteni.com" />} /></KeepTheme>;
}

export const Full: StoryObj = { render: () => <Bar /> };
export const SignedOut: StoryObj = { name: 'Signed out', render: () => <Bar view="text" signedOut /> };
export const VersionOpen: StoryObj = { name: 'Version menu open', render: () => <Bar open /> };
export const AccountOpen: StoryObj = {
  name: 'Account menu open',
  render: () => <KeepTheme><TopBar view={<ViewSwitch items={VIEWS} active="deck" />} theme={<ThemeToggle />}
    account={<AccountMenu name="Ada Lovelace" email="ada@apliteni.com" defaultOpen />} /></KeepTheme>,
};

export const DisabledAccountRow: StoryObj = {
  name: 'Disabled account row',
  render: () => <KeepTheme><TopBar account={<AccountMenu name="Ada Lovelace" email="ada@apliteni.com" defaultOpen
    items={[
      { label: 'Available page', value: 'available', href: '#available' },
      { label: 'Unavailable page', value: 'unavailable', href: '#unavailable', disabled: true },
    ]} />} /></KeepTheme>,
};

const SECTIONS: NavTabItem[] = [
  { id: 'mission', label: 'Mission' },
  { id: 'values', label: 'Values' },
  { id: 'strategy', label: 'Strategy' },
];
const texts = {
  long: (title: string) => `${title} paragraph. A long reading paragraph runs over several lines at the widest column and over more lines on a phone, so the page stays tall enough for the reading bar to travel and each section link to earn its turn.`,
  usual: (title: string) => `${title} paragraph. A usual paragraph of reading text sits between the longer blocks and keeps the page easy to skim.`,
  short: (title: string) => `${title}, a short paragraph.`,
};
type Kind = keyof typeof texts;
const PART = (title: string, id: string, kinds: Kind[]) => (
  <section className="ui-read__part ui-stack" id={id} aria-labelledby={`${id}-title`}>
    <h2 className="ui-section-title" id={`${id}-title`}>{title}</h2>
    {kinds.map((kind, i) => <p key={i}>{texts[kind](title)}</p>)}
  </section>
);
const READING_SECTIONS: Record<string, Kind[]> = {
  mission: ['long', 'usual', 'short', 'usual', 'long'],
  values: ['usual', 'long', 'usual', 'short', 'usual', 'long', 'usual', 'short', 'usual', 'long', 'usual', 'short', 'usual', 'long'],
  strategy: ['usual', 'short', 'usual', 'long', 'usual', 'short', 'usual', 'long', 'usual', 'short', 'usual', 'long', 'usual', 'short'],
};

export const Reading: StoryObj<{ hideOnScroll: boolean }> = {
  name: 'Reading bar',
  args: { hideOnScroll: false },
  render: ({ hideOnScroll }) => {
    const [version, setVersion] = useState(VERSIONS[0].value);
    const [current, setCurrent] = useState(SECTIONS[0].id);
    useEffect(() => {
      const pick = () => {
        const line = window.innerHeight / 3;
        let id = SECTIONS[0].id;
        for (const section of SECTIONS) {
          const el = document.getElementById(section.id);
          if (el && el.getBoundingClientRect().top <= line) id = section.id;
        }
        setCurrent(id);
      };
      pick();
      window.addEventListener('scroll', pick, { passive: true });
      window.addEventListener('resize', pick);
      return () => {
        window.removeEventListener('scroll', pick);
        window.removeEventListener('resize', pick);
      };
    }, []);
    return <KeepTheme><div className="ui-read" id="top">
      <TopBar reading hideOnScroll={hideOnScroll} word="Handbook" brandHref="#top"
        view={<NavTabs items={SECTIONS} active={current} aria-label="Sections" ariaCurrent="location" />}
        version={<VersionSwitcher versions={VERSIONS} value={version} onChange={setVersion} align="end" />}
        account={<AccountMenu name="Ada Lovelace" email="ada@apliteni.com" withTheme
          items={[
            { label: 'Connect agent', value: 'agent', icon: 'plug' },
            { label: 'Feedback', value: 'feedback', icon: 'chat' },
          ]} />} />
      <main className="ui-read__col">
        <div className="ui-read__head"><h1 className="ui-page-title">Apliteni Strategy</h1></div>
        <div className="ui-stack">
          {PART('Mission', 'mission', READING_SECTIONS.mission)}
          {PART('Values', 'values', READING_SECTIONS.values)}
          {PART('Strategy', 'strategy', READING_SECTIONS.strategy)}
        </div>
      </main>
    </div></KeepTheme>;
  },
};
