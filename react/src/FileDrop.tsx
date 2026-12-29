import { useRef, type ReactNode } from 'react';
import '../../src/styles/file-drop.css';
import { Button } from './primitives/Button';
import { EmptyState } from './EmptyState';
import { FileRow } from './FileRow';
import type { FileDropFile } from './FileDropFile';
import { FileDropZone } from './FileDropZone';
import { useFileDrag, withFile } from './useFileDrag';

export type { FileDropStatus, FileDropKind, FileDropFile } from './FileDropFile';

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
  /** The words on the drop target, and the drop line of the file list's zone. */
  dropLabel?: string;
  /** The file list zone's invitation at rest, such as "Drag files here, or paste an image, or". */
  idleLabel?: ReactNode;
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
  onRemove?: (file: FileDropFile) => void;
  onRetry?: (file: FileDropFile) => void;
  files?: FileDropFile[];
  limit?: number;
  maxSize?: number;
  onCancel?: (file: FileDropFile) => void;
  onReplace?: (file: FileDropFile, next: File) => void;
  onRemoveAll?: () => void;
  /** What the region accepts the file for; the target covers it while dragging. */
  children?: ReactNode;
  className?: string;
  focusAfterAction?: boolean;
};

const cx = (...a: (string | false | undefined)[]) => a.filter(Boolean).join(' ');

export function FileDrop(props: FileDropProps) {
  const {
    label = 'Upload', note, title, multiple, accept, dropLabel,
    removeLabel, retryLabel,
    file, files, dragging, disabled, onFile, onFiles, onRemove, onRetry, children, className, focusAfterAction = false,
  } = props;
  const input = useRef<HTMLInputElement>(null);
  const take = (chosen: File[]) => {
    if (!chosen.length || disabled) return;
    onFile?.(chosen[0]);
    onFiles?.(chosen);
  };
  const { over, handlers: drag } = useFileDrag(disabled, take);
  // An explicit `dragging` wins, so a parent that owns the drag region decides.
  const showTarget = (dragging ?? over) && !disabled;
  if (files) return <FileDropZone {...props} files={files} />;
  const pick = () => { if (!disabled) input.current?.click(); };
  // Hidden rather than laid over the button: a one-row control has no field
  // label to name an overlaid input, and the button keeps the kit's own
  // ring. Never a keyboard stop, so it takes no focus rule. Cleared after
  // each choice so re-picking the same file reports.
  const picker = <input ref={input} type="file" accept={accept} multiple={multiple} disabled={disabled} hidden tabIndex={-1}
    onClick={event => event.stopPropagation()}
    onChange={event => { take(Array.from(event.currentTarget.files ?? [])); event.currentTarget.value = ''; }} />;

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
        ? <FileRow file={file} onRemove={withFile(onRemove, file)} onRetry={withFile(onRetry, file)} disabled={disabled}
          removeLabel={removeLabel} retryLabel={retryLabel} focusAfterAction={focusAfterAction} />
        : <>
          <Button size="sm" icon="upload" disabled={disabled}
            onClick={pick}>{label}</Button>
          {note && <p className="ui-drop__note">{note}</p>}
        </>}
      {picker}
    </div>
    {showTarget && dropLabel && <div className="ui-drop__target" aria-hidden="true">{dropLabel}</div>}
  </div>;
}
