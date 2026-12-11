import { useEffect, useId, useRef, useState, type ComponentPropsWithoutRef, type KeyboardEvent, type ReactNode } from 'react';
import { Icon } from './primitives/Icon';
import { Button } from './primitives/Button';
import { TextField } from './Field';
import { CopyGlyph, GlyphAction } from './FieldAction';
import { useKitWords } from './KitWords';
import './KeyValueList.css';

export type KeyValueRow = {
  label: string;
  value?: ReactNode;
  redacted?: boolean;
};

export type KeyValueSetting = {
  label: string;
  hint?: ReactNode;
  value?: string;
  mask?: string;
  copy?: boolean;
  locked?: string;
  onSave?: (value: string) => string | void | Promise<string | void>;
};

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
  const [draft, setDraft] = useState('');
  const [error, setError] = useState<string>();
  const [saving, setSaving] = useState(false);
  const field = useRef<HTMLInputElement>(null);
  const links = useRef(new Map<number, HTMLElement>());
  const closed = useRef<number | null>(null);
  const session = useRef(0);

  useEffect(() => {
    if (editing != null) field.current?.focus();
    else if (closed.current != null) links.current.get(closed.current)?.focus();
  }, [editing]);
  useEffect(() => () => { session.current++; }, []);

  const reset = () => {
    session.current++;
    setError(undefined);
    setSaving(false);
  };
  const open = (index: number) => {
    reset();
    setEditing(index);
    setDraft(rows[index].value ?? '');
  };
  const close = () => {
    reset();
    closed.current = editing;
    setEditing(null);
  };
  const save = async (row: KeyValueSetting) => {
    if (saving) return;
    const started = session.current;
    let problem: string | void;
    try {
      const result = row.onSave?.(draft);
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
  const keys = (row: KeyValueSetting) => (event: KeyboardEvent) => {
    if (event.key === 'Escape') {
      event.stopPropagation();
      close();
    } else if (event.key === 'Enter' && event.target === field.current) {
      event.preventDefault();
      void save(row);
    }
  };
  const link = (index: number) => (node: HTMLElement | null) => {
    if (node) links.current.set(index, node);
    else links.current.delete(index);
  };
  return { editing, draft, setDraft, error, saving, field, open, close, save, keys, link };
}

type FactEdit = ReturnType<typeof useFactEdit>;

function FactField({ row, edit }: { row: KeyValueSetting; edit: FactEdit }) {
  const words = useKitWords();
  return <dd className="ui-kv__edit" onKeyDown={edit.keys(row)}>
    <TextField ref={edit.field} label={row.label} size="sm" value={edit.draft} error={edit.error} onChange={event => edit.setDraft(event.target.value)} />
    <div className="ui-toolbar">
      <Button variant="primary" size="sm" busy={edit.saving} completionMessage="" onClick={() => void edit.save(row)}>{words.save}</Button>
      <Button variant="ghost" size="sm" onClick={edit.close}>{words.cancel}</Button>
    </div>
  </dd>;
}

type FactEndProps = { row: KeyValueSetting; lab: string; shown: boolean; onToggle: () => void; onEdit: () => void; link: (node: HTMLElement | null) => void };

function FactGlyphs({ row, masked, onToggle }: { row: KeyValueSetting; masked: boolean; onToggle: () => void }) {
  const words = useKitWords();
  if (row.mask == null && !row.copy) return null;
  return <span className="ui-glyph-after">{'\u2060'}
    {row.mask != null && <GlyphAction glyph={masked ? 'eye' : 'eyeOff'} name={words.fieldAction(masked ? 'show' : 'hide', row.label)} onClick={onToggle} />}
    {row.copy && <CopyGlyph value={row.value!} label={row.label} />}
  </span>;
}

function FactEnd({ row, lab, shown, onToggle, onEdit, link }: FactEndProps) {
  const words = useKitWords();
  const masked = row.mask != null && !shown;
  const value = row.value ? masked ? row.mask : row.value : null;
  return <dd className="ui-card__end">
    {value != null && <span className="ui-kv__end-value">{value}<FactGlyphs row={row} masked={masked} onToggle={onToggle} /></span>}
    {row.onSave && row.locked == null
      ? <Button ref={link} variant="link" size="sm" id={`${lab}-edit`} aria-labelledby={`${lab}-edit ${lab}`}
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
        {edit.editing === index
          ? <FactField row={row} edit={edit} />
          : <FactEnd row={row} lab={`${id}-${index}`} shown={shown.has(index)} onToggle={() => toggle(index)}
            onEdit={() => edit.open(index)} link={edit.link(index)} />}
      </div>)}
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
