import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type FormEvent, type MouseEvent, type ReactNode, type RefObject } from 'react';
import { prefersReducedMotion } from '@apliteni/apliteni-ui';
import { Button } from './primitives/Button';
import { Card } from './primitives/Card';
import { Crossfade } from './Crossfade';
import { useKitWords } from './KitWords';
import './StepForm.css';

export type StepFormStep = {
  id: string;
  /** The step's name. It is the heading above the step's fields. */
  name: string;
  /** One sentence under the name, for a step that its name and labels do not explain. */
  description?: string;
  /** The step's fields. Keep their values in your state: a step leaves the page when another one opens. */
  content: ReactNode;
  /** Why the person cannot continue. It turns Continue off and shows under the fields. */
  blocked?: string;
};

/** What stands in the card after the final action succeeds. */
export type StepFormResult = { title: string; content?: ReactNode };

export type StepFormProps = {
  /** The form's name for a screen reader, such as New product. */
  label: string;
  steps: readonly StepFormStep[];
  /** The id of the step on the screen. */
  step: string;
  /** Continue and Back send the id of the step to show. */
  onStepChange: (id: string) => void;
  /** The words of the final action, such as Create. It shows only on the last step. */
  action: string;
  onAction: () => void;
  /** The final action runs: it blocks a second press and turns Back off. */
  busy?: boolean;
  /** The final action succeeded. The bar is full and the result takes the place of the fields. */
  result?: StepFormResult;
  /** The heading level of the step's name. */
  level?: 2 | 3;
  /** The form's id. The reason of a blocked step has this id with `-reason` after it, so a field can name it in `aria-describedby`. */
  id?: string;
  className?: string;
};

type View = { key: string; title: string; description?: string; content?: ReactNode; reason?: string };

const LEAVE_MS = 200;

function usePanels(view: View) {
  const [state, setState] = useState<{ key: string; leaving: View | null; moved: boolean; entering: boolean }>({ key: view.key, leaving: null, moved: false, entering: false });
  const last = useRef(view);
  if (state.key !== view.key) {
    const animate = !prefersReducedMotion();
    setState({ key: view.key, leaving: animate ? last.current : null, moved: true, entering: animate });
  }
  useLayoutEffect(() => { last.current = view; });

  const { leaving, moved, entering } = state;
  useEffect(() => {
    if (!leaving) return undefined;
    const timer = setTimeout(() => setState(now => ({ ...now, leaving: null })), LEAVE_MS);
    return () => clearTimeout(timer);
  }, [leaving]);
  return { leaving, moved, entering };
}

function useStageHeight(stage: RefObject<HTMLDivElement | null>, leaving: View | null) {
  useLayoutEffect(() => {
    const box = stage.current;
    const from = box?.querySelector<HTMLElement>('.ui-step-form__panel--out')?.offsetHeight;
    if (!box?.animate || !from || Math.abs(from - box.offsetHeight) < 2) return undefined;
    const style = getComputedStyle(box);
    const time = style.getPropertyValue('--dur-med').trim();
    const duration = parseFloat(time) * (time.endsWith('ms') ? 1 : 1000);
    if (!duration) return undefined;
    const run = box.animate([{ height: `${from}px` }, { height: `${box.offsetHeight}px` }],
      { duration, easing: style.getPropertyValue('--ease').trim() || 'ease' });
    box.dataset.resizing = '';
    run.onfinish = () => { delete box.dataset.resizing; };
    return undefined;
  }, [stage, leaving]);
}

type PanelProps = {
  view: View; level: 2 | 3; reasonId?: string; heading?: RefObject<HTMLHeadingElement | null>;
  motion?: 'in' | 'out';
};

function Panel({ view, level, reasonId, heading, motion }: PanelProps) {
  const Heading = `h${level}` as 'h2';
  const out = motion === 'out';
  return <div className={`ui-step-form__panel${motion ? ` ui-step-form__panel--${motion}` : ''}`}
    aria-hidden={out || undefined} inert={out || undefined}>
    <Heading ref={heading} tabIndex={-1} className="ui-card__title">{view.title}</Heading>
    {view.description && <div className="ui-card__sub">{view.description}</div>}
    <div>
      {view.content}
      <p id={reasonId} className={`ui-step-form__reason${view.reason ? '' : ' ui-step-form__reason--none'}`}><Crossfade value={view.reason ?? ''} /></p>
    </div>
  </div>;
}

function Progress({ index, count, blocked, done }: { index: number; count: number; blocked: boolean; done: boolean }) {
  const words = useKitWords();
  const finished = done ? count : index;
  // Why: only the number fades, so the words around it are cut at a mark that no language uses.
  const [before, after = ''] = words.stepPosition('\u0001', String(count)).split('\u0001');
  const state = done ? 'done' : blocked ? 'blocked' : null;
  return <div className="ui-step-form__progress">
    <div className="ui-step-form__meta">
      <span>{before}<Crossfade value={String(index + 1)} />{after}</span>
      <Crossfade value={state && <span className={`ui-step-form__state--${state}`}>{done ? words.stepDone : words.stepBlocked}</span>} />
    </div>
    <div className={`ui-step-form__bar${done ? ' ui-step-form__bar--done' : ''}`} role="progressbar" aria-label={words.stepsCompleted}
      aria-valuemin={0} aria-valuemax={count} aria-valuenow={finished} aria-valuetext={words.stepsComplete(String(finished), String(count))}>
      <div className="ui-step-form__fill" style={{ '--ui-step-form-open': 1 - finished / count } as CSSProperties} />
    </div>
  </div>;
}

function useAnnouncement(text: string) {
  const [first] = useState(text);
  const [changed, setChanged] = useState(false);
  if (!changed && text !== first) setChanged(true);
  return changed ? text : '';
}

/** A form that shows one step on each screen, under a bar that fills by finished steps. */
export function StepForm({ label, steps, step, onStepChange, action, onAction, busy = false, result, level = 2, id, className }: StepFormProps) {
  const uid = useId();
  const words = useKitWords();
  const reasonId = `${id ?? uid}-reason`;
  const index = Math.max(0, steps.findIndex(({ id: own }) => own === step));
  const current = steps[index];
  const done = result !== undefined;
  const last = index === steps.length - 1;
  const reason = done ? undefined : current.blocked;
  const view: View = result ? { key: 'result', title: result.title, content: result.content }
    : { key: `step-${current.id}`, title: current.name, description: current.description, content: current.content, reason };
  const { leaving, moved, entering } = usePanels(view);

  const form = useRef<HTMLFormElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const next = useRef<HTMLButtonElement>(null);
  useStageHeight(stage, leaving);
  useLayoutEffect(() => {
    const active = document.activeElement;
    if (moved && (!active || active === document.body || form.current?.contains(active))) heading.current?.focus();
  }, [view.key, moved]);
  // Why: a blocked step turns Continue off, and a control that is off cannot keep the focus.
  useLayoutEffect(() => { if (reason && document.activeElement === next.current) heading.current?.focus(); }, [reason]);

  const spoken = useAnnouncement(done ? view.title
    : reason ? words.stepIsBlocked(current.name, reason)
      : `${words.stepPosition(String(index + 1), String(steps.length))}. ${current.name}.`);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (busy || done || reason) return;
    // Why: the browser would also check the step that fades out, so only the open one is asked.
    const invalid = heading.current?.parentElement?.querySelector<HTMLInputElement>('input:invalid, select:invalid, textarea:invalid');
    if (invalid) invalid.reportValidity();
    else if (last) onAction();
    else onStepChange(steps[index + 1].id);
  };
  // Why: the second click of a double click on Continue lands on the final action.
  const once = (event: MouseEvent) => { if (last && event.detail > 1) event.preventDefault(); };

  return <form ref={form} id={id} noValidate aria-label={label} className={['ui-step-form', className].filter(Boolean).join(' ')} onSubmit={submit}>
    <Progress index={index} count={steps.length} blocked={Boolean(reason)} done={done} />
    <div>
      <Card elevation="raised">
        <div ref={stage} className="ui-step-form__stage">
          {leaving && <Panel key={leaving.key} view={leaving} level={level} motion="out" />}
          <Panel key={view.key} view={view} level={level} heading={heading} reasonId={reasonId} motion={entering ? 'in' : undefined} />
        </div>
      </Card>
      <div className="ui-step-form__actions" hidden={done}>
        <span className="ui-step-form__back" aria-hidden={index === 0 || undefined}>
          <Button variant="soft" size="lg" disabled={busy} onClick={() => { if (index) onStepChange(steps[index - 1].id); }}>{words.back}</Button>
        </span>
        <Button ref={next} type="submit" variant="primary" size="lg" busy={busy && !done} completionMessage="" disabled={Boolean(reason)}
          aria-describedby={reason ? reasonId : undefined} onClick={once}><Crossfade value={last ? action : words.continue} /></Button>
      </div>
    </div>
    <span className="ui-sr" role="status">{spoken}</span>
  </form>;
}
