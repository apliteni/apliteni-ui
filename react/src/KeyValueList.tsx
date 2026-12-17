import { useEffect, useId, useRef, useState, type ComponentPropsWithoutRef, type FormEvent, type KeyboardEvent, type ReactNode } from 'react';
import { Icon } from './primitives/Icon';
import { Button } from './primitives/Button';
import { SelectField, TextArea, TextField, type TextFieldProps } from './Field';
import { CopyGlyph, GlyphAction } from './FieldAction';
import { useKitWords, type KitWords } from './KitWords';
import { Modal } from './Modal';
import './KeyValueList.css';

export type KeyValueRow = {
  label: string;
  value?: ReactNode;
  redacted?: boolean;
};

type FieldOptions = Pick<TextFieldProps, 'type' | 'inputMode' | 'autoComplete'>;
type Answer = string | void | Promise<string | void>;

export type KeyValuePart = { label: string; value: string; options?: readonly string[]; width?: 'half' | 'third' } & FieldOptions;
export type SaveStatus = 'saving' | 'saved' | 'failed';

export type KeyValueSetting = {
  label: string;
  hint?: string;
  value?: string | readonly string[];
  mask?: string;
  copy?: boolean;
  locked?: string;
  multiline?: boolean;
  parts?: readonly KeyValuePart[];
  onSave?: (value: string, parts: readonly string[]) => Answer;
  onRequest?: (value: string) => Answer;
  onEdit?: () => void;
  status?: SaveStatus;
  onRetry?: () => void;
} & FieldOptions;

type ListProps = Omit<ComponentPropsWithoutRef<'dl'>, 'children'>;

export type KeyValueListProps = ListProps & ({
  form?: 'dense' | 'strong';
  rows: readonly KeyValueRow[];
  columns?: 1 | 2;
} | {
  form: 'settings';
  rows: readonly KeyValueSetting[];
  focusAfterAction?: boolean;
});

function detail({ value, redacted }: KeyValueRow) {
  if (redacted) return <span className="ui-kv__hidden"><Icon name="eyeOff" />Hidden</span>;
  if (value == null) return '—';
  return typeof value === 'boolean' ? String(value) : value;
}

type Mode = 'edit' | 'request';
type Field = Omit<KeyValuePart, 'value'> & { hint?: string; multiline?: boolean };

const lines = (value: KeyValueSetting['value']) => (typeof value === 'string' ? [value] : value ?? []).filter(Boolean);
const problemOf = (thrown: unknown) => (thrown instanceof Error ? thrown.message : String(thrown));
const settle = (answer: Promise<string | void>) => answer.then(problem => problem, problemOf);

function fieldsOf(row: KeyValueSetting, mode: Mode, words: KitWords): { fields: Field[]; values: string[] } {
  if (mode === 'request') return { fields: [{ label: words.newValue(row.label), hint: row.locked }], values: [''] };
  if (row.parts) return { fields: [...row.parts], values: row.parts.map(part => part.value) };
  const { label, hint, multiline, type, inputMode, autoComplete } = row;
  return { fields: [{ label, hint, multiline, type, inputMode, autoComplete }], values: [lines(row.value).join('\n')] };
}

function call(row: KeyValueSetting, mode: Mode, values: readonly string[]): Answer {
  try {
    return mode === 'request' ? row.onRequest?.(values[0]) : row.onSave?.(values.join('\n'), values);
  } catch (thrown) {
    return problemOf(thrown);
  }
}

function useSaveStatus(rows: readonly KeyValueSetting[]) {
  const [status, setStatus] = useState<Partial<Record<number, SaveStatus>>>({});
  const turns = useRef(new Map<number, number>());
  const sent = useRef(new Map<number, readonly string[]>());
  const alive = useRef(true);
  useEffect(() => () => { alive.current = false; }, []);

  const track = (index: number, values: readonly string[], answer: Answer) => {
    const turn = (turns.current.get(index) ?? 0) + 1;
    turns.current.set(index, turn);
    sent.current.set(index, values);
    const mark = (outcome: SaveStatus) => setStatus(now => ({ ...now, [index]: outcome }));
    if (!(answer instanceof Promise)) return mark(answer ? 'failed' : 'saved');
    mark('saving');
    void settle(answer).then(problem => {
      if (alive.current && turns.current.get(index) === turn) mark(problem ? 'failed' : 'saved');
    });
  };
  const retry = (index: number) => {
    const values = sent.current.get(index) ?? [];
    track(index, values, call(rows[index], 'edit', values));
  };
  return { status, track, retry };
}

function useFactEdit(rows: readonly KeyValueSetting[], track: ReturnType<typeof useSaveStatus>['track']) {
  const words = useKitWords();
  const [editing, setEditing] = useState<{ index: number; mode: Mode } | null>(null);
  const [draft, setDraft] = useState<string[]>([]);
  const [error, setError] = useState<string>();
  const [waiting, setWaiting] = useState(false);
  const session = useRef(0);

  useEffect(() => () => { session.current++; }, []);

  const reset = () => {
    session.current++;
    setError(undefined);
    setWaiting(false);
  };
  const open = (index: number, mode: Mode) => {
    reset();
    setEditing({ index, mode });
    setDraft(fieldsOf(rows[index], mode, words).values);
  };
  const close = () => {
    reset();
    setEditing(null);
  };
  const save = async () => {
    if (waiting || editing == null) return;
    const { index, mode } = editing;
    const answer = call(rows[index], mode, draft);
    if (typeof answer === 'string' && answer) return setError(answer);
    if (mode === 'edit') {
      close();
      return track(index, draft, answer);
    }
    const started = session.current;
    setWaiting(true);
    const problem = answer instanceof Promise ? await settle(answer) : undefined;
    if (started !== session.current) return;
    setWaiting(false);
    if (problem) setError(problem);
    else close();
  };
  const change = (at: number, value: string) => setDraft(now => now.map((old, i) => (i === at ? value : old)));
  return { editing, draft, change, error, waiting, open, close, save };
}

type FactEdit = ReturnType<typeof useFactEdit>;

function submitOnEnter(event: KeyboardEvent<HTMLTextAreaElement>) {
  if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return;
  event.preventDefault();
  event.currentTarget.form?.requestSubmit();
}

function FactField({ field, value, error, onChange }: { field: Field; value: string; error?: string; onChange: (value: string) => void }) {
  const props = { label: field.label, hint: field.hint, value, error, autoComplete: field.autoComplete };
  if (field.options) return <SelectField {...props} onChange={event => onChange(event.target.value)}>
    {field.options.map(option => <option key={option}>{option}</option>)}
  </SelectField>;
  return field.multiline
    ? <TextArea {...props} onKeyDown={submitOnEnter} onChange={event => onChange(event.target.value)} />
    : <TextField {...props} type={field.type} inputMode={field.inputMode} onChange={event => onChange(event.target.value)} />;
}

function FactModal({ rows, edit }: { rows: readonly KeyValueSetting[]; edit: FactEdit }) {
  const words = useKitWords();
  const form = useId();
  const row = edit.editing && rows[edit.editing.index];
  const request = edit.editing?.mode === 'request';
  const title = !row ? '' : request ? words.requestTitle(row.label) : words.factTitle(lines(row.value).length ? 'edit' : 'add', row.label);
  const fields = row ? fieldsOf(row, request ? 'request' : 'edit', words).fields : [];
  const submit = (event: FormEvent) => {
    event.preventDefault();
    void edit.save();
  };
  return <Modal open={row != null} title={title} onClose={edit.close}
    footer={<><Button variant="ghost" onClick={edit.close}>{words.cancel}</Button>
      <Button variant="primary" type="submit" form={form} busy={edit.waiting} completionMessage="">{request ? words.sendRequest : words.update}</Button></>}>
    {row && <form id={form} className="ui-kv__parts" onSubmit={submit}>
      {fields.map((field, at) => <div key={at} className={field.width ? `ui-kv__part ui-kv__part--${field.width}` : 'ui-kv__part'}>
        <FactField field={field} value={edit.draft[at] ?? ''} error={at === fields.length - 1 ? edit.error : undefined} onChange={value => edit.change(at, value)} />
      </div>)}
    </form>}
  </Modal>;
}

function FactGlyphs({ row, masked, onToggle }: { row: KeyValueSetting; masked: boolean; onToggle: () => void }) {
  const words = useKitWords();
  if (row.mask == null && !row.copy) return null;
  return <span className="ui-glyph-after">{'\u2060'}
    {row.mask != null && <GlyphAction glyph={masked ? 'eye' : 'eyeOff'} name={words.fieldAction(masked ? 'show' : 'hide', row.label)} onClick={onToggle} />}
    {row.copy && <CopyGlyph value={lines(row.value).join('\n')} label={row.label} />}
  </span>;
}

function FactValue({ row, shown, onToggle }: { row: KeyValueSetting; shown: boolean; onToggle: () => void }) {
  const words = useKitWords();
  const shownLines = lines(row.value);
  if (!shownLines.length) return row.mask == null ? null
    : <div className="ui-kv__value"><span aria-hidden="true">{row.mask}</span><span className="ui-sr">{words.hidden}</span></div>;
  const masked = row.mask != null && !shown;
  if (masked) return <div className="ui-kv__value">{row.mask}<FactGlyphs row={row} masked onToggle={onToggle} /></div>;
  return <div className="ui-kv__value">{shownLines.map((line, at) => <span key={at} className="ui-kv__line">{line}
    {at === shownLines.length - 1 && <FactGlyphs row={row} masked={false} onToggle={onToggle} />}</span>)}</div>;
}

function actionOf(row: KeyValueSetting, words: KitWords): [string, Mode] | null {
  if (row.locked != null) return row.onRequest ? [words.requestChange, 'request'] : null;
  if (!row.onSave && !row.onEdit) return null;
  if (lines(row.value).length) return [words.edit, 'edit'];
  return [row.mask != null ? words.change : words.add, 'edit'];
}

type FactEndProps = { row: KeyValueSetting; lab: string; shown: boolean; status?: SaveStatus; focusAfterAction: boolean; onToggle: () => void; onOpen: (mode: Mode) => void; onRetry: () => void };

function FactEnd({ row, lab, shown, status, focusAfterAction, onToggle, onOpen, onRetry }: FactEndProps) {
  const words = useKitWords();
  const action = actionOf(row, words);
  const link = useRef<HTMLButtonElement>(null);
  const held = useRef(false);
  const value = <FactValue row={row} shown={shown} onToggle={onToggle} />;
  // A retry that stays failed keeps the Retry mark and its focus; only a retry that takes the
  // mark away moves the focus to Edit when the focus fell to the page, or the app opts in at
  // the press.
  const retry = () => {
    if (focusAfterAction) { held.current = false; link.current?.focus(); }
    onRetry();
  };
  useEffect(() => {
    if (!held.current) return;
    if (status !== 'failed' && document.activeElement === document.body) { held.current = false; link.current?.focus(); }
  });
  if (!action) return <dd className="ui-kv__end">{lines(row.value).length || row.mask != null ? value : '—'}</dd>;
  const [name, mode] = action;
  return <dd className="ui-kv__end">
    {value}
    <div className="ui-kv__act">
      <Button ref={link} variant="link" size="sm" id={`${lab}-act`} aria-labelledby={`${lab}-act ${lab}`}
        onClick={() => (mode === 'edit' && row.onEdit ? row.onEdit() : onOpen(mode))}>{name}</Button>
      <span role="status" className={status === 'failed' ? 'ui-kv__status ui-kv__status--failed' : 'ui-kv__status'}>
        {status && words[status === 'failed' ? 'notSaved' : status]}
      </span>
      {status === 'failed' && <Button variant="link" size="sm" id={`${lab}-retry`} aria-labelledby={`${lab}-retry ${lab}`}
        onFocus={() => { held.current = true; }}
        onBlur={(event: { relatedTarget: unknown }) => { if (event.relatedTarget) held.current = false; }}
        onClick={retry}>{words.retry}</Button>}
    </div>
  </dd>;
}

function FactLabel({ row, lab, open, onToggle }: { row: KeyValueSetting; lab: string; open: boolean; onToggle: () => void }) {
  const words = useKitWords();
  return <dt>
    <div className="lab"><span id={lab}>{row.label}</span>{row.locked != null
      && <Button variant="ghost" size="xs" iconOnly icon="info" className="ui-kv__about" aria-label={words.about(row.label)}
        aria-expanded={open} aria-controls={`${lab}-note`} onClick={onToggle} />}</div>
    {row.hint != null && <div className="hint">{row.hint}</div>}
    {row.locked != null && <div className="hint ui-kv__note" id={`${lab}-note`} hidden={!open}>{row.locked}</div>}
  </dt>;
}

function useNote() {
  const [note, setNote] = useState<number | null>(null);
  const list = useRef<HTMLDListElement>(null);
  useEffect(() => {
    if (note == null) return;
    const row = () => list.current?.children[note];
    const away = (event: Event) => { if (!row()?.querySelector('dt')?.contains(event.target as Node)) setNote(null); };
    const escape = (event: globalThis.KeyboardEvent) => { if (event.key === 'Escape') setNote(null); };
    document.addEventListener('pointerdown', away);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', away);
      document.removeEventListener('keydown', escape);
    };
  }, [note]);
  return { note, list, toggle: (index: number) => setNote(now => (now === index ? null : index)) };
}

function SettingRows({ rows, focusAfterAction = false, className, ...rest }: ListProps & { rows: readonly KeyValueSetting[]; focusAfterAction?: boolean }) {
  const id = useId();
  const saves = useSaveStatus(rows);
  const edit = useFactEdit(rows, saves.track);
  const notes = useNote();
  const [shown, setShown] = useState<ReadonlySet<number>>(new Set());
  const toggle = (index: number) => setShown(open => {
    const next = new Set(open);
    if (!next.delete(index)) next.add(index);
    return next;
  });

  return (
    <dl {...rest} ref={notes.list} className={['ui-kv ui-kv--settings', className].filter(Boolean).join(' ')}>
      {rows.map((row, index) => <div className="ui-card__row" key={index}>
        <FactLabel row={row} lab={`${id}-${index}`} open={notes.note === index} onToggle={() => notes.toggle(index)} />
        <FactEnd row={row} lab={`${id}-${index}`} shown={shown.has(index)} status={row.status ?? (row.onEdit ? undefined : saves.status[index])}
          focusAfterAction={focusAfterAction}
          onToggle={() => toggle(index)} onOpen={mode => edit.open(index, mode)} onRetry={() => (row.onRetry ? row.onRetry() : saves.retry(index))} />
      </div>)}
      <FactModal rows={rows} edit={edit} />
    </dl>
  );
}

export function KeyValueList(props: KeyValueListProps) {
  if (props.form === 'settings') {
    const { form: _form, ...rest } = props;
    return <SettingRows {...rest} />;
  }
  const { form, rows, columns = 1, className, ...rest } = props;
  return (
    <dl {...rest} className={['ui-kv', form === 'strong' && 'ui-kv--strong', columns === 2 && 'ui-kv--two-columns', className].filter(Boolean).join(' ')}>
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
