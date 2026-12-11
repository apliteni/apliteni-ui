import { useEffect, useId, useRef, useState, type ComponentPropsWithoutRef, type FormEvent, type KeyboardEvent, type ReactNode } from 'react';
import { Icon } from './primitives/Icon';
import { Button } from './primitives/Button';
import { TextArea, TextField, type TextFieldProps } from './Field';
import { CopyGlyph, GlyphAction } from './FieldAction';
import { useKitWords, type FactVerb } from './KitWords';
import { Modal } from './Modal';
import './KeyValueList.css';

export type KeyValueRow = {
  label: string;
  value?: ReactNode;
  redacted?: boolean;
};

export type KeyValueSetting = {
  label: string;
  hint?: string;
  value?: string;
  mask?: string;
  copy?: boolean;
  locked?: string;
  multiline?: boolean;
  onSave?: (value: string) => string | void | Promise<string | void>;
} & Pick<TextFieldProps, 'type' | 'inputMode' | 'autoComplete'>;

type ListProps = Omit<ComponentPropsWithoutRef<'dl'>, 'children'>;

export type KeyValueListProps = ListProps & ({
  form?: 'dense';
  rows: readonly KeyValueRow[];
  columns?: 1 | 2;
} | {
  form: 'settings';
  rows: readonly KeyValueSetting[];
});

function detail({ value, redacted }: KeyValueRow) {
  if (redacted) return <span className="ui-kv__hidden"><Icon name="eyeOff" />Hidden</span>;
  if (value == null) return '—';
  return typeof value === 'boolean' ? String(value) : value;
}

function useFactEdit(rows: readonly KeyValueSetting[]) {
  const [editing, setEditing] = useState<number | null>(null);
  const [verb, setVerb] = useState<FactVerb>('edit');
  const [draft, setDraft] = useState('');
  const [error, setError] = useState<string>();
  const [saving, setSaving] = useState(false);
  const session = useRef(0);

  useEffect(() => () => { session.current++; }, []);

  const reset = () => {
    session.current++;
    setError(undefined);
    setSaving(false);
  };
  const open = (index: number) => {
    reset();
    setEditing(index);
    setVerb(rows[index].value ? 'edit' : 'add');
    setDraft(rows[index].value ?? '');
  };
  const close = () => {
    reset();
    setEditing(null);
  };
  const save = async () => {
    if (saving || editing == null) return;
    const started = session.current;
    let problem: string | void;
    try {
      const result = rows[editing].onSave?.(draft);
      if (result instanceof Promise) setSaving(true);
      problem = await result;
    } catch (thrown) {
      problem = thrown instanceof Error ? thrown.message : String(thrown);
    }
    if (started !== session.current) return;
    setSaving(false);
    if (problem) setError(problem);
    else close();
  };
  return { editing, verb, draft, setDraft, error, saving, open, close, save };
}

type FactEdit = ReturnType<typeof useFactEdit>;

function submitOnEnter(event: KeyboardEvent<HTMLTextAreaElement>) {
  if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return;
  event.preventDefault();
  event.currentTarget.form?.requestSubmit();
}

function FactField({ row, edit }: { row: KeyValueSetting; edit: FactEdit }) {
  const field = { label: row.label, hint: row.hint, value: edit.draft, error: edit.error, autoComplete: row.autoComplete };
  return row.multiline
    ? <TextArea {...field} onKeyDown={submitOnEnter} onChange={event => edit.setDraft(event.target.value)} />
    : <TextField {...field} type={row.type} inputMode={row.inputMode} onChange={event => edit.setDraft(event.target.value)} />;
}

function FactModal({ row, edit }: { row?: KeyValueSetting; edit: FactEdit }) {
  const words = useKitWords();
  const form = useId();
  const submit = (event: FormEvent) => {
    event.preventDefault();
    void edit.save();
  };
  return <Modal open={row != null} title={row ? words.factTitle(edit.verb, row.label) : ''} onClose={edit.close}
    footer={<><Button variant="ghost" onClick={edit.close}>{words.cancel}</Button>
      <Button variant="primary" type="submit" form={form} busy={edit.saving} completionMessage="">{words.save}</Button></>}>
    {row && <form id={form} onSubmit={submit}>
      <FactField row={row} edit={edit} />
    </form>}
  </Modal>;
}

type FactEndProps = { row: KeyValueSetting; lab: string; shown: boolean; onToggle: () => void; onEdit: () => void };

function FactGlyphs({ row, masked, onToggle }: { row: KeyValueSetting; masked: boolean; onToggle: () => void }) {
  const words = useKitWords();
  if (row.mask == null && !row.copy) return null;
  return <span className="ui-glyph-after">{'\u2060'}
    {row.mask != null && <GlyphAction glyph={masked ? 'eye' : 'eyeOff'} name={words.fieldAction(masked ? 'show' : 'hide', row.label)} onClick={onToggle} />}
    {row.copy && <CopyGlyph value={row.value!} label={row.label} />}
  </span>;
}

function FactEnd({ row, lab, shown, onToggle, onEdit }: FactEndProps) {
  const words = useKitWords();
  const masked = row.mask != null && !shown;
  const value = row.value ? masked ? row.mask : row.value : null;
  return <dd className="ui-card__end">
    {value != null && <span className="ui-kv__end-value">{value}<FactGlyphs row={row} masked={masked} onToggle={onToggle} /></span>}
    {row.onSave && row.locked == null
      ? <Button variant="link" size="sm" id={`${lab}-edit`} aria-labelledby={`${lab}-edit ${lab}`}
        className={row.value ? 'ui-kv__action' : undefined} onClick={onEdit}>{row.value ? words.edit : words.add}</Button>
      : value == null && '—'}
  </dd>;
}

function SettingRows({ rows, className, ...rest }: ListProps & { rows: readonly KeyValueSetting[] }) {
  const words = useKitWords();
  const id = useId();
  const edit = useFactEdit(rows);
  const [shown, setShown] = useState<ReadonlySet<number>>(new Set());
  const toggle = (index: number) => setShown(open => {
    const next = new Set(open);
    if (!next.delete(index)) next.add(index);
    return next;
  });

  return (
    <dl {...rest} className={['ui-kv ui-kv--settings', className].filter(Boolean).join(' ')}>
      {rows.map((row, index) => <div className="ui-card__row" key={index}>
        <dt>
          <div className="lab" id={`${id}-${index}`}>{row.label}{row.locked != null
            && <span className="ui-kv__lock"><Icon name="lock" /><span className="ui-sr">{words.locked}</span></span>}</div>
          {(row.locked ?? row.hint) != null && <div className="hint">{row.locked ?? row.hint}</div>}
        </dt>
        <FactEnd row={row} lab={`${id}-${index}`} shown={shown.has(index)} onToggle={() => toggle(index)} onEdit={() => edit.open(index)} />
      </div>)}
      <FactModal row={edit.editing == null ? undefined : rows[edit.editing]} edit={edit} />
    </dl>
  );
}

export function KeyValueList(props: KeyValueListProps) {
  if (props.form === 'settings') {
    const { form: _form, ...rest } = props;
    return <SettingRows {...rest} />;
  }
  const { form: _form, rows, columns = 1, className, ...rest } = props;
  return (
    <dl {...rest} className={['ui-kv', columns === 2 && 'ui-kv--two-columns', className].filter(Boolean).join(' ')}>
      {rows.map((row, index) => (
        <div className="ui-drawer__row" key={index}>
          <dt>{row.label}</dt>
          <dd>{detail(row)}</dd>
        </div>
      ))}
    </dl>
  );
}

export type DrawerSectionProps = Omit<ComponentPropsWithoutRef<'section'>, 'title'> & {
  title?: ReactNode;
  headingLevel?: 2 | 3 | 4 | 5 | 6;
};

export function DrawerSection({ title, headingLevel = 3, className, children, ...rest }: DrawerSectionProps) {
  const Heading = `h${headingLevel}` as const;
  return (
    <section {...rest} className={['ui-drawer__section', className].filter(Boolean).join(' ')}>
      {title != null && <Heading className="ui-drawer__section-title">{title}</Heading>}
      {children}
    </section>
  );
}
