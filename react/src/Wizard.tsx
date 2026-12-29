import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode, type RefObject } from 'react';
import { Button } from './primitives/Button';
import { Icon } from './primitives/Icon';
import { KeyValueList, type KeyValueRow } from './KeyValueList';
import { Tooltip } from './Tooltip';
import { useKitWords } from './KitWords';
import './Wizard.css';

export type WizardStepState = 'done' | 'current' | 'waiting' | 'blocked' | 'todo';

export type WizardStep = {
  id: string;
  label: string;
  state: WizardStepState;
  /** What the open step shows under its row: a sentence and the step's own action. */
  content?: ReactNode;
  /** A muted sentence under the open step's name, in the row form. */
  sub?: string;
};

/** The last step. Its state comes from the steps before it, so a caller cannot set it. */
export type WizardFinal = {
  id?: string;
  label: string;
  /** The words of the final action, such as Close month. */
  action: string;
  onAction: () => void;
  /** Why the action is off. It shows while an earlier step is not done. */
  reason: string;
  content?: ReactNode;
  /** A muted sentence under the open step's name, in the row form. */
  sub?: string;
  /** The action has run. The final step is done and its action goes away. */
  done?: boolean;
  busy?: boolean;
};

/** @deprecated Use `StepForm` for ordered steps on separate screens. */
export type WizardProps = {
  /** The list's name for a screen reader, such as Month checks. */
  label: string;
  steps: readonly WizardStep[];
  final: WizardFinal;
  /** The open step. Without it, the wizard keeps its own and opens the step to work on. */
  open?: string;
  onOpenChange?: (id: string) => void;
  focusAfterAction?: boolean;
  form?: 'list' | 'row';
  /** Render the final action. Turn it off to render it elsewhere, such as under the card. */
  showFinalAction?: boolean;
  className?: string;
};

const words: Record<WizardStepState, string> = { done: 'Done', current: 'Current', waiting: 'Waiting for provider', blocked: 'Blocked', todo: 'To do' };
const actionable = (state: WizardStepState) => state === 'current' || state === 'blocked';
const inProgress = (steps: readonly { id: string; state: WizardStepState }[]) =>
  steps.find(step => actionable(step.state)) ?? steps.find(step => step.state === 'waiting');

const working = (steps: readonly { id: string; state: WizardStepState }[]) =>
  (inProgress(steps) ?? steps[steps.length - 1]).id;

const seen = (step: { id: string; state: WizardStepState }, shown: string, finished = false): WizardStepState => {
  if (step.id !== shown || finished) return step.state === 'current' ? 'todo' : step.state;
  return step.state === 'blocked' || step.state === 'waiting' ? step.state : 'current';
};

function Mark({ state, number }: { state: WizardStepState; number?: number }) {
  return <span aria-hidden="true" className={`ui-wizard__mark ui-wizard__mark--${state}`}>
    {state === 'done' && <Icon name="check" />}
    {state === 'waiting' && <Icon name="clock" />}
    {state === 'blocked' && <Icon name="circleAlert" />}
    {number !== undefined && (state === 'current' || state === 'todo') && <span className="ui-wizard__mark-num">{number}</span>}
  </span>;
}

type StepHeadProps = {
  step: { id: string; label: string }; state: WizardStepState; index: number; count: number; row: boolean;
  ids: { panel: string; head: string }; open: boolean; current: boolean; onOpen: () => void; onMove: (event: KeyboardEvent<HTMLButtonElement>) => void;
};

function StepHead({ step, state, index, count, row, ids, open, current, onOpen, onMove }: StepHeadProps) {
  const head = <button type="button" id={ids.head} data-step={step.id}
    className={`ui-nav__item ui-wizard__step${open ? ' is-active' : ''}`}
    aria-label={`${index + 1}. ${step.label}, ${words[state]}, step ${index + 1} of ${count}`}
    aria-expanded={open} aria-controls={ids.panel} aria-current={current ? 'step' : undefined}
    onClick={onOpen} onKeyDown={onMove}>
    {row
      ? <span className="ui-wizard__markplate">
          <Mark state={state} number={index + 1} />
          <span className="ui-sr">{words[state]}</span>
        </span>
      : <>
          <Mark state={state} />
          <span className="ui-wizard__text">
            <span className="ui-wizard__name">{`${index + 1}. ${step.label}`}</span>{' '}
            <span className="ui-sr">{words[state]}</span>
          </span>
        </>}
  </button>;
  return row ? <Tooltip text={step.label} control block>{head}</Tooltip> : head;
}

/** Ordered steps with one open step and a final action that waits for the steps before it.
 *  @deprecated Use `StepForm` for ordered steps on separate screens. */
export function Wizard({ label, steps, final, open, onOpenChange, focusAfterAction = false, form = 'list', className, showFinalAction = true }: WizardProps) {
  const uid = useId();
  const row = form === 'row';
  const ready = steps.every(step => step.state === 'done');
  const finalId = final.id ?? 'final';
  const all = [...steps, { id: finalId, label: final.label, state: (final.done ? 'done' : ready ? 'current' : 'todo') as WizardStepState, content: final.content, sub: final.sub }];
  const target = working(all);
  const [own, setOwn] = useState(target);
  const shown = open ?? own;
  const list = useRef<HTMLElement>(null);
  const button = (id: string) => list.current?.querySelector<HTMLButtonElement>(`[data-step="${CSS.escape(id)}"]`) ?? null;

  // Read while rendering, before the commit can take the focused control away.
  const held = typeof document !== 'undefined' && Boolean(list.current?.contains(document.activeElement));

  // When the step to work on moves, the open step follows it. Focus goes with it when the
  // reader was working in the wizard or on the page body. When an action takes away the
  // control that had the focus and the step stays, the focus goes to the open step.
  const last = useRef(target);
  useEffect(() => {
    const active = document.activeElement;
    const lost = active === document.body || active === null || Boolean(active.closest('[hidden]'));
    if (last.current !== target) {
      last.current = target;
      if (open === undefined) setOwn(target);
      onOpenChange?.(target);
      if (focusAfterAction ? (lost || list.current?.contains(active)) : (held && lost)) button(target)?.focus();
    } else if (held && lost) button(shown)?.focus();
  });

  const choose = (id: string) => {
    if (open === undefined) setOwn(id);
    onOpenChange?.(id);
  };
  const keys = row ? { next: 'ArrowRight', back: 'ArrowLeft' } : { next: 'ArrowDown', back: 'ArrowUp' };
  const move = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const next = { [keys.next]: (index + 1) % all.length, [keys.back]: (index + all.length - 1) % all.length, Home: 0, End: all.length - 1 }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    button(all[next].id)?.focus();
  };
  // One step is the position a screen reader announces: the step to work on.
  const position = row ? (final.done ? undefined : shown) : inProgress(all)?.id;
  const stateOf = (step: { id: string; state: WizardStepState }) => row ? seen(step, shown, final.done) : step.state;
  const ids = (index: number) => ({ panel: `${uid}-panel-${index}`, head: `${uid}-step-${index}` });

  const heads = all.map((step, index) => <StepHead key={step.id} step={step} state={stateOf(step)} index={index} count={all.length} row={row}
    ids={ids(index)} open={shown === step.id} current={position === step.id} onOpen={() => choose(step.id)} onMove={event => move(event, index)} />);
  const panels = all.map((step, index) => <div key={step.id} id={ids(index).panel} role="region" aria-label={`${label}: ${step.label}`}
    className="ui-wizard__panel" hidden={shown !== step.id}>
    {row && <h2 className="ui-wizard__title">{step.label}</h2>}
    {row && step.sub && <p className="ui-wizard__sub">{step.sub}</p>}
    {step.content}
  </div>);
  const finish = !final.done && showFinalAction && <div className="ui-wizard__final">
    <WizardFinalAction ready={ready} final={final} />
  </div>;
  const classes = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(' ');

  if (row) {
    return <div ref={list as RefObject<HTMLDivElement>} className={classes('ui-wizard ui-wizard--row', className)}>
      <ol role="list" aria-label={label} className="ui-wizard__row">
        {all.map((step, index) => <li key={step.id} className={`ui-wizard__item ui-wizard__item--${stateOf(step)}${shown === step.id && !final.done ? ' ui-wizard__item--open' : ''}`}>{heads[index]}</li>)}
      </ol>
      {panels}
      {shown === finalId && finish}
    </div>;
  }
  return <ol ref={list as RefObject<HTMLOListElement>} role="list" aria-label={label} className={classes('ui-wizard', className)}>
    {all.map((step, index) => <li key={step.id} className={`ui-wizard__item ui-wizard__item--${step.state}`}>
      {heads[index]}
      {panels[index]}
      {index === all.length - 1 && shown === finalId && finish}
    </li>)}
  </ol>;
}

/** The final action and its reason, wherever the caller places them.
 *  @deprecated Use `StepForm` for ordered steps on separate screens. */
export function WizardFinalAction({ ready, final }: { ready: boolean; final: WizardFinal }) {
  const uid = useId();
  if (final.done) return null;
  return <div className="ui-wizard__final-action">
    {!ready && <p id={`${uid}-reason`} className="ui-wizard__reason">{final.reason}</p>}
    <Button variant={ready ? 'primary' : 'outline'} disabled={!ready} busy={final.busy}
      aria-describedby={ready ? undefined : `${uid}-reason`} onClick={final.onAction}>{final.action}</Button>
  </div>;
}

/** The row form's step actions under the card: Back on the left, the main action on the right.
 *  @deprecated Use `StepForm` for ordered steps on separate screens. */
export function WizardActions({ back, children }: { back?: ReactNode; children?: ReactNode }) {
  return <div className="ui-wizard__actions">
    {back}
    {children}
  </div>;
}

export type WizardCheckGroup = {
  name: string;
  facts: readonly KeyValueRow[];
  onEdit: () => void;
};

/** @deprecated Show the facts in the last step of a `StepForm`. */
export function WizardCheck({ groups, level = 3 }: { groups: readonly WizardCheckGroup[]; level?: 2 | 3 }) {
  const uid = useId();
  const kit = useKitWords();
  const Heading = `h${level}` as 'h2';
  return <div className="ui-wizard-check">
    {groups.map((group, index) => <section key={group.name} className="ui-wizard-check__group" aria-labelledby={`${uid}-${index}`}>
      <div className="ui-wizard-check__lead">
        <Heading id={`${uid}-${index}`} className="ui-wizard-check__name">{group.name}</Heading>
        <Button variant="link" size="sm" id={`${uid}-${index}-edit`} aria-labelledby={`${uid}-${index}-edit ${uid}-${index}`}
          onClick={group.onEdit}>{kit.edit}</Button>
      </div>
      <KeyValueList form="strong" className="ui-wizard-check__facts" rows={group.facts} />
    </section>)}
  </div>;
}
