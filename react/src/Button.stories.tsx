import type { Meta, StoryObj } from '@storybook/react';
import { Fragment, useEffect, useRef, useState } from 'react';
import { Button } from './primitives/Button';
import { Card } from './primitives/Card';
import { Dropdown } from './Dropdown';

const meta: Meta = { id: 'react-button', title: 'Components/Button', parameters: { layout: 'fullscreen' } };
export default meta;

// Vendor artwork from the existing vanilla BrandIcon specimen.
const googleG = <svg width="17" height="17" viewBox="0 0 48 48" aria-hidden="true"><path fill="#4285F4" d="M45 24.5c0-1.6-.1-3.1-.4-4.5H24v8.5h11.8c-.5 2.7-2 5-4.4 6.6v5.5h7.1C42.7 36.4 45 30.9 45 24.5z"/><path fill="#34A853" d="M24 46c6 0 11-2 14.6-5.4l-7.1-5.5c-2 1.3-4.5 2.1-7.5 2.1-5.8 0-10.7-3.9-12.4-9.2H4.3v5.7C7.9 41.1 15.3 46 24 46z"/><path fill="#FBBC05" d="M11.6 27.9c-.4-1.3-.7-2.6-.7-4s.3-2.7.7-4v-5.7H4.3C2.8 17.3 2 20.6 2 24s.8 6.7 2.3 9.6l7.3-5.7z"/><path fill="#EA4335" d="M24 10.8c3.3 0 6.2 1.1 8.5 3.3l6.3-6.3C35 4.2 30 2 24 2 15.3 2 7.9 6.9 4.3 14.4l7.3 5.7C13.3 14.7 18.2 10.8 24 10.8z"/></svg>;
// The group gap between specimens and the inner gap inside one. A specimen keeps each
// button at its own width, so a wordless button stays a circle. why: docs/foundations.md#spacing-and-rhythm
// Each button stands in a toolbar, the kit row that gives it the 44px tap floor on a phone.
// why: guidelines/accessibility-floor.md#space-between-small-targets
const canvas = (children: React.ReactNode) => <div style={{ padding: 'var(--space-10)', minHeight: '100vh' }}>
  <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-8)', maxWidth: 640 }}>{children}</div>
</div>;
const specimen = (label: string, children: React.ReactNode) => <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 'var(--space-2)' }}>
  <div className="ui-eyebrow">{label}</div><div className="ui-toolbar">{children}</div>
</div>;

export const BrandIcon: StoryObj = {
  name: 'Branded (leading)',
  render: () => canvas(<>
    {specimen('Continue with Google — idle', <Button size="lg" leading={googleG}>Continue with Google</Button>)}
    {specimen('Signing in — busy:true', <Button size="lg" leading={googleG} busy>Continue with Google</Button>)}
  </>),
};

export const Links: StoryObj = {
  render: () => canvas(<>
    {specimen('Link', <Button href="#details" iconRight="arrowRight">View details</Button>)}
    {specimen('Disabled link', <Button href="#details" disabled>View details</Button>)}
    {specimen('Busy link', <Button href="#details" busy>View details</Button>)}
    {specimen('Link with artwork', <Button href="#sign-in" leading={googleG}>Continue with Google</Button>)}
  </>),
};

// The outline variant keeps a visible edge on a flat ground, for a glyph-only button.
// Both glyphs are on the closed list, and the words give the name and the hover title.
// why: guidelines/button-labels.md#earn-a-wordless-button
export const Outline: StoryObj = {
  name: 'Outline (icon only)',
  render: () => canvas(<>
    {specimen('Outline — idle', <Button variant="outline" icon="copy" iconOnly>Copy</Button>)}
    {specimen('Outline — second glyph', <Button variant="outline" icon="x" iconOnly>Close</Button>)}
  </>),
};

// One accent button at the top, then the quiet weights. A quiet button takes no accent on hover.
// why: guidelines/the-page.md#emphasize-one-action
// Each row holds only its own quiet weight: rest, small, busy and not available.
const QUIET = ['soft', 'outline', 'secondary', 'ghost'] as const;
// On a card the ghost label hangs its padding, so it starts on the card's text edge.
const weights = (title: string, onCard = false) => <>{QUIET.map(variant => <Fragment key={variant}>{specimen(`${title} — ${variant}`, <>
  {onCard && variant === 'ghost'
    ? <Button variant={variant} style={{ marginInlineStart: 'calc(-1 * (var(--btn-pad-x) + 1px))' }}>Import</Button>
    : <Button variant={variant}>Import</Button>}
  <Button variant={variant} size="sm">Export</Button>
  <Button variant={variant} busy>Sync</Button>
  <Button variant={variant} disabled>Archive</Button>
</>)}</Fragment>)}</>;
export const QuietWeights: StoryObj = {
  name: 'Quiet weights',
  render: () => canvas(<>
    {specimen('Primary, for comparison', <Button variant="primary">Create rule</Button>)}
    {weights('On the page')}
    <Card title="Payouts">
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-8)' }}>{weights('On a card', true)}</div>
    </Card>
  </>),
};

// The ghost-danger variant keeps the ghost's no-box rest and turns its ink the danger
// colour on hover and focus, for a quiet destructive button beside a primary action.
// why: guidelines/destructive-actions.md#quiet-destructive-buttons
const ghostDanger = (title: string) => specimen(title, <>
  <Button variant="ghost-danger">Remove</Button>
  <Button variant="ghost-danger" size="sm">Unlink</Button>
  <Button variant="ghost-danger" busy>Revoking</Button>
  <Button variant="ghost-danger" disabled>Archive</Button>
</>);
export const GhostDanger: StoryObj = {
  name: 'Ghost danger',
  render: () => canvas(<>
    {ghostDanger('On the page')}
    <Card title="Payouts">
      {ghostDanger('On a card')}
    </Card>
  </>),
};

// A danger button is quiet at rest. Under the pointer and with focus it takes the pink ink and
// a pink edge, never the accent edge. why: guidelines/destructive-actions.md#quiet-destructive-controls
export const Danger: StoryObj = {
  render: () => canvas(<>
    {specimen('Danger — rest, small and not available', <>
      <Button variant="danger">Delete invoice</Button>
      <Button variant="danger" size="sm">Delete draft</Button>
      <Button variant="danger" disabled>Delete account</Button>
    </>)}
  </>),
};

function BusyExample() {
  const [busy, setBusy] = useState(false);
  return canvas(<div className="ui-toolbar">
    <Button href="#details" leading={googleG} busy={busy} onClick={event => { event.preventDefault(); setBusy(true); }}>Continue with Google</Button>
    <Button variant="ghost" onClick={() => setBusy(false)}>Finish request</Button>
  </div>);
}
export const BusyTransition: StoryObj = { render: () => <BusyExample /> };

// The hint rises above the button, so the specimen leaves room for it.
// The result takes the button's place and the focus, so focus is not lost with the button.
function HoldExample({ variant, label, done }: { variant: 'primary' | 'danger'; label: string; done: string }) {
  const [confirmed, setConfirmed] = useState(false);
  const result = useRef<HTMLSpanElement>(null);
  useEffect(() => { if (confirmed) result.current?.focus(); }, [confirmed]);
  return canvas(<div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', paddingTop: 'var(--space-8)' }}>
    {confirmed
      // The success sentence's type, centred in the height of the md button it replaces.
      ? <div style={{ display: 'flex', alignItems: 'center', minHeight: 'var(--btn-height-md)' }}>
        <span ref={result} className="ui-sx__count-text" role="status" tabIndex={-1}>{done}</span>
      </div>
      : <div className="ui-toolbar"><Button hold variant={variant} onConfirm={() => setConfirmed(true)}>{label}</Button></div>}
  </div>);
}
export const HoldPrimary: StoryObj = {
  name: 'Hold to confirm (primary)',
  render: () => <HoldExample variant="primary" label="Send to 12 people" done="Sent to 12 people." />,
};
export const HoldDanger: StoryObj = {
  name: 'Hold to confirm (danger)',
  render: () => <HoldExample variant="danger" label="Delete workspace" done="Workspace deleted." />,
};

// A small button and a dropdown trigger in one form row share one height and one
// middle line. rev_5b88086f1604/d15
const PERIODS = [{ label: 'This month', value: 'month' }, { label: 'This quarter', value: 'quarter' }];
export const BesideTrigger: StoryObj = {
  name: 'Small, beside a dropdown trigger',
  render: () => canvas(<Card title="Export payouts"><form className="ui-toolbar" onSubmit={(e) => e.preventDefault()}>
    <Dropdown ariaLabel="Period" items={PERIODS} value="This month" selectedValue="month" />
    <Button size="sm" variant="primary" type="submit">Export</Button>
  </form></Card>),
};
