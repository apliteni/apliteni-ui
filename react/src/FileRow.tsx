import { Component, createRef, useId, type ReactNode } from 'react';
import { Button } from './primitives/Button';
import { Icon } from './primitives/Icon';
import type { FileDropFile, FileDropKind } from './FileDropFile';
import { useKitWords, type KitWords } from './KitWords';

// A done file's presence is its status, so it shows its size only — no word and
// no check. An uploading file writes its word and percent in the second line,
// beside the track. A refused file keeps its size and says what failed on a line
// of its own, under the name and the actions.

const KIND_ICONS: Record<FileDropKind, string> = {
  document: 'doc', sheet: 'sheet', image: 'image', archive: 'archive', video: 'video', audio: 'audio',
};

/** The stem gives way and the extension never does: a row cut to
 *  `frankfurt-settlement-state…` has stopped saying what it is holding. */
const splitName = (name: string) => {
  const cut = name.lastIndexOf('.');
  return cut > 0 ? [name.slice(0, cut), name.slice(cut)] : [name, ''];
};

const cx = (...a: (string | false | undefined)[]) => a.filter(Boolean).join(' ');

/** The second line: an uploading file's word and percent, or any other file's size. */
const metaText = (file: FileDropFile, word: string | undefined, words: KitWords) => {
  if ((file.status ?? 'uploading') !== 'uploading') return file.size ?? '';
  if (file.progress === undefined) return [word, file.size].filter(Boolean).join(' ');
  return words.uploadProgress(word ?? '', file.progress, file.size);
};

export type FileRowActions = {
  onRemove?: () => void;
  onRetry?: () => void;
  onCancel?: () => void;
  onReplace?: () => void;
  disabled?: boolean;
  focusAfterAction?: boolean;
};

type RowActionsProps = FileRowActions & { status: string; retryable?: boolean; words: KitWords; nameId: string };
function RowActions({ status, retryable, onRemove, onRetry, onCancel, onReplace, disabled, words, nameId }: RowActionsProps) {
  const cancel = status === 'uploading' && onCancel;
  const retry = status === 'error' && retryable && onRetry;
  const replace = status === 'done' && onReplace;
  const remove = !cancel && onRemove;
  if (!cancel && !retry && !replace && !remove) return null;
  return <span className="ui-drop__actions">
    {cancel && <Button variant="ghost" size="sm" onClick={cancel} disabled={disabled} aria-describedby={nameId}>{words.cancel}</Button>}
    {retry && <Button size="sm" icon="refresh" onClick={retry} disabled={disabled} aria-describedby={nameId}>{words.retry}</Button>}
    {replace && <Button variant="ghost" size="sm" onClick={replace} disabled={disabled} aria-describedby={nameId}>{words.replace}</Button>}
    {remove && <Button variant="ghost-danger" size="sm" onClick={remove} disabled={disabled} aria-describedby={nameId}>{words.remove}</Button>}
  </span>;
}

class RowFocus extends Component<{ className: string; children: ReactNode; focusAfterAction?: boolean }> {
  row = createRef<HTMLDivElement>();
  getSnapshotBeforeUpdate() {
    return Boolean(this.row.current?.contains(document.activeElement));
  }
  componentDidUpdate(_props: unknown, _state: unknown, held: boolean) {
    const lost = !document.activeElement || document.activeElement === document.body;
    if (held && lost && this.props.focusAfterAction) this.row.current?.querySelector('button')?.focus();
  }
  render() {
    return <div ref={this.row} className={this.props.className}>{this.props.children}</div>;
  }
}

export function FileRow({ file, removeLabel, retryLabel, ...actions }: FileRowActions & {
  file: FileDropFile;
  removeLabel?: string;
  retryLabel?: string;
}) {
  const words = useKitWords({ remove: removeLabel, retry: retryLabel });
  const nameId = useId();
  const status = file.status ?? 'uploading';
  const word = status === 'error' ? file.error ?? words.uploadFailed : file.state ?? (status === 'uploading' ? words.uploading : undefined);
  const [stem, ext] = splitName(file.name);
  const hasBar = status === 'uploading' && file.progress !== undefined;
  const meta = metaText(file, word, words);
  return <RowFocus className={cx('ui-drop__file', status === 'error' && 'ui-drop__file--failed')} focusAfterAction={actions.focusAfterAction}>
    <span className="ui-drop__icon" aria-hidden="true"><Icon name={KIND_ICONS[file.kind ?? 'document']} /></span>
    <span className="ui-drop__text">
      <span className="ui-drop__name" id={nameId} title={file.name}>
        <span className="ui-drop__stem">{stem}</span><span className="ui-drop__ext">{ext}</span>
      </span>
      {meta && <span className="ui-drop__meta">{meta}</span>}
    </span>
    <RowActions {...actions} status={status} retryable={file.retryable} words={words} nameId={nameId} />
    {hasBar && <span className="ui-drop__bar" role="progressbar" aria-label={file.name}
      aria-valuenow={file.progress} aria-valuemin={0} aria-valuemax={100}>
      <span style={{ width: `${file.progress}%` }} />
    </span>}
    {status === 'error' && <span className="ui-drop__error" role="alert">
      <Icon name="alert" /><span>{word}</span>
    </span>}
  </RowFocus>;
}
