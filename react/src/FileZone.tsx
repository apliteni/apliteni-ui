import type { HTMLAttributes, ReactNode } from 'react';
import { Icon } from './primitives/Icon';
import { useKitWords } from './KitWords';
import type { FileDropFile } from './FileDropFile';
import './Field.css';

type FileZoneProps = { compact?: boolean; full?: boolean; disabled?: boolean; input?: ReactNode };

export function FileZone({ compact, full, disabled, input }: FileZoneProps) {
  const words = useKitWords();
  return <span className={full ? 'ui-file__zone ui-file__zone--full' : 'ui-file__zone'}>
    <span className="ui-file__glyph"><Icon name="upload" /></span>
    <span className="ui-file__words" aria-hidden={full || undefined}>
      <span className="ui-file__idle">
        <strong>{compact ? words.dragFile : words.dragFiles}</strong>
        {' '}{compact ? words.orFile : words.orFiles}
      </span>
      <strong className="ui-file__drop">{compact ? words.dropFile : words.dropFiles}</strong>
    </span>
    <span className="ui-file__choose">
      <span className="ui-btn ui-btn--secondary" aria-hidden="true" aria-disabled={disabled || undefined}>{compact ? words.chooseFile : words.chooseFiles}</span>
      {!full && input}
    </span>
    {full && <span className="ui-file__limit"><span><strong>{words.limitReached}</strong> {words.removeToAdd}</span></span>}
  </span>;
}

type FileListProps = {
  files: FileDropFile[];
  count?: string;
  action?: ReactNode;
  list?: HTMLAttributes<HTMLUListElement>;
  rowClassName?: string;
  row: (file: FileDropFile) => ReactNode;
};

export function FileList({ files, count, action, list, rowClassName, row }: FileListProps) {
  return <>
    {count !== undefined && <div className="ui-file__head">
      <span className="ui-file__count">{count}</span>
      {action}
    </div>}
    <ul className="ui-file__rows" {...list}>
      {files.map((file, i) => <li key={i} className={rowClassName}>{row(file)}</li>)}
    </ul>
  </>;
}
