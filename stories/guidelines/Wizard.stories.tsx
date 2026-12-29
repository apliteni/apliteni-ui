// The shape of a rule: AGENTS.md#the-guidelines-collection
import type { Meta, StoryObj } from '@storybook/react';
import type { CSSProperties, ReactNode } from 'react';
import { GuidelinePage, noop } from '../_guideline';
import { Wizard, WizardActions, type WizardStep } from '../../react/src/Wizard';
import { StepForm } from '../../react/src/StepForm';
import { Field, SelectField } from '../../react/src/Field';
import { Card } from '../../react/src/primitives/Card';
import { Button } from '../../react/src/primitives/Button';
import { Icon } from '../../react/src/primitives/Icon';
import { monthChecks, type MonthCloseStage } from '../../react/src/showcases/MonthClose';
// @ts-expect-error -- plain JS story modules, read by the Node gates as well
import { loadGuideline } from './_markdown.js';

const content = await loadGuideline('wizard.md', new URL('../../guidelines/wizard.md', import.meta.url));
const Stage = ({ children }: { children: ReactNode }) => <div className="gl-stage">{children}</div>;
const reason = 'Complete all four checks to close this month.';
const Checks = ({ stage, steps, busy, open, label = 'Month checks' }: { stage?: MonthCloseStage; steps?: WizardStep[]; busy?: boolean; open?: string; label?: string }) => <Stage>
  <Wizard label={label} steps={steps ?? monthChecks(stage ?? 'sources', noop)} open={open}
    final={{ label: 'Finish', action: 'Close month', onAction: noop, reason, busy }} />
</Stage>;

// The Add member row, for the rules that shaped it in #1233.
const member = (sub?: string): WizardStep[] => [
  { id: 'person', label: 'Person', state: 'current', sub, content: <p>Enter a name and an email.</p> },
  { id: 'role', label: 'Role', state: 'todo', sub },
  { id: 'start', label: 'Start', state: 'todo', sub },
];
const memberFinal = (sub?: string) => ({ label: 'Review', action: 'Add member', onAction: noop, reason: 'Complete each step first.', sub });
const ActionsPicture = ({ reversed = false, label = 'Add member steps' }: { reversed?: boolean; label?: string }) => <Stage>
  <div className="ui-card ui-card--raised">
    <Wizard label={label} form="row" showFinalAction={false} open="person"
      steps={member('How the member signs in and appears to the team.')}
      final={memberFinal('Check the details before you add the member.')} />
  </div>
  <WizardActions back={reversed ? <Button variant="primary">Continue</Button> : <Button variant="secondary">Back</Button>}>
    {reversed ? <Button variant="secondary">Back</Button> : <Button variant="primary">Continue</Button>}
  </WizardActions>
</Stage>;

const URL_REASON = 'Enter a product URL to continue.';
const Access = ({ blocked, reasonId }: { blocked?: boolean; reasonId?: string }) => <div style={{ display: 'grid', gap: 'var(--space-5)' }}>
  <SelectField label="Audience" size="lg" defaultValue="Invite only"><option>Invite only</option><option>Everyone</option></SelectField>
  <Field label="Product URL">{control => <input {...control} className={`ui-input ui-input--lg${blocked ? ' is-invalid' : ''}`} readOnly
    aria-invalid={blocked || undefined} aria-describedby={reasonId} value={blocked ? '' : 'https://cedar.example'} />}</Field>
</div>;
const Product = ({ id, label, blocked, description }: { id: string; label: string; blocked?: boolean; description?: string }) => <Stage>
  <StepForm id={id} label={label} step="access" onStepChange={noop} action="Create" onAction={noop} steps={[
    { id: 'details', name: 'Details', content: null },
    { id: 'access', name: 'Access', description, blocked: blocked ? URL_REASON : undefined,
      content: <Access blocked={blocked} reasonId={blocked ? `${id}-reason` : undefined} /> },
    { id: 'review', name: 'Review', content: null },
  ]} />
</Stage>;

/* Why: the step form refuses to draw its don'ts, so its own classes draw them. */
const ProductPicture = ({ position, filled, name, action, off = false, children }: {
  position?: string; filled: number; name: string; action: string; off?: boolean; children: ReactNode;
}) => <Stage><div className="ui-step-form">
  <div className="ui-step-form__progress">
    {position && <div className="ui-step-form__meta"><span>{position}</span></div>}
    <div className="ui-step-form__bar"><div className="ui-step-form__fill" style={{ '--ui-step-form-open': 1 - filled } as CSSProperties} /></div>
  </div>
  <div>
    <Card elevation="raised"><div className="ui-step-form__panel"><h2 className="ui-card__title">{name}</h2>{children}</div></Card>
    <div className="ui-step-form__actions"><Button variant="soft" size="lg">Back</Button><Button variant="primary" size="lg" disabled={off}>{action}</Button></div>
  </div>
</div></Stage>;

/* The don'ts draw what the Wizard refuses to draw: rows with the wizard's own classes. */
const Rows = ({ rows, final = true, check = true }: { rows: { label: string; mark: string; open?: ReactNode }[]; final?: boolean; check?: boolean }) =>
  <Stage><ol className="ui-wizard" aria-label="Month checks">
    {rows.map((row, i) => <li key={row.label}>
      <button type="button" className={`ui-nav__item ui-wizard__step${row.open ? ' is-active' : ''}`}>
        <span aria-hidden="true" className={`ui-wizard__mark ui-wizard__mark--${row.mark}`}>
          {check && row.mark === 'done' && <Icon name="check" />}
        </span>
        <span className="ui-wizard__text"><span>{i + 1}. {row.label}</span></span>
      </button>
      {row.open && <div className="ui-wizard__panel">{row.open}</div>}
    </li>)}
    {final && <li><div className="ui-wizard__final"><p className="ui-wizard__reason">{reason}</p>
      <Button variant="outline" disabled>Close month</Button></div></li>}
  </ol></Stage>;
const LABELS = ['Sources', 'Unclassified rows', 'Files', 'Exchange rates'];

const specimens = [
  { id: 'step-states', do: () => <Product id="gl-blocked" label="Product with a blocked step" blocked />,
    dont: () => <ProductPicture filled={1 / 3} name="Access" action="Continue" off><Access /></ProductPicture> },
  { id: 'row-step-name', do: () => <Product id="gl-name" label="Product with one step name" />,
    dont: () => <ProductPicture position="Step 2 of 3: Access" filled={1 / 3} name="Access" action="Continue"><Access /></ProductPicture> },
  { id: 'step-description', do: () => <Product id="gl-plain" label="Product with no description" />,
    dont: () => <Product id="gl-described" label="Product with a repeated description" description="Enter the access details." /> },
  { id: 'step-line', do: () => <Product id="gl-bar" label="Product with one step complete" />,
    dont: () => <ProductPicture position="Step 3 of 3" filled={1} name="Review" action="Create"><p>Cedar Notes, for invited people.</p></ProductPicture> },
  { id: 'one-open', do: () => <Checks stage="rows" />,
    dont: () => <Rows rows={LABELS.map((label, i) => ({ label, mark: i ? 'todo' : 'current',
      open: <p>{i ? 'Finish the earlier checks first.' : 'Bank and card statements are ready.'}</p> }))} /> },
  { id: 'actions-row', do: () => <ActionsPicture />,
    dont: () => <ActionsPicture reversed label="Add member steps reversed" /> },
  { id: 'final-action', do: () => <Checks stage="rates" open="final" />,
    dont: () => <Rows rows={LABELS.map((label, i) => ({ label, mark: i < 3 ? 'done' : 'current',
      open: i === 0 ? <p>Bank and card statements are ready.</p> : undefined }))} /> },
  { id: 'final-busy', do: () => <Checks stage="ready" busy label="Month checks closing" />,
    dont: () => <Checks stage="ready" label="Month checks with the action idle" /> },
  { id: 'blocked-reason', do: () => <Checks stage="blocked" label="Month checks with a reason" />,
    dont: () => <Checks steps={monthChecks('blocked', noop).map(step => step.state === 'blocked' ? { ...step, content: undefined } : step)} label="Month checks without a reason" /> },
];

const meta: Meta = { title: 'Guidelines/Wizard', parameters: { layout: 'fullscreen' } };
export default meta;

export const WizardPage: StoryObj = {
  name: 'Wizard',
  render: () => <GuidelinePage content={content} specimens={specimens} />,
};
