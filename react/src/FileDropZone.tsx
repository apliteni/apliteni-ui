import { useEffect, useId, useRef, useState, type ClipboardEvent, type ReactNode, type RefObject } from 'react';
import { esc, icon } from '@apliteni/apliteni-ui';
import { Button } from './primitives/Button';
import { Confirm } from './Confirm';
import { FileRow } from './FileRow';
import { FileList, FileZone } from './FileZone';
import type { FileDropFile } from './FileDropFile';
import { namePasted, sortFiles, type SortedFiles } from './fileChecks';
import { useKitWords, type KitWords } from './KitWords';
import { useFileDrag, withFile } from './useFileDrag';

export type FileDropZoneProps = {
  files: FileDropFile[];
  limit?: number;
  maxSize?: number;
  accept?: string;
  note?: string;
  /** The zone's invitation at rest. */
  idleLabel?: ReactNode;
  /** The words the zone swaps in while a file is over it. */
  dropLabel?: string;
  disabled?: boolean;
  dragging?: boolean;
  onFile?: (file: File) => void;
  onFiles?: (files: File[]) => void;
  onRemove?: (file: FileDropFile) => void;
  onRetry?: (file: FileDropFile) => void;
  onCancel?: (file: FileDropFile) => void;
  onReplace?: (file: FileDropFile, next: File) => void;
  onRemoveAll?: () => void;
  className?: string;
  focusAfterAction?: boolean;
};

const REMOVE_ALL_FROM = 3;

const cx = (...a: (string | false | undefined)[]) => a.filter(Boolean).join(' ');

const refusals = ({ refused, over }: SortedFiles, limit: number | undefined, words: KitWords) => [
  ...refused.map(file => words.fileRefused(file.name, file.fault)),
  ...(over.length && limit !== undefined ? [words.filesOverLimit(over, limit)] : []),
];

const chosen = (input: HTMLInputElement) => {
  const files = Array.from(input.files ?? []);
  input.value = '';
  return files;
};

function useRefocus(part: RefObject<HTMLDivElement | null>, files: FileDropFile[], focusAfterAction: boolean) {
  const pending = useRef<{ index: number; control: Element | null } | null>(null);
  useEffect(() => {
    if (pending.current === null) return;
    const { index, control } = pending.current;
    const active = document.activeElement;
    const lost = active === document.body || active === null;
    // The saved control left when it is no longer in the document (or there was none).
    const removed = control === null || control === document.body || !control.isConnected;
    if (!removed) {
      // Keep the pending target until the removal, unless the reader moved to another control.
      if (!lost && active !== control) pending.current = null;
      return;
    }
    pending.current = null;
    if (!focusAfterAction && !lost) return;
    const rows = part.current?.querySelectorAll('.ui-file__rows > li') ?? [];
    const row = rows[Math.min(index, rows.length - 1)];
    (row?.querySelector('button') ?? part.current?.querySelector<HTMLElement>('.ui-file__input'))?.focus();
  }, [part, files, focusAfterAction]);
  return (file?: FileDropFile) => {
    pending.current = { index: file ? files.indexOf(file) : 0, control: document.activeElement as Element | null };
  };
}

type ZoneFieldProps = {
  id: string; full: boolean; open: boolean; over: boolean; disabled?: boolean; accept?: string; note?: string;
  idleLabel?: ReactNode; dropLabel?: string;
  errors: string[]; input: RefObject<HTMLInputElement | null>; take: (files: File[]) => void;
};

function ZoneField({ id, full, open, over, disabled, accept, note, idleLabel, dropLabel, errors, input, take }: ZoneFieldProps) {
  const words = useKitWords();
  const described = [errors.length > 0 && `${id}-error`, note && `${id}-note`].filter(Boolean).join(' ') || undefined;
  return <div className="ui-field">
    <div className={cx('ui-file', over && 'is-dragging', !open && 'is-disabled')} onClick={() => { if (open) input.current?.click(); }}>
      <FileZone full={full} disabled={disabled} idle={idleLabel} drop={dropLabel} input={<input ref={input} type="file" multiple accept={accept} disabled={disabled}
        className="ui-file__input" aria-label={words.chooseFiles} aria-describedby={described}
        onClick={event => event.stopPropagation()}
        onChange={event => take(chosen(event.currentTarget))} />} />
    </div>
    {errors.length > 0 && <div id={`${id}-error`} role="alert">
      {errors.map((line, i) => <div key={i} className="ui-field__error" dangerouslySetInnerHTML={{ __html: icon('alert') + esc(line) }} />)}
    </div>}
    {note && <div id={`${id}-note`} className="ui-field__hint">{note}</div>}
  </div>;
}

type ZoneListProps = Pick<FileDropZoneProps, 'files' | 'limit' | 'disabled' | 'onRemove' | 'onRetry' | 'onCancel' | 'onRemoveAll' | 'focusAfterAction'> & {
  leaving: (file?: FileDropFile) => void;
  say: (words: string) => void;
  replace: (file: FileDropFile) => void;
  canReplace: boolean;
};

function ZoneList({ files, limit, disabled, onRemove, onRetry, onCancel, onRemoveAll, focusAfterAction = false, leaving, say, replace, canReplace }: ZoneListProps) {
  const words = useKitWords();
  const [asking, setAsking] = useState(false);
  const uploading = files.filter(file => (file.status ?? 'uploading') === 'uploading').length;
  const leave = (handler: ((file: FileDropFile) => void) | undefined, file: FileDropFile) =>
    handler && (() => { leaving(file); handler(file); });
  const cancel = onCancel && ((file: FileDropFile) => { onCancel(file); say(words.uploadCancelled(file.name)); });
  const removeAll = () => { setAsking(false); leaving(); onRemoveAll?.(); };
  return <div>
    <FileList files={files} count={words.fileCount(files.length, limit, uploading)} rowClassName="ui-drop__row"
      action={onRemoveAll && files.length >= REMOVE_ALL_FROM && <Button variant="ghost-danger" size="sm" disabled={disabled}
        aria-haspopup="dialog" onClick={() => setAsking(true)}>{words.removeAll}</Button>}
      row={file => <FileRow file={file} disabled={disabled}
        onRemove={leave(onRemove, file)} onCancel={leave(cancel, file)} onRetry={withFile(onRetry, file)}
        onReplace={canReplace ? () => replace(file) : undefined} focusAfterAction={focusAfterAction} />} />
    <Confirm open={asking} danger title={words.removeAllTitle(files.length)} body={words.removeAllBody(uploading)}
      confirmLabel={words.removeAll} cancelLabel={words.keepFiles} onConfirm={removeAll} onCancel={() => setAsking(false)} />
  </div>;
}

export function FileDropZone(props: FileDropZoneProps) {
  const { files, limit, accept, note, disabled, dragging, onFile, onFiles, onReplace, focusAfterAction = false, className, idleLabel, dropLabel } = props;
  const words = useKitWords();
  const id = useId();
  const part = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const replacer = useRef<HTMLInputElement>(null);
  const replacing = useRef<FileDropFile | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [said, say] = useState('');
  const leaving = useRefocus(part, files, focusAfterAction);
  const full = limit !== undefined && files.length >= limit;
  const open = !disabled && !full;
  const sort = (next: File[], old?: FileDropFile) => {
    const sorted = sortFiles(next, files, props, old);
    setErrors(refusals(sorted, limit, words));
    return sorted.accepted;
  };
  const take = (next: File[]) => {
    if (!next.length || !open) return;
    const accepted = sort(next);
    if (!accepted.length) return;
    onFile?.(accepted[0]);
    onFiles?.(accepted);
  };
  const replace = (next: File | undefined) => {
    const old = replacing.current;
    if (!next || !old || !sort([next], old).length) return;
    leaving(old);
    onReplace?.(old, next);
    say(words.fileReplaced(next.name, old.name));
  };
  const paste = (event: ClipboardEvent) => {
    const pasted = Array.from(event.clipboardData.files);
    if (!pasted.length || !open) return;
    event.preventDefault();
    take(namePasted(pasted, files));
  };
  const { over, handlers } = useFileDrag(!open, take);
  return <div ref={part} className={cx('ui-drop', 'ui-drop--zone', disabled && 'is-disabled', className)} {...handlers} onPaste={paste}>
    <ZoneField id={id} full={full} open={open} over={Boolean(dragging ?? over) && open} disabled={disabled}
      accept={accept} note={note} errors={errors} input={input} take={take} idleLabel={idleLabel} dropLabel={dropLabel} />
    {files.length > 0 && <ZoneList {...props} leaving={leaving} say={say} canReplace={Boolean(onReplace)}
      replace={file => { replacing.current = file; replacer.current?.click(); }} />}
    <input ref={replacer} type="file" accept={accept} hidden tabIndex={-1} disabled={disabled}
      onChange={event => replace(chosen(event.currentTarget)[0])} />
    <div className="ui-sr" role="status">{said}</div>
  </div>;
}
