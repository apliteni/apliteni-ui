import { useRef, useState, type DragEvent, type ReactNode } from 'react';
import '../../src/styles/file-drop.css';
import { Button } from './primitives/Button';
import { EmptyState } from './EmptyState';
import { FileRow } from './FileRow';

export type FileDropStatus = 'uploading' | 'done' | 'error';

/** The file kind, drawn as a type tile so a list of rows tells kinds apart. */
export type FileDropKind = 'document' | 'sheet' | 'image' | 'archive' | 'video' | 'audio';

/** The file the consumer is uploading. */
export type FileDropFile = {
  name: string;
  /** Already written for a reader; the kit picks no unit. */
  size?: string;
  /** Left out, the file is uploading: the kit never reports a success nobody claimed. */
  status?: FileDropStatus;
  /** 0 to 100. Left out, the word stands without a bar. */
  progress?: number;
  /** What this file did wrong, when the status is an error. */
  error?: string;
  /** True when the consumer can retry the upload, e.g. a lost connection.
   *  Left out, the failure is final — a too-large or wrong-type file — and the
   *  row offers Remove only. */
  retryable?: boolean;
  /** Replaces the word the status carries. */
  state?: string;
  /** The type tile; left out, a generic document. */
  kind?: FileDropKind;
};

export type FileDropProps = {
  /** The button that opens the picker. */
  label?: string;
  /** The accepted types and the size limit, stated once beside the button. */
  note?: string;
  /** Makes the drop an empty page's area: a dashed box around a first-run block with this title,
   *  the note and the button. The block stands in for the row and `children`, and the page
   *  leaves the area when the first file arrives, so it never shows a file in hand. */
  title?: string;
  /** Lets the picker take several files. */
  multiple?: boolean;
  /** Filters the system picker only; the consumer still validates the file. */
  accept?: string;
  /** The words on the drop target. */
  dropLabel?: string;
  /** The word on the remove button. */
  removeLabel?: string;
  retryLabel?: string;
  /** The file the consumer is holding. Left out, the row is at rest. */
  file?: FileDropFile | null;
  /** Drives the target from a parent that owns the drag region. */
  dragging?: boolean;
  disabled?: boolean;
  /** The first file chosen or dropped. */
  onFile?: (file: File) => void;
  /** Every file chosen or dropped, together. A consumer may pass both props. */
  onFiles?: (files: File[]) => void;
  onRemove?: () => void;
  onRetry?: () => void;
  /** What the region accepts the file for; the target covers it while dragging. */
  children?: ReactNode;
  className?: string;
};

/** A drag carrying files, rather than selected text or a link. */
const carriesFiles = (event: DragEvent) => Array.from(event.dataTransfer.types).includes('Files');

const cx = (...a: (string | false | undefined)[]) => a.filter(Boolean).join(' ');

export function FileDrop({
  label = 'Upload', note, title, multiple, accept, dropLabel = 'Drop to upload',
  removeLabel = 'Remove', retryLabel = 'Retry',
  file, dragging, disabled, onFile, onFiles, onRemove, onRetry, children, className,
}: FileDropProps) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  // An explicit `dragging` wins, so a parent that owns the drag region decides.
  const showTarget = (dragging ?? over) && !disabled;

  const take = (chosen: File[]) => {
    if (!chosen.length || disabled) return;
    onFile?.(chosen[0]);
    onFiles?.(chosen);
  };
  const pick = () => { if (!disabled) input.current?.click(); };
  // Hidden rather than laid over the button: a one-row control has no field
  // label to name an overlaid input, and the button keeps the kit's own
  // ring. Never a keyboard stop, so it takes no focus rule. Cleared after
  // each choice so re-picking the same file reports.
  const picker = <input ref={input} type="file" accept={accept} multiple={multiple} disabled={disabled} hidden tabIndex={-1}
    onClick={event => event.stopPropagation()}
    onChange={event => { take(Array.from(event.currentTarget.files ?? [])); event.currentTarget.value = ''; }} />;

  const drag = {
    onDragOver: (event: DragEvent) => {
      // preventDefault() is how an element says "drop here", so a disabled drop
      // must not call it: the cursor would promise what onDrop then refuses.
      if (disabled || !carriesFiles(event)) return;
      event.preventDefault();
      setOver(true);
    },
    onDragLeave: (event: DragEvent) => {
      if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOver(false);
    },
    onDrop: (event: DragEvent) => {
      if (disabled || !carriesFiles(event)) return;
      event.preventDefault();
      setOver(false);
      take(Array.from(event.dataTransfer.files));
    },
  };

  // The button is the keyboard path. A click on the box is only a pointer shortcut for it,
  // so the button stops its own click from reaching the box and opening the picker twice.
  if (title !== undefined) return <div className={cx('ui-drop', 'ui-drop--area', showTarget && 'is-dragging', disabled && 'is-disabled', className)}
    onClick={pick} {...drag}>
    <EmptyState icon="upload" title={title} sub={note ?? ''}
      actions={<Button variant="primary" size="sm" icon="upload" disabled={disabled}
        onClick={event => { event.stopPropagation(); pick(); }}>{label}</Button>} />
    {picker}
  </div>;

  return <div className={cx('ui-drop', disabled && 'is-disabled', className)} {...drag}>
    {children}
    <div className="ui-drop__row">
      {file
        ? <FileRow file={file} onRemove={onRemove} onRetry={onRetry} disabled={disabled}
          removeLabel={removeLabel} retryLabel={retryLabel} />
        : <>
          <Button size="sm" icon="upload" disabled={disabled}
            onClick={pick}>{label}</Button>
          {note && <p className="ui-drop__note">{note}</p>}
        </>}
      {picker}
    </div>
    {showTarget && <div className="ui-drop__target" aria-hidden="true">{dropLabel}</div>}
  </div>;
}
