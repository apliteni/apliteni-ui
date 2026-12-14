import { useEffect, useId, useRef, type KeyboardEvent, type ReactNode } from 'react';
import { Button } from '../../../react/src/primitives/Button';
import { Icon } from '../../../react/src/primitives/Icon';
import '../../../react/src/Wizard.css';

export type StepState = 'done' | 'current' | 'blocked' | 'waiting' | 'todo';
export type Step = { id: string; label: string; state: StepState; content?: ReactNode };
export type RowLayout = 'a' | 'b' | 'c' | 'side';

export const stateWords: Record<StepState, string> = { done: 'Done', current: 'Current', blocked: 'Blocked', waiting: 'Waiting', todo: 'To do' };

const stepName = (step: Step, index: number, total: number) =>
  `${index + 1}. ${step.label}, ${stateWords[step.state]}, step ${index + 1} of ${total}`;

const position = (steps: readonly Step[]) =>
  steps.find(step => step.state === 'current' || step.state === 'blocked' || step.state === 'waiting')?.id;

export function Mark({ state }: { state: StepState }) {
  return <span aria-hidden="true" className={`ui-wizard__mark ui-wizard__mark--${state}`}>
    {state === 'done' && <Icon name="check" />}
    {state === 'blocked' && <Icon name="circleAlert" />}
    {state === 'waiting' && <Icon name="clock" />}
  </span>;
}

function StepText({ step, index }: { step: Step; index: number }) {
  return <span className="ui-wizard__text">
    <span className="ui-wizard__name">{index + 1}.{'\u00a0'}{step.label}</span>{' '}
    <span className="ui-wizard__state">{stateWords[step.state]}</span>
  </span>;
}

const KEYS: Record<string, -1 | 1 | 'first' | 'last'> = {
  ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1, Home: 'first', End: 'last',
};

function moveFocus(event: KeyboardEvent<HTMLButtonElement>, index: number) {
  const move = KEYS[event.key];
  if (move === undefined) return;
  const buttons = [...event.currentTarget.closest('ol')!.querySelectorAll<HTMLButtonElement>('button[data-step]')];
  const next = move === 'first' ? 0 : move === 'last' ? buttons.length - 1 : (index + move + buttons.length) % buttons.length;
  event.preventDefault();
  buttons[next].focus();
}

export type Foot = {
  onBack?: () => void;
  next?: { label: string; onClick: () => void; off?: boolean; busy?: boolean; arrow?: boolean; describedBy?: string };
  reason?: string;
};

export function RowWizard({ label, layout, steps, open, onOpen, foot, loose }: {
  label: string; layout: RowLayout; steps: readonly Step[]; open: string; onOpen: (id: string) => void; foot?: Foot; loose?: boolean }) {
  const uid = useId();
  const root = useRef<HTMLDivElement>(null);
  const last = useRef(open);
  useEffect(() => {
    if (last.current === open) return;
    last.current = open;
    const active = document.activeElement;
    const inList = active instanceof HTMLElement && active.dataset.step !== undefined;
    if (!inList && (active === document.body || root.current?.contains(active)))
      root.current?.querySelector<HTMLElement>('.proto-panel--open')?.focus();
  }, [open]);
  const at = position(steps);
  const reasonId = `${uid}-reason`;
  return <div ref={root} className={`proto-wiz proto-wiz--${layout}${loose ? ' proto-wiz--loose' : ''}`}>
    <ol role="list" aria-label={label} className={`proto-row proto-row--${layout}`}>
      {steps.map((step, index) => <li key={step.id} className={`proto-row__item proto-row__item--${layout}${open === step.id ? ' is-open' : ''}${step.state === 'done' ? ' proto-row__item--done' : ''}${steps[index - 1]?.state === 'done' ? ' proto-row__item--passed' : ''}`}>
        <button type="button" id={`${uid}-step-${index}`} data-step={step.id}
          className={`ui-nav__item proto-row__step proto-row__step--${layout}${open === step.id ? ' is-active' : ''}`}
          aria-label={stepName(step, index, steps.length)} aria-expanded={open === step.id} aria-controls={`${uid}-panel-${index}`}
          aria-current={at === step.id ? 'step' : undefined}
          onClick={() => onOpen(step.id)} onKeyDown={event => moveFocus(event, index)}>
          <Mark state={step.state} />
          <StepText step={step} index={index} />
        </button>
      </li>)}
    </ol>
    <div className="proto-wiz__work">
      <div className="proto-panels">
        {steps.map((step, index) => <div key={step.id} id={`${uid}-panel-${index}`} role="region" aria-labelledby={`${uid}-step-${index}`}
          tabIndex={-1} inert={open !== step.id} className={`proto-panel ${open === step.id ? 'proto-panel--open' : loose ? 'proto-panel--gone' : 'proto-panel--closed'}`}>
          {step.content}
        </div>)}
      </div>
      {foot && (foot.onBack || foot.next || foot.reason) && <div className="proto-foot">
        {foot.onBack && <Button variant="ghost" icon="chevronLeft" className="proto-foot__back" onClick={foot.onBack}>Back</Button>}
        {foot.reason && <p id={reasonId} className="proto-foot__reason">{foot.reason}</p>}
        {foot.next && <Button variant={foot.next.off ? 'outline' : 'primary'} disabled={foot.next.off} busy={foot.next.busy}
          iconRight={foot.next.arrow ? 'chevronRight' : undefined} className="proto-foot__next"
          aria-describedby={foot.next.off ? (foot.reason ? reasonId : foot.next.describedBy) : undefined}
          onClick={foot.next.onClick}>{foot.next.label}</Button>}
      </div>}
    </div>
  </div>;
}

export type Final = { label: string; action: string; onAction: () => void; reason: string; content?: ReactNode; done?: boolean; busy?: boolean };

export function ColumnWizard({ label, steps, final, open, onOpen }: {
  label: string; steps: readonly Step[]; final: Final; open: string; onOpen: (id: string) => void }) {
  const uid = useId();
  const ready = steps.every(step => step.state === 'done');
  const all: Step[] = [...steps, { id: 'final', label: final.label, state: final.done ? 'done' : ready ? 'current' : 'todo', content: final.content }];
  const at = position(all);
  return <ol role="list" aria-label={label} className="ui-wizard">
    {all.map((step, index) => {
      const isFinal = index === all.length - 1;
      return <li key={step.id} className={`ui-wizard__item ui-wizard__item--${step.state}`}>
        <button type="button" id={`${uid}-step-${index}`} data-step={step.id}
          className={`ui-nav__item ui-wizard__step${open === step.id ? ' is-active' : ''}`}
          aria-label={stepName(step, index, all.length)} aria-expanded={open === step.id} aria-controls={`${uid}-panel-${index}`}
          aria-current={at === step.id ? 'step' : undefined}
          onClick={() => onOpen(step.id)} onKeyDown={event => moveFocus(event, index)}>
          <Mark state={step.state} />
          <StepText step={step} index={index} />
        </button>
        <div id={`${uid}-panel-${index}`} role="region" aria-labelledby={`${uid}-step-${index}`} className="ui-wizard__panel" hidden={open !== step.id}>
          {step.content}
        </div>
        {isFinal && !final.done && <div className="ui-wizard__final">
          {!ready && <p id={`${uid}-reason`} className="ui-wizard__reason">{final.reason}</p>}
          <Button variant={ready ? 'primary' : 'outline'} disabled={!ready} busy={final.busy}
            aria-describedby={ready ? undefined : `${uid}-reason`} onClick={final.onAction}>{final.action}</Button>
        </div>}
      </li>;
    })}
  </ol>;
}
