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

type RowActionsProps = { retry: boolean; onRemove?: () => void; onRetry?: () => void; disabled?: boolean; removeLabel: string; retryLabel: string };
function RowActions({ retry, onRemove, onRetry, disabled, removeLabel, retryLabel }: RowActionsProps) {
  if (!onRemove && !retry) return null;
  return <span className="ui-drop__actions">
    {retry && <Button size="sm" icon="refresh" onClick={onRetry} disabled={disabled}>{retryLabel}</Button>}
    {onRemove && <Button variant="ghost" size="sm"
      onClick={onRemove} disabled={disabled}>{removeLabel}</Button>}
  </span>;
}

export function FileRow({ file, onRemove, onRetry, disabled, removeLabel, retryLabel }: {
  file: FileDropFile;
  onRemove?: () => void;
  onRetry?: () => void;
  disabled?: boolean;
  removeLabel?: string;
  retryLabel?: string;
}) {
  const words = useKitWords({ remove: removeLabel, retry: retryLabel });
  const status = file.status ?? 'uploading';
  const word = status === 'error' ? file.error ?? words.uploadFailed : file.state ?? (status === 'uploading' ? words.uploading : undefined);
  const [stem, ext] = splitName(file.name);
  const hasBar = status === 'uploading' && file.progress !== undefined;
  const meta = metaText(file, word, words);
  const retry = status === 'error' && Boolean(onRetry && file.retryable);
  return <div className={cx('ui-drop__file', status === 'error' && 'ui-drop__file--failed')}>
    <span className="ui-drop__icon" aria-hidden="true"><Icon name={KIND_ICONS[file.kind ?? 'document']} /></span>
    <span className="ui-drop__text">
      <span className="ui-drop__name" title={file.name}>
        <span className="ui-drop__stem">{stem}</span><span className="ui-drop__ext">{ext}</span>
      </span>
      {meta && <span className="ui-drop__meta">{meta}</span>}
    </span>
    <RowActions retry={retry} onRemove={onRemove} onRetry={onRetry} disabled={disabled} removeLabel={words.remove} retryLabel={words.retry} />
    {hasBar && <span className="ui-drop__bar" role="progressbar" aria-label={file.name}
      aria-valuenow={file.progress} aria-valuemin={0} aria-valuemax={100}>
      <span style={{ width: `${file.progress}%` }} />
    </span>}
    {status === 'error' && <span className="ui-drop__error" role="alert">
      <Icon name="alert" /><span>{word}</span>
    </span>}
  </div>;
}
