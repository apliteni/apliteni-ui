// The shape of a rule: AGENTS.md#the-guidelines-collection
import type { Meta, StoryObj } from '@storybook/react';
import type { ReactNode } from 'react';
import { GuidelinePage, noop } from '../_guideline';
import { Wizard, WizardActions, type WizardStep, type WizardStepState } from '../../react/src/Wizard';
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

const ChecksRow = ({ stage, open, sub, label = 'Month checks' }: { stage?: MonthCloseStage; open?: string; sub?: string; label?: string }) => <Stage>
  <Wizard label={label} form="row" steps={monthChecks(stage ?? 'sources', noop).map(step => ({ ...step, sub }))} open={open}
    final={{ label: 'Finish', action: 'Close month', onAction: noop, reason }} />
</Stage>;

// The Add member row, for the rules that shaped it in #1233.
const member = (sub?: string): WizardStep[] => [
  { id: 'person', label: 'Person', state: 'current', sub, content: <p>Enter a name and an email.</p> },
  { id: 'role', label: 'Role', state: 'todo', sub },
  { id: 'start', label: 'Start', state: 'todo', sub },
];
const memberFinal = (sub?: string) => ({ label: 'Review', action: 'Add member', onAction: noop, reason: 'Complete each step first.', sub });
const RowMarks = ({ states, open, label = 'Month checks' }: { states: WizardStepState[]; open: string; label?: string }) => <Stage>
  <Wizard label={label} form="row" open={open}
    steps={['Sources', 'Rows', 'Files'].map((name, i) => ({ id: name.toLowerCase(), label: name, state: states[i] }))}
    final={{ label: 'Finish', action: 'Close month', onAction: noop, reason }} />
</Stage>;
const LineDont = ({ label = 'Month checks' }: { label?: string }) => <Stage>
  <style>{`.gl-line-dont .ui-wizard__row > .ui-wizard__item + .ui-wizard__item::before { background: var(--border-strong); }`}</style>
  <div className="gl-line-dont">
    <Wizard label={label} form="row" open="files"
      steps={[{ id: 'sources', label: 'Sources', state: 'done' }, { id: 'rows', label: 'Rows', state: 'done' }, { id: 'files', label: 'Files', state: 'current' }]}
      final={{ label: 'Finish', action: 'Close month', onAction: noop, reason }} />
  </div>
</Stage>;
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

// The don't draws the name twice: under each mark and again above the open fields.
const RowDont = () => <Stage><div className="ui-wizard ui-wizard--row">
  <ol className="ui-wizard__row" aria-label="Month checks">
    {['Sources', 'Rows', 'Files', 'Finish'].map((label, i) => <li key={label} className="ui-wizard__item">
      <button type="button" className={`ui-nav__item ui-wizard__step${i === 0 ? ' is-active' : ''}`}>
        <span aria-hidden="true" className={`ui-wizard__mark ui-wizard__mark--${i === 0 ? 'current' : 'todo'}`} />
        <span className="ui-wizard__text"><span className="ui-wizard__name">{i + 1}. {label}</span></span>
      </button>
    </li>)}
  </ol>
  <div className="ui-wizard__panel">
    <h2 className="ui-wizard__title">Sources</h2>
    <p>Bank and card statements are ready.</p>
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
  { id: 'step-states', do: () => <Checks stage="blocked" />,
    dont: () => <Rows check={false} rows={LABELS.map((label, i) => ({ label, mark: ['done', 'done', 'current', 'todo'][i] }))} /> },
  { id: 'row-step-name', do: () => <ChecksRow stage="sources" />,
    dont: () => <RowDont /> },
  { id: 'step-description', do: () => <ChecksRow stage="sources" label="Month checks with a description" sub="Bank and card statements feed the rows you classify." />,
    dont: () => <ChecksRow stage="sources" label="Month checks with a repeated name" sub="Sources" /> },
  { id: 'step-line', do: () => <RowMarks states={['done', 'done', 'current']} open="files" />,
    dont: () => <LineDont label="Month checks with grey lines" /> },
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
