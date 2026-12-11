import { useId, useState, type FormEvent, type ReactNode } from 'react';
import { icon } from '@apliteni/apliteni-ui';
import { CheckList, Checkbox } from '../Checkbox';
import { Dropdown } from '../Dropdown';
import { TextField } from '../Field';
import { Modal } from '../Modal';
import { Badge } from '../primitives/Badge';
import { Button } from '../primitives/Button';
import { Switch } from '../Switch';
import { ThemeChoice } from '../ThemeChoice';

export type Notifications = { comments: boolean; security: boolean; summary: 'day' | 'week' | 'never'; desktop: boolean };
export type DataUse = { analytics: boolean; ads: boolean };
export type Editor = 'emails' | 'password' | 'theme' | 'notifications' | 'privacy';

type FormModalProps<T> = { title: string; open: boolean; start: T; onClose: () => void; onUpdate: (value: T) => string | void;
  children: (value: T, set: (next: Partial<T>) => void, problem?: string) => ReactNode };

function FormModal<T>({ title, open, start, onClose, onUpdate, children }: FormModalProps<T>) {
  const [value, setValue] = useState(start);
  const [problem, setProblem] = useState<string>();
  const [shown, setShown] = useState(open);
  const form = useId();
  if (open !== shown) {
    setShown(open);
    setValue(start);
    setProblem(undefined);
  }
  const submit = (event: FormEvent) => {
    event.preventDefault();
    setProblem(onUpdate(value) ?? undefined);
  };
  return <Modal open={open} title={title} onClose={onClose}
    footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button>
      <Button variant="primary" type="submit" form={form}>Update</Button></>}>
    <form id={form} className="ui-stack" onSubmit={submit}>
      {children(value, next => setValue(now => ({ ...now, ...next })), problem)}
    </form>
  </Modal>;
}

const SwitchRow = ({ label, hint, checked, onChange }: { label: string; hint: string; checked: boolean; onChange: (on: boolean) => void }) =>
  <div className="ui-card__row">
    <div><div className="lab">{label}</div><div className="hint">{hint}</div></div>
    <Switch label={label} checked={checked} onChange={event => onChange(event.target.checked)} />
  </div>;

export function NotificationsModal({ open, start, onClose, onUpdate }: { open: boolean; start: Notifications; onClose: () => void; onUpdate: (value: Notifications) => void }) {
  return <FormModal title="Edit notifications" open={open} start={start} onClose={onClose} onUpdate={onUpdate}>
    {(value, set) => <>
      <div><CheckList legend="Email notifications">
        <Checkbox label="Comments on my work" checked={value.comments} onChange={event => set({ comments: event.target.checked })} />
        <Checkbox label="Security alerts" checked={value.security} onChange={event => set({ security: event.target.checked })} />
      </CheckList></div>
      <div><CheckList legend="Summary email">
        {([['day', 'Every day'], ['week', 'Every week'], ['never', 'Never']] as const).map(([key, label]) =>
          <Checkbox key={key} type="radio" name="summary" label={label} checked={value.summary === key} onChange={() => set({ summary: key })} />)}
      </CheckList></div>
      <SwitchRow label="Desktop alerts" hint="An alert on your screen when something happens." checked={value.desktop} onChange={desktop => set({ desktop })} />
    </>}
  </FormModal>;
}

export function PrivacyModal({ open, start, onClose, onUpdate }: { open: boolean; start: DataUse; onClose: () => void; onUpdate: (value: DataUse) => void }) {
  return <FormModal title="Edit privacy" open={open} start={start} onClose={onClose} onUpdate={onUpdate}>
    {(value, set) => <>
      <SwitchRow label="Analytics" hint="Helps us see how people use the product." checked={value.analytics} onChange={analytics => set({ analytics })} />
      <SwitchRow label="Advertising" hint="Shows you more relevant offers." checked={value.ads} onChange={ads => set({ ads })} />
    </>}
  </FormModal>;
}

export function PasswordModal({ open, onClose, onUpdate }: { open: boolean; onClose: () => void; onUpdate: () => void }) {
  const check = ({ now, next }: { now: string; next: string }) => {
    if (!now || next.length < 12) return 'Enter your password, and a new password of 12 or more characters.';
    onUpdate();
  };
  return <FormModal title="Change password" open={open} start={{ now: '', next: '' }} onClose={onClose} onUpdate={check}>
    {(value, set, problem) => <>
      <TextField label="Current password" type="password" autoComplete="current-password" value={value.now} onChange={event => set({ now: event.target.value })} />
      <TextField label="New password" type="password" autoComplete="new-password" value={value.next} error={problem} onChange={event => set({ next: event.target.value })} />
    </>}
  </FormModal>;
}

export function ThemeModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  return <Modal open={open} title="Theme" onClose={onClose} footer={<Button variant="primary" onClick={onClose}>Done</Button>}>
    <p>Your pick applies and saves at once.</p>
    <ThemeChoice />
  </Modal>;
}

type EmailsProps = { open: boolean; emails: readonly string[]; onClose: () => void; onChange: (emails: string[], done: string) => void };

export function EmailsModal({ open, emails, onClose, onChange }: EmailsProps) {
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState('');
  const [problem, setProblem] = useState<string>();
  const add = (event: FormEvent) => {
    event.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(draft)) return setProblem('Enter an email address, such as name@example.com.');
    onChange([...emails, draft], 'Email added');
    setAdding(false);
    setDraft('');
    setProblem(undefined);
  };
  const pick = (email: string, action: string | number | undefined) => action === 'primary'
    ? onChange([email, ...emails.filter(other => other !== email)], 'Primary email changed')
    : onChange(emails.filter(other => other !== email), 'Email removed');
  return <Modal open={open} title="Emails" onClose={onClose} footer={!adding && <Button variant="primary" onClick={onClose}>Done</Button>}>
    <p>You can log in with your verified addresses. Each change saves at once.</p>
    <div>
      {emails.map((email, at) => <div key={email} className="ui-card__row"><div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--space-3)', width: '100%' }}>
        <span>{email}{at === 0 && <> <Badge>Primary</Badge></>}</span>
        <Dropdown variant="menu" ariaLabel={`Options for ${email}`} title="Options"
          triggerClass="ui-btn ui-btn--sm ui-btn--icon ui-btn--ghost" triggerContent={<span aria-hidden="true" dangerouslySetInnerHTML={{ __html: icon('moreHorizontal') }} />}
          chevron={false} align="end" onSelect={action => pick(email, action)}
          items={at === 0 ? [{ label: 'Remove (the primary address stays)', value: 'remove', disabled: true }]
            : [{ label: 'Make primary', value: 'primary' }, { label: 'Remove', value: 'remove', danger: true }]} />
      </div></div>)}
    </div>
    {adding
      ? <form className="ui-stack" onSubmit={add}>
        <TextField label="New email address" type="email" autoComplete="email" value={draft} error={problem} autoFocus onChange={event => setDraft(event.target.value)} />
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-3)' }}><Button variant="ghost" onClick={() => setAdding(false)}>Cancel</Button><Button variant="primary" type="submit">Add</Button></div>
      </form>
      : <div><Button icon="plus" onClick={() => setAdding(true)}>Add</Button></div>}
  </Modal>;
}
