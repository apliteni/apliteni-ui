import { Button } from './primitives/Button';
import { Icon } from './primitives/Icon';
import type { FileDropFile, FileDropKind } from './FileDrop';

// A done file's presence is its status, so it shows its size only — no word and
// no check. An uploading file writes its word and percent in the second line,
// beside the track. A refused file keeps its size and says what failed on a line
// of its own, under the name and the actions.
const WORDS: Record<string, string> = {
  uploading: 'Uploading', error: 'Upload failed',
};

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

export function FileRow({ file, onRemove, onRetry, disabled, removeLabel = 'Remove', retryLabel = 'Retry' }: {
  file: FileDropFile;
  onRemove?: () => void;
  onRetry?: () => void;
  disabled?: boolean;
  removeLabel?: string;
  retryLabel?: string;
}) {
  const status = file.status ?? 'uploading';
  const word = status === 'error' ? file.error ?? WORDS.error : file.state ?? WORDS[status];
  const [stem, ext] = splitName(file.name);
  const hasBar = status === 'uploading' && file.progress !== undefined;
  let meta = '';
  if (status === 'error') {
    meta = file.size ?? '';
  } else if (status === 'uploading') {
    meta = file.progress !== undefined
      ? `${word} ${file.progress}%${file.size ? ` of ${file.size}` : ''}`
      : [word, file.size].filter(Boolean).join(' ');
  } else {
    meta = file.size ?? '';
  }
  return <div className={cx('ui-drop__file', status === 'error' && 'ui-drop__file--failed')}>
    <span className="ui-drop__icon" aria-hidden="true"><Icon name={KIND_ICONS[file.kind ?? 'document']} /></span>
    <span className="ui-drop__text">
      <span className="ui-drop__name" title={file.name}>
        <span className="ui-drop__stem">{stem}</span><span className="ui-drop__ext">{ext}</span>
      </span>
      {meta && <span className="ui-drop__meta">{meta}</span>}
    </span>
    {(onRemove || (status === 'error' && onRetry && file.retryable)) && <span className="ui-drop__actions">
      {status === 'error' && onRetry && file.retryable
        && <Button size="sm" icon="refresh" onClick={onRetry} disabled={disabled}>{retryLabel}</Button>}
      {onRemove && <Button variant="ghost" size="sm"
        onClick={onRemove} disabled={disabled}>{removeLabel}</Button>}
    </span>}
    {hasBar && <span className="ui-drop__bar" role="progressbar" aria-label={file.name}
      aria-valuenow={file.progress} aria-valuemin={0} aria-valuemax={100}>
      <span style={{ width: `${file.progress}%` }} />
    </span>}
    {status === 'error' && <span className="ui-drop__error" role="alert">
      <Icon name="alert" /><span>{word}</span>
    </span>}
  </div>;
}
