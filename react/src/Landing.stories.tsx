import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { TopBar, ViewSwitch, VersionSwitcher, type Version } from './TopBar';
import { Footer } from './Footer';
import { Card } from './primitives/Card';
import { Button } from './primitives/Button';
import { Badge } from './primitives/Badge';
import { Icon } from './primitives/Icon';
import { Segmented } from './Segmented';
import { ThemeToggle } from './ThemeToggle';

const meta: Meta = {
  title: 'Showcases/Landing Page',
  id: 'apps-landing-page',
  parameters: { layout: 'fullscreen' },
};
export default meta;

const VERSIONS: Version[] = [
  { value: 'v2.4', label: 'v2.4', badge: 'live' },
  { value: 'v2.3', label: 'v2.3', badge: 'archive' },
];
const VIEWS = [{ id: 'board', label: 'Board' }, { id: 'list', label: 'List' }];

const features = [
  { icon: 'plug', tone: 'ui-badge--info', title: 'Works with your tools', body: 'Connect your calendar, chat and email. Tasks arrive where your team already works.' },
  { icon: 'shield', tone: 'ui-badge--danger', title: 'Access you control', body: 'Invite guests to one project only. Remove access in one click. You always see who can read what.' },
  { icon: 'compass', tone: '', title: 'Clear priorities', body: 'Tasks, owners and due dates for the whole team in one place.' },
  { icon: 'layers', tone: 'ui-badge--warn', title: 'Board or list', body: 'The same tasks as a board of columns or as a sorted list.' },
  { icon: 'bolt', tone: '', title: 'Release notes', body: 'Each release lists what changed. Earlier releases stay available.' },
] as const;

function FeatureDemo({ index }: { index: number }) {
  const [choice, setChoice] = useState(0);
  if (index === 0) return <><Badge variant="info">Calendar</Badge><Badge variant="info">Chat</Badge><Badge variant="info">Email</Badge></>;
  if (index === 1) return <><Badge variant="live">Guest</Badge><Button variant="danger" size="sm">Remove</Button></>;
  if (index === 2) return <><Badge variant="info">Tasks</Badge><Badge variant="info">Owners</Badge><Badge variant="info">Due dates</Badge></>;
  if (index === 3) return <Segmented label="View" size="sm" options={[{ label: 'Board', value: 'board' }, { label: 'List', value: 'list' }]}
    value={choice === 0 ? 'board' : 'list'} onChange={(value) => setChoice(value === 'board' ? 0 : 1)} />;
  return <><code className="ui-code">v2.4</code><Badge variant="live">Live</Badge></>;
}

function FeatureCard({ item, index }: { item: typeof features[number]; index: number }) {
  return <Card className="landing-cell">
    <div style={{ marginBottom: 'var(--space-3)' }}>
      <span className={`ui-card__icon ${item.tone}`} aria-hidden="true"><Icon name={item.icon} /></span>
    </div>
    <h3 className="ui-card__title">{item.title}</h3>
    <p className="ui-card__sub">{item.body}</p>
    <div className="landing-demo"><FeatureDemo index={index} /></div>
  </Card>;
}

function LandingPage() {
  const [version, setVersion] = useState(VERSIONS[0].value);
  const [view, setView] = useState('board');
  return <>
    <style>{`
      .landing-grid { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:var(--space-4); }
      .landing-grid > :first-child { grid-column:span 2; }
      .landing-cell { display:flex; flex-direction:column; }
      .landing-demo { margin-top:auto; display:flex; align-items:center; gap:var(--space-2); flex-wrap:wrap; }
      @media (max-width:720px) {
        .landing-grid { grid-template-columns:1fr; }
        .landing-grid > :first-child { grid-column:auto; }
      }
    `}</style>
    <TopBar word="Tasks" brandHref="#top"
      view={<ViewSwitch items={VIEWS} active={view} renderLink={(item, props) =>
        <a {...props} onClick={(event) => { event.preventDefault(); setView(item.id); }} />} />}
      version={<VersionSwitcher versions={VERSIONS} value={version} onChange={setVersion} />}
      theme={<ThemeToggle />} />
    <main id="top">
      <section className="ui-hero">
        <h1 className="ui-hero__title">Plan the week with your team</h1>
        <p className="ui-hero__sub">Northwind Tasks keeps the work of your team on one board. Assign a task, set a due date and see what is late.</p>
        <div className="ui-hero__cta">
          <Button variant="primary" size="lg" icon="layers">Start a free trial</Button>
          <Button variant="secondary" size="lg" iconRight="arrowRight">See a sample board</Button>
        </div>
      </section>
      <section id="features" style={{ maxWidth: 1080, margin: '0 auto', padding: '20px 26px 90px' }}>
        <div className="ui-section-head" style={{ marginBottom: 44 }}>
          <h2>For teams of every size</h2>
        </div>
        <div className="landing-grid">
          {features.map((item, index) => <FeatureCard key={item.title} item={item} index={index} />)}
        </div>
      </section>
      <section id="integrations" style={{ maxWidth: 900, margin: '0 auto 100px', paddingInline: 26 }}>
        <Card pad="lg">
          <div className="ui-section-head" style={{ marginBottom: 0, maxWidth: 'none' }}>
            <h2>Bring your tools along</h2>
            <p>Connect your calendar and chat in a few minutes. Disconnect them anytime from your account.</p>
            <div style={{ marginTop: 'var(--space-5)' }}>
              <div className="ui-hero__cta">
                <Button variant="primary" size="lg" icon="plug">Connect a tool</Button>
                <Button variant="ghost" size="lg">View the docs</Button>
              </div>
            </div>
          </div>
        </Card>
      </section>
    </main>
    <Footer variant="full" word="Tasks" brandHref="#top"
      tagline="One place for the tasks of your team, on a board or in a list."
      columns={[
        { title: 'Product', links: [
          { label: 'Board', href: '#board' }, { label: 'List', href: '#list' }, { label: 'Integrations', href: '#integrations' },
        ] },
        { title: 'Developers', links: [
          { label: 'API', href: '#api' },
          { label: 'GitHub', href: '#' },
        ] },
      ]}
      social={[
        { label: 'GitHub', href: '#', icon: 'github' },
        { label: 'Email', href: 'mailto:hello@example.com', icon: 'mail' },
      ]}
      legal="© Northwind" legalLinks={[{ label: 'Privacy', href: '#privacy' }, { label: 'Terms', href: '#terms' }]} />
  </>;
}

export const Default: StoryObj = { render: () => <LandingPage /> };
