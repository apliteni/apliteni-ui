import { useRef, useState } from 'react';
import { Confirm } from '../Confirm';
import { KeyValueList, type SaveStatus } from '../KeyValueList';
import { Button } from '../primitives/Button';
import { Card } from '../primitives/Card';
import { useThemeChoice } from '../ThemeToggle';
import { Toast, useToast, type ToastNotice } from '../Toast';
import { EmailsModal, NotificationsModal, PasswordModal, PrivacyModal, ThemeModal, type DataUse, type Editor, type Notifications } from './SettingsEditors';

export type SettingsServer = 'sample' | 'hold' | 'now' | 'refuse';

const COUNTRIES = ['United Kingdom', 'Spain', 'Germany'];
const ADDRESS_PARTS = [
  { label: 'Country', autoComplete: 'country-name', options: COUNTRIES },
  { label: 'Address line 1', autoComplete: 'address-line1' },
  { label: 'Address line 2', autoComplete: 'address-line2' },
  { label: 'City', autoComplete: 'address-level2' },
  { label: 'Region', autoComplete: 'address-level1', width: 'half' },
  { label: 'Postal code', autoComplete: 'postal-code', width: 'third' },
] as const;
const SUMMARY = { day: 'A summary email every day', week: 'A summary email every week', never: 'No summary email' };

function send(server: SettingsServer): Promise<string | void> {
  if (server === 'hold') return new Promise(() => {});
  if (server === 'refuse') return Promise.resolve('The server is busy.');
  if (server === 'now') return Promise.resolve();
  return new Promise(done => setTimeout(done, 700));
}

function notificationLines(value: Notifications) {
  const emails = [value.comments && 'comments', value.security && 'security alerts'].filter(Boolean);
  return [
    emails.length ? `Email for ${emails.join(' and ')}` : 'No email notifications',
    SUMMARY[value.summary],
    `Desktop alerts ${value.desktop ? 'on' : 'off'}`,
  ];
}

const dataUseLine = ({ analytics, ads }: DataUse) => (analytics === ads
  ? `Analytics and advertising are ${analytics ? 'on' : 'off'}`
  : `Analytics is ${analytics ? 'on' : 'off'}, advertising is ${ads ? 'on' : 'off'}`);

const GROUP_LABELS: Record<Editor, string> = {
  emails: 'Email', password: 'Password', theme: 'Theme', notifications: 'Notifications', privacy: 'Data use',
};

function useGroupSave(server: SettingsServer, toast: (notice: ToastNotice) => void) {
  const [status, setStatus] = useState<Partial<Record<Editor, SaveStatus>>>({});
  const turns = useRef<Partial<Record<Editor, number>>>({});
  const save = (key: Editor) => {
    const turn = (turns.current[key] ?? 0) + 1;
    turns.current[key] = turn;
    setStatus(now => ({ ...now, [key]: 'saving' }));
    void send(server).then(problem => {
      if (turns.current[key] !== turn) return;
      setStatus(now => ({ ...now, [key]: problem ? 'failed' : 'saved' }));
      toast({ tone: problem ? 'danger' : 'success', title: `${GROUP_LABELS[key]} ${problem ? 'not saved' : 'saved'}`, key });
    });
  };
  return { status, save };
}

function useSettings(server: SettingsServer) {
  const toast = useToast();
  const groups = useGroupSave(server, toast);
  const [editor, setEditor] = useState<Editor | 'delete' | null>(null);
  const [name, setName] = useState('Sam R.');
  const [workspace, setWorkspace] = useState('harbor-team');
  const [address, setAddress] = useState<readonly string[]>(['United Kingdom', '12 Quay Road', '', 'Northport', 'Kent', 'NP4 2AB']);
  const [emails, setEmails] = useState<readonly string[]>(['sam@example.com', 'sam.work@example.com']);
  const [notifications, setNotifications] = useState<Notifications>({ comments: true, security: true, summary: 'week', desktop: true });
  const [dataUse, setDataUse] = useState<DataUse>({ analytics: false, ads: false });
  const close = () => setEditor(null);
  const saved = <T,>(label: string, set: (value: T) => void) => (value: T) => {
    set(value);
    return send(server).then(problem => {
      toast({ tone: problem ? 'danger' : 'success', title: `${label} ${problem ? 'not saved' : 'saved'}`, key: label });
      return problem;
    });
  };
  const update = <T,>(key: Editor, set: (value: T) => void) => (value: T) => {
    set(value);
    close();
    groups.save(key);
  };
  return {
    toast, groups, editor, setEditor, close, name, workspace, address, emails, notifications, dataUse, setEmails,
    saveName: saved('Display name', setName), saveWorkspace: saved('Workspace URL', setWorkspace), saveAddress: saved('Address', setAddress),
    updateNotifications: update('notifications', setNotifications), updatePrivacy: update('privacy', setDataUse),
  };
}

type Page = ReturnType<typeof useSettings>;

function AccountCard({ page }: { page: Page }) {
  const [country, line1, line2, city, , postal] = page.address;
  const request = () => { page.toast({ tone: 'success', title: 'Request sent' }); };
  return <Card elevation="flat" title="Account" rows="lines">
    <KeyValueList form="settings" rows={[
      { label: 'Display name', hint: 'Other people see this name.', value: page.name, autoComplete: 'nickname',
        onSave: value => (value.trim() ? page.saveName(value.trim()) : 'Enter a display name.') },
      { label: 'Address', hint: 'We send printed letters to this address.', value: [line1, line2, `${city} ${postal}`.trim(), country],
        parts: ADDRESS_PARTS.map((part, at) => ({ ...part, value: page.address[at] })), onSave: (_, parts) => page.saveAddress(parts) },
      { label: 'Emails', hint: 'Log in with any verified address.', value: page.emails, onEdit: () => page.setEditor('emails') },
      { label: 'Legal name', value: 'Sam Rivera', locked: 'Your legal name comes from your identity check. Support changes it.', onRequest: request },
      { label: 'Date of birth', value: '1 February 1990', locked: 'Your date of birth comes from your identity check. Support changes it.', onRequest: request },
      { label: 'Password', hint: 'Changed 3 months ago.', mask: '••••••••••', onEdit: () => page.setEditor('password') },
    ]} />
  </Card>;
}

function PreferenceCards({ page }: { page: Page }) {
  const theme = useThemeChoice();
  const { status, save } = page.groups;
  return <>
    <Card elevation="flat" title="Preferences" rows="lines">
      <KeyValueList form="settings" rows={[
        { label: 'Theme', hint: 'The colour theme of the product.', value: theme.labels[theme.theme], onEdit: () => page.setEditor('theme'),
          status: status.theme, onRetry: () => save('theme') },
        { label: 'Workspace URL', hint: 'The address of your team\'s workspace.', value: page.workspace,
          onSave: value => (/^[a-z0-9-]+$/.test(value) ? page.saveWorkspace(value) : 'Use only small letters, numbers and dashes.') },
        { label: 'Notifications', hint: 'What we send you, and how often.', value: notificationLines(page.notifications),
          onEdit: () => page.setEditor('notifications'), status: status.notifications, onRetry: () => save('notifications') },
      ]} />
    </Card>
    <Card elevation="flat" title="Privacy" rows="lines">
      <KeyValueList form="settings" rows={[
        { label: 'Data use', hint: 'How we use data about your visits.', value: dataUseLine(page.dataUse),
          onEdit: () => page.setEditor('privacy'), status: status.privacy, onRetry: () => save('privacy') },
      ]} />
    </Card>
    <Card elevation="flat" title="Danger zone" rows="lines">
      <dl className="ui-kv ui-kv--settings"><div className="ui-card__row">
        <dt><div className="lab">Delete account</div><div className="hint">Delete the account of {page.emails[0]} for good.</div></dt>
        <dd className="ui-kv__end"><Button variant="ghost-danger" icon="trash" onClick={() => page.setEditor('delete')}>Delete account</Button></dd>
      </div></dl>
    </Card>
  </>;
}

function Editors({ page }: { page: Page }) {
  const { editor, close, toast } = page;
  const done = (title: string) => {
    close();
    toast({ tone: 'success', title });
  };
  return <>
    <EmailsModal open={editor === 'emails'} emails={page.emails} onClose={close} onChange={page.setEmails} />
    <PasswordModal open={editor === 'password'} onClose={close} onUpdate={() => done('Password changed')} />
    <ThemeModal open={editor === 'theme'} onClose={close} onPick={() => page.groups.save('theme')} />
    <NotificationsModal open={editor === 'notifications'} start={page.notifications} onClose={close} onUpdate={page.updateNotifications} />
    <PrivacyModal open={editor === 'privacy'} start={page.dataUse} onClose={close} onUpdate={page.updatePrivacy} />
    <Confirm open={editor === 'delete'} title="Delete this account?" danger confirmLabel="Delete account" cancelLabel="Cancel"
      body={`This deletes the account of ${page.emails[0]} and all of its data. You cannot undo this.`} onCancel={close}
      onConfirm={() => done('Account deleted')} />
  </>;
}

function SettingsRows({ server }: { server: SettingsServer }) {
  const page = useSettings(server);
  return <><AccountCard page={page} /><PreferenceCards page={page} /><Editors page={page} /></>;
}

export function Settings({ server = 'sample' }: { server?: SettingsServer }) {
  return <Toast>
    <main className="ui-app__main">
      <div className="ui-card-stack">
        <h1 className="ui-page-title">Settings</h1>
        <SettingsRows server={server} />
      </div>
    </main>
  </Toast>;
}
