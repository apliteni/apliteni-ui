import { forwardRef, useEffect, useId, useRef, useState, type ForwardedRef, type InputHTMLAttributes, type RefObject, type SelectHTMLAttributes, type TextareaHTMLAttributes, type ReactNode } from 'react';
import { esc, icon } from '@apliteni/apliteni-ui';
import { Button } from './primitives/Button';
import { FieldContext } from './fieldContext';
import { CopyGlyph, GlyphAction, useClearField, useHasText } from './FieldAction';
import { useKitWords } from './KitWords';
import { useAddonRoom } from './FieldAddon';
import { FileRow } from './FileRow';
import { FileList, FileZone } from './FileZone';
import type { FileDropFile } from './FileDrop';
import './Field.css';

type FieldMessage = { label: string; hint?: string; error?: string };
type Wiring = 'id' | 'aria-describedby' | 'aria-invalid';

// The error and the hint are siblings, not alternatives: a hint that carries a
// consent, safety or legal detail is exactly what a reader needs while deciding
// whether to retry, and the vanilla field's swap took it away at that moment.
// The error comes first — it is the new thing and the closest to the control —
// and both ids are described, in that order (#388).
function messages(id: string, hint?: string, error?: string) {
  return [error && `${id}-error`, hint && `${id}-hint`].filter(Boolean).join(' ') || undefined;
}

// `unbound` drops the label's `for` while the field shows no control of its own, such as a file list.
function Frame({ id, labelId, label, hint, error, required, unbound, fill, children }: Omit<FieldMessage, 'label'> & { id: string; label?: string; labelId?: string; required?: boolean; unbound?: boolean; fill?: boolean; children: ReactNode }) {
  return <div className={`ui-field${fill ? ' ui-field--fill' : ''}`}>
    {label && <label className="ui-field__label" id={labelId} htmlFor={unbound ? undefined : id}>{label}{required && <span className="ui-field__req" aria-hidden="true">*</span>}</label>}
    {children}
    {error && <div id={`${id}-error`} className="ui-field__error" role="alert"
      dangerouslySetInnerHTML={{ __html: icon('alert') + esc(error) }} />}
    {hint && <div id={`${id}-hint`} className="ui-field__hint">{hint}</div>}
  </div>;
}

// The attributes a caller spreads onto its control, written out rather than
// derived: `ReturnType<typeof wiring>` compiles, but it pushes the private
// helper into the published .d.ts and hovers as its name instead of these
// three. This is the one type in the Field API a consumer has to read.
export type FieldControlProps = {
  id: string;
  'aria-describedby'?: string;
  'aria-invalid'?: true;
  required?: boolean;
};

function wiring(id: string, hint?: string, error?: string): Omit<FieldControlProps, 'required'> {
  return { id, 'aria-describedby': messages(id, hint, error), 'aria-invalid': error ? true as const : undefined };
}

export type FieldProps = FieldMessage & {
  id?: string;
  required?: boolean;
  fill?: boolean;
  children: (control: FieldControlProps) => ReactNode;
};

/** Spread the supplied attributes onto one labelable control. */
export function Field({ id: suppliedId, label, hint, error, required, fill, children }: FieldProps) {
  const generatedId = useId();
  const id = suppliedId ?? generatedId;
  const labelId = `${id}-label`;
  return <Frame {...{ id, labelId, label, hint, error, required, fill }}>
    <FieldContext.Provider value={{ id, labelId, label }}>
      {children({ ...wiring(id, hint, error), required })}
    </FieldContext.Provider>
  </Frame>;
}

export type TextFieldProps = FieldMessage & Omit<InputHTMLAttributes<HTMLInputElement>, Wiring | 'type'> & {
  type?: 'text' | 'number' | 'email' | 'password' | 'search'; unit?: string;
  /** A short text inside the field before the value, such as a currency. The control's
      description reads it. Not `prefix`: React's input attributes already hold that name. */
  before?: string;
  /** A short text inside the field after the value, such as "per month". A number field's
      `unit` is the same text. */
  after?: string;
  /** Kit glyph name, as Button, Dropdown and vanilla input() take it. Decorative;
      the label supplies the control's name. */
  icon?: string;
  /** A glyph at the end of the field: `reveal` shows and hides a password, `clear` empties
      the field while it holds text, and `copy` copies the value. A field with a text after the
      value takes none. */
  action?: 'reveal' | 'clear' | 'copy';
  /** Move the focus back to the field after a copy or reveal. A clear moves the focus back
      only when the cross goes with the text; with `focusAfterAction` it always does. A direct
      tap on the field still focuses it. */
  focusAfterAction?: boolean;
  /** `sm` is the dense row, `md` the default and `lg` the form step. */
  size?: 'sm' | 'md' | 'lg';
};
type ActionEndProps = {
  action: TextFieldProps['action']; id: string; label: string; input: RefObject<HTMLInputElement | null>;
  shown: boolean; onToggle: () => void; hasText: boolean; disabled?: boolean; readOnly?: boolean;
};

// The one glyph at the end of a field. The cross shows only while there is text to clear. #979
function ActionEnd({ action, id, label, input, shown, onToggle, hasText, disabled, readOnly }: ActionEndProps) {
  const words = useKitWords();
  const { clear, keep } = useClearField(input);
  if (action === 'reveal') return <GlyphAction glyph={!shown ? 'eye' : 'eyeOff'} name={words.fieldAction(!shown ? 'show' : 'hide', label)}
    aria-controls={id} disabled={disabled} onClick={onToggle} />;
  if (action === 'copy') return <CopyGlyph label={label} disabled={disabled} value={() => input.current?.value ?? ''} />;
  if (action !== 'clear' || !hasText || disabled || readOnly) return null;
  return <GlyphAction glyph="x" name={words.fieldAction('clear', label)} aria-controls={id} {...keep}
    onClick={clear} />;
}

function forward<T>(ref: ForwardedRef<T>, node: T) {
  if (typeof ref === 'function') ref(node); else if (ref) ref.current = node;
}

type InputGroupProps = { id: string; glyph?: string; before?: string; after?: string; action?: TextFieldProps['action']; control: ReactNode; end: ReactNode; focusControl?: () => void; focusAfterAction?: boolean };

// The parts around the input: a leading glyph, a text before and after the value, and the action.
// The whole group is the field's tap wrapper, so a tap on the band above or below the control
// puts the caret in it. A tap on the action glyph only moves the focus when the app opts in.
// icon() already marks the svg aria-hidden, so the span vanilla emits
// carries nothing extra — this is byte-for-byte the vanilla input({ icon }) group.
function InputGroup({ id, glyph, before, after, action, control, end, focusControl, focusAfterAction = false }: InputGroupProps) {
  const room = useAddonRoom(before, after);
  const group = [glyph && 'ui-input-group', (before || after) && 'ui-input-addon', action && 'ui-input-action'].filter(Boolean).join(' ');
  const classes = ['ui-tap', group].filter(Boolean).join(' ');
  return <div ref={room.group} className={classes} style={room.style}
    onClick={(event) => { if (focusAfterAction || !(event.target as Element).closest('button')) focusControl?.(); }}>
    {glyph && <span className="ui-input-group__icon" dangerouslySetInnerHTML={{ __html: icon(glyph) }} />}
    {before && <span id={`${id}-before`} className="ui-input-addon__before">{before}</span>}
    {control}
    {after && <span id={`${id}-after`} className="ui-input-addon__after">{after}</span>}
    {end}
  </div>;
}

export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(function TextField({ label, hint, error, required, type = 'text', before, after: suppliedAfter, unit, icon: glyph, action: requested, size, focusAfterAction = false, className = '', ...props }, ref) {
  const id = useId();
  const input = useRef<HTMLInputElement | null>(null);
  const [shown, setShown] = useState(false);
  const after = suppliedAfter ?? (type === 'number' ? unit : undefined);
  const action = after ? undefined : requested;
  const { hasText, track } = useHasText(input, props.value, props.defaultValue);
  const describedBy = [messages(id, hint, error), before && `${id}-before`, after && `${id}-after`].filter(Boolean).join(' ') || undefined;
  const control = <input ref={node => { input.current = node; forward(ref, node); }} {...props} {...wiring(id, hint, error)} required={required}
    type={action === 'reveal' && shown ? 'text' : type} aria-describedby={describedBy}
    inputMode={type === 'number' ? 'decimal' : props.inputMode}
    onInput={event => { track(event); props.onInput?.(event); }}
    className={`ui-input${size === 'sm' ? ' ui-input--sm' : ''}${size === 'md' ? ' ui-input--md' : ''}${size === 'lg' ? ' ui-input--lg' : ''}${error ? ' is-invalid' : ''} ${className}`} />;
  const end = <ActionEnd {...{ action, id, label, input, shown, hasText }} onToggle={() => setShown(!shown)}
    disabled={props.disabled} readOnly={props.readOnly} />;
  return <Frame {...{ id, label, hint, error, required }}>
    <InputGroup {...{ id, glyph, before, after, action, control, end, focusAfterAction }} focusControl={() => input.current?.focus()} />
  </Frame>;
});

export type TextAreaProps = Omit<FieldMessage, 'label'> & Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, Wiring> & (
  { label: string; ariaLabel?: never } |
  { ariaLabel: string; label?: never }
);
export function TextArea({ label, ariaLabel, hint, error, required, className = '', ...props }: TextAreaProps) {
  const id = useId();
  return <Frame {...{ id, label, hint, error, required }}><textarea rows={4} {...props} {...wiring(id, hint, error)} required={required} aria-label={ariaLabel ?? props['aria-label']}
    className={`ui-textarea${error ? ' is-invalid' : ''} ${className}`} /></Frame>;
}

export type SelectFieldProps = FieldMessage & Omit<SelectHTMLAttributes<HTMLSelectElement>, Wiring> & {
  /** `sm` is the dense row, `md` the default and `lg` the form step. */
  size?: 'sm' | 'md' | 'lg';
  fill?: boolean;
};
export function SelectField({ label, hint, error, required, size, fill, className = '', children, ...props }: SelectFieldProps) {
  const id = useId();
  const select = useRef<HTMLSelectElement | null>(null);
  return <Frame {...{ id, label, hint, error, required, fill }}>
    <span className="ui-tap" onClick={(event) => {
      if (event.target !== select.current) {
        select.current?.focus();
        if (typeof select.current?.showPicker === 'function') {
          try { select.current.showPicker(); } catch { /* no picker in this engine: the focus stays */ }
        }
      }
    }}>
      <select ref={select} {...props} {...wiring(id, hint, error)} required={required}
        className={`ui-select${size === 'sm' ? ' ui-select--sm' : ''}${size === 'md' ? ' ui-select--md' : ''}${size === 'lg' ? ' ui-select--lg' : ''}${error ? ' is-invalid' : ''} ${className}`}>{children}</select>
    </span>
  </Frame>;
}

// A bundler writes the mode in for `process.env.NODE_ENV`. Without one there is no
// `process`, and the warning stays off.
declare const process: { env: { NODE_ENV?: string } };
const development = () => { try { return process.env.NODE_ENV !== 'production'; } catch { return false; } };

export type FileFieldProps = FieldMessage & Omit<InputHTMLAttributes<HTMLInputElement>, Wiring | 'type' | 'multiple' | 'value' | 'defaultValue' | 'onChange'> & {
  /** The files the consumer is holding, drawn as two-line rows below the zone. */
  files?: FileDropFile[];
  /** Every file chosen, dropped or pasted, together. */
  onFiles?: (files: File[]) => void;
  /**
   * @deprecated Use `files` and `onFiles` instead. Still called with the first
   * file when files change.
   */
  onFileChange?: (file: File | null) => void;
  /** Remove one file. */
  onRemove?: (file: FileDropFile) => void;
  /** Retry one refused file. */
  onRetry?: (file: FileDropFile) => void;
  /** Remove every file. */
  onRemoveAll?: () => void;
  /** The count's limit, written "N of this many files". */
  limit?: number;
  /** The single-file field: a shorter zone, "a file" wording, and no list. */
  compact?: boolean;
  focusAfterAction?: boolean;
};
export function FileField({ label, hint, error, required, disabled, files, onFiles, onFileChange, onRemove, onRetry, onRemoveAll, limit, compact, focusAfterAction = false, className = '', ...props }: FileFieldProps) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  useEffect(() => {
    if (onFileChange && development()) {
      console.warn('FileField: onFileChange is deprecated; use files and onFiles. onFileChange still receives the first chosen file.');
    }
    // One warning per mounted field, not one per render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    const form = input.current?.form;
    const reset = () => setDragging(false);
    form?.addEventListener('reset', reset);
    return () => form?.removeEventListener('reset', reset);
  }, []);
  const list = files ?? [];
  const uploading = list.filter((f) => (f.status ?? 'uploading') === 'uploading').length;
  const words = useKitWords();
  const count = words.fileCount(list.length, limit, uploading);
  const take = (chosen: File[]) => {
    if (!chosen.length || disabled) return;
    onFiles?.(chosen);
    onFileChange?.(chosen[0] ?? null);
  };
  const pick = () => { if (!disabled) input.current?.click(); };
  const labelId = `${id}-label`;
  return <Frame {...{ id, labelId, label, hint, error, required }} unbound={list.length > 0}>
    <div className={`ui-file${compact ? ' ui-file--compact' : ''}${dragging && !disabled ? ' is-dragging' : ''}${list.length ? ' has-files' : ''}${error ? ' is-invalid' : ''}${disabled ? ' is-disabled' : ''}`}
      onClick={pick}
      onDragOver={event => { event.preventDefault(); if (!disabled) setDragging(true); }}
      onDragLeave={event => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false); }}
      onDrop={event => {
        event.preventDefault(); setDragging(false);
        if (disabled || !event.dataTransfer.files.length) return;
        take(Array.from(event.dataTransfer.files));
      }}
      onPaste={event => {
        if (disabled) return;
        const pasted = Array.from(event.clipboardData.files);
        if (pasted.length) take(pasted);
      }}>
      {list.length
        ? <FileList files={list} count={compact ? undefined : count} list={{ 'aria-labelledby': labelId }}
          action={onRemoveAll && <Button onClick={onRemoveAll} disabled={disabled} aria-describedby={labelId}>{words.removeAll}</Button>}
          row={f => <FileRow file={f} disabled={disabled}
            onRemove={onRemove && (() => onRemove(f))}
            onRetry={onRetry && (() => onRetry(f))} focusAfterAction={focusAfterAction} />} />
        : <FileZone compact={compact} disabled={disabled}
          idle={<><strong>{compact ? words.dragFile : words.dragFiles}</strong> {compact ? words.orFile : words.orFiles}</>}
          drop={compact ? words.dropFile : words.dropFiles}
          input={<input {...props} {...wiring(id, hint, error)} ref={input} type="file" multiple={!compact} required={required} disabled={disabled}
          className={`ui-file__input ${className}`}
          onClick={event => event.stopPropagation()}
          onChange={event => { take(Array.from(event.currentTarget.files ?? [])); event.currentTarget.value = ''; }} />} />}
    </div>
  </Frame>;
}
