import { useId, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { icon } from '@apliteni/apliteni-ui';
import { CheckList, Checkbox } from '../Checkbox';
import { Dropdown } from '../Dropdown';
import { TextField } from '../Field';
import { Modal } from '../Modal';
import { Badge } from '../primitives/Badge';
import { Button } from '../primitives/Button';
import { Card } from '../primitives/Card';
import { Switch } from '../Switch';
import { ThemeChoice } from '../ThemeChoice';

export type Notifications = { comments: boolean; security: boolean; summary: 'day' | 'week' | 'never'; desktop: boolean };
export type DataUse = { analytics: boolean; ads: boolean };
export type Editor = 'emails' | 'password' | 'theme' | 'notifications' | 'privacy';

type Problems<T> = Partial<Record<keyof T, string>>;
type FormModalProps<T> = { title: string; open: boolean; start: T; onClose: () => void; onUpdate: (value: T) => Problems<T> | void;
  children: (value: T, set: (next: Partial<T>) => void, problems: Problems<T>) => ReactNode };

function FormModal<T>({ title, open, start, onClose, onUpdate, children }: FormModalProps<T>) {
  const [value, setValue] = useState(start);
  const [problems, setProblems] = useState<Problems<T>>({});
  const [shown, setShown] = useState(open);
  const form = useId();
  const fields = useRef<HTMLFormElement>(null);
  if (open !== shown) {
    setShown(open);
    setValue(start);
    setProblems({});
  }
  const submit = (event: FormEvent) => {
    event.preventDefault();
    flushSync(() => setProblems(onUpdate(value) ?? {}));
    fields.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  };
  return <Modal open={open} title={title} onClose={onClose}
    footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button>
      <Button variant="primary" type="submit" form={form}>Update</Button></>}>
    <form ref={fields} id={form} className="ui-stack" onSubmit={submit}>
      {children(value, next => setValue(now => ({ ...now, ...next })), problems)}
    </form>
  </Modal>;
}

const SwitchRow = ({ label, hint, checked, onChange }: { label: string; hint: string; checked: boolean; onChange: (on: boolean) => void }) =>
  <div className="ui-card__row">
    <div><div className="ui-field__label">{label}</div><div className="hint">{hint}</div></div>
    <Switch label={label} checked={checked} onChange={event => onChange(event.target.checked)} />
  </div>;

export function NotificationsModal({ open, start, onClose, onUpdate }: { open: boolean; start: Notifications; onClose: () => void; onUpdate: (value: Notifications) => void }) {
  return <FormModal title="Edit notifications" open={open} start={start} onClose={onClose} onUpdate={onUpdate}>
    {(value, set) => <Card elevation="flat" rows="lines">
      <div className="ui-card__row"><CheckList legend="Email notifications">
        <Checkbox label="Comments on my work" checked={value.comments} onChange={event => set({ comments: event.target.checked })} />
        <Checkbox label="Security alerts" checked={value.security} onChange={event => set({ security: event.target.checked })} />
      </CheckList></div>
      <div className="ui-card__row"><CheckList legend="Summary email">
        {([['day', 'Every day'], ['week', 'Every week'], ['never', 'Never']] as const).map(([key, label]) =>
          <Checkbox key={key} type="radio" name="summary" label={label} checked={value.summary === key} onChange={() => set({ summary: key })} />)}
      </CheckList></div>
      <SwitchRow label="Desktop alerts" hint="An alert on your screen when something happens." checked={value.desktop} onChange={desktop => set({ desktop })} />
    </Card>}
  </FormModal>;
}

export function PrivacyModal({ open, start, onClose, onUpdate }: { open: boolean; start: DataUse; onClose: () => void; onUpdate: (value: DataUse) => void }) {
  return <FormModal title="Edit privacy" open={open} start={start} onClose={onClose} onUpdate={onUpdate}>
    {(value, set) => <Card elevation="flat" rows="lines">
      <SwitchRow label="Analytics" hint="Helps us see how people use the product." checked={value.analytics} onChange={analytics => set({ analytics })} />
      <SwitchRow label="Advertising" hint="Shows you more relevant offers." checked={value.ads} onChange={ads => set({ ads })} />
    </Card>}
  </FormModal>;
}

export function PasswordModal({ open, onClose, onUpdate }: { open: boolean; onClose: () => void; onUpdate: () => void }) {
  const check = ({ now, next }: { now: string; next: string }) => {
    const problems = {
      now: now ? undefined : 'Enter your current password.',
      next: next.length < 12 ? 'Enter a new password of 12 or more characters.' : undefined,
    };
    if (problems.now || problems.next) return problems;
    onUpdate();
  };
  return <FormModal title="Change password" open={open} start={{ now: '', next: '' }} onClose={onClose} onUpdate={check}>
    {(value, set, problems) => <>
      <TextField label="Current password" type="password" autoComplete="current-password" value={value.now} error={problems.now} onChange={event => set({ now: event.target.value })} />
      <TextField label="New password" type="password" autoComplete="new-password" value={value.next} error={problems.next} onChange={event => set({ next: event.target.value })} />
    </>}
  </FormModal>;
}

export function ThemeModal({ open, onClose, onPick }: { open: boolean; onClose: () => void; onPick: () => void }) {
  return <Modal open={open} title="Theme" onClose={onClose} footer={<Button variant="primary" onClick={onClose}>Done</Button>}>
    <p>Your pick applies and saves at once.</p>
    <div onChange={onPick}><ThemeChoice /></div>
  </Modal>;
}

type EmailsProps = { open: boolean; emails: readonly string[]; onClose: () => void; onChange: (emails: string[]) => void };

export function EmailsModal({ open, emails, onClose, onChange }: EmailsProps) {
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState('');
  const [problem, setProblem] = useState<string>();
  const [said, setSaid] = useState('');
  const start = useRef<HTMLButtonElement>(null);
  const form = useId();
  const change = (next: string[], word: string) => {
    onChange(next);
    setSaid(word);
  };
  const stop = () => {
    flushSync(() => {
      setAdding(false);
      setDraft('');
      setProblem(undefined);
    });
    start.current?.focus();
  };
  const add = (event: FormEvent) => {
    event.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(draft)) return setProblem('Enter an email address, such as name@example.com.');
    change([...emails, draft], 'Email added');
    stop();
  };
  const pick = (email: string, action: string | number | undefined) => action === 'primary'
    ? change([email, ...emails.filter(other => other !== email)], 'Primary email changed')
    : change(emails.filter(other => other !== email), 'Email removed');
  const close = () => {
    setSaid('');
    onClose();
  };
  return <Modal open={open} title="Emails" onClose={close} footer={<>
    <span role="status">{said}</span>
    {adding
      ? <><Button variant="ghost" onClick={stop}>Cancel</Button><Button variant="primary" type="submit" form={form}>Add</Button></>
      : <Button variant="primary" onClick={close}>Done</Button>}
  </>}>
    <p>You can log in with your verified addresses. Each change saves at once.</p>
    <Card elevation="flat" rows="lines">
      {emails.map((email, at) => <div key={email} className="ui-card__row">
        <span>{email}{at === 0 && <> <Badge>Primary</Badge></>}</span>
        <Dropdown variant="menu" ariaLabel={`Options for ${email}`} title="Options"
          triggerClass="ui-btn ui-btn--sm ui-btn--icon ui-btn--ghost" triggerContent={<span aria-hidden="true" dangerouslySetInnerHTML={{ __html: icon('moreHorizontal') }} />}
          chevron={false} align="end" onSelect={action => pick(email, action)}
          items={at === 0 ? [{ label: 'Remove (the primary address stays)', value: 'remove', disabled: true }]
            : [{ label: 'Make primary', value: 'primary' }, { label: 'Remove', value: 'remove', danger: true }]} />
      </div>)}
    </Card>
    {adding
      ? <form id={form} onSubmit={add}>
        <TextField label="New email address" type="email" autoComplete="email" value={draft} error={problem} autoFocus onChange={event => setDraft(event.target.value)} />
      </form>
      : <div><Button ref={start} icon="plus" onClick={() => setAdding(true)}>Add</Button></div>}
  </Modal>;
}
