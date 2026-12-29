import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { FileDrop, type FileDropFile, type FileDropProps } from './FileDrop';
import { Toast, useToast } from './Toast';
import { restoreFile } from './fileChecks';
import { useKitWords } from './KitWords';
import { Card } from './primitives/Card';
import { EmptyState } from './EmptyState';
import { Checkbox } from './Checkbox';
import { DataTable, type Column } from './DataTable';
import { useTableFilters } from '../../stories/_table-filters';

// The card is in each render rather than in a decorator, as #568 put the other
// galleries' cards: react/src/field-ground.test.tsx calls renders, so a surface left
// in a decorator is one no gate reads — and Region's checkbox is a field.
const meta: Meta<typeof FileDrop> = {
  title: 'Components/File drop', component: FileDrop, id: 'react-file-drop',
};
export default meta;

const NOTE = 'PDF or CSV, up to 10 MB';
const STATEMENT: FileDropFile = { name: 'statement-2026-08.pdf', size: '248 KB' };

// Fabricated demo rows, so the drop has the list it feeds above it.
const received = [['statement-2026-07.pdf', '241 KB'], ['statement-2026-06.pdf', '236 KB']];
const Received = () => <>
  {received.map(([name, size]) => <div key={name}
    style={{ display: 'flex', justifyContent: 'space-between', gap: 'var(--space-4)', paddingBlock: 'var(--space-1)' }}>
    <span>{name}</span><span>{size}</span>
  </div>)}
</>;

export const AtRest: StoryObj = {
  render: () => <Card><FileDrop note={NOTE} accept=".pdf,.csv" /></Card>,
};

export const Dragging: StoryObj = {
  render: () => <Card><FileDrop note={NOTE} accept=".pdf,.csv" dropLabel="Drop to upload" dragging /></Card>,
};

export const Uploading: StoryObj = {
  render: () => <Card>
    <FileDrop file={{ ...STATEMENT, status: 'uploading', progress: 40 }} onRemove={() => {}} />
  </Card>,
};

/** A file just handed over, before the consumer has said anything about it. */
export const Starting: StoryObj = {
  render: () => <Card><FileDrop file={STATEMENT} onRemove={() => {}} /></Card>,
};

export const Done: StoryObj = {
  render: () => <Card><FileDrop file={{ ...STATEMENT, status: 'done' }} onRemove={() => {}} /></Card>,
};

export const Failed: StoryObj = {
  render: () => <Card><FileDrop
    file={{ ...STATEMENT, size: '14.2 MB', status: 'error', error: 'Larger than 10 MB' }}
    onRemove={() => {}} /></Card>,
};

/** A name too long for the line: the stem is cut first, and the extension stays. */
const LONG = 'frankfurt-settlement-statement-2026-08-corrected-after-the-audit-final.pdf';

export const UploadingLongName: StoryObj = {
  render: () => <Card>
    <FileDrop file={{ name: LONG, size: '9.6 MB', status: 'uploading', progress: 40 }} onRemove={() => {}} />
  </Card>,
};

/** A refused file's reason takes a line of its own under the name and the actions. */
export const FailedLongName: StoryObj = {
  render: () => <Card><FileDrop
    file={{ name: LONG, size: '14.2 MB', status: 'error', error: 'Larger than 10 MB' }}
    onRemove={() => {}} /></Card>,
};

/** A lost connection is a failure a retry can fix, so the row offers Retry beside Remove. */
export const FailedRetryable: StoryObj = {
  render: () => <Card><FileDrop
    file={{ ...STATEMENT, status: 'error', error: 'Lost connection', retryable: true }}
    onRetry={() => {}} onRemove={() => {}} /></Card>,
};

/** The live row with a file, then the same row while the account cannot receive files. */
export const DisabledWithFile: StoryObj = {
  render: () => <Card>
    <FileDrop file={{ ...STATEMENT, status: 'uploading', progress: 40 }} onRemove={() => {}} />
    <p style={{ marginTop: 'var(--space-5)' }}>While the account cannot receive files:</p>
    <FileDrop file={{ ...STATEMENT, status: 'uploading', progress: 40 }} onRemove={() => {}} disabled />
  </Card>,
};

/** The live row, then the same row while the account cannot receive files. */
export const Disabled: StoryObj = {
  render: () => <Card>
    <FileDrop note={NOTE} accept=".pdf,.csv" />
    <p style={{ marginTop: 'var(--space-5)' }}>While the account cannot receive files:</p>
    <FileDrop note={NOTE} disabled />
  </Card>,
};

/** One panel owns the file, so the target covers that panel and nothing else. */
export const Region: StoryObj = {
  render: function RegionStory() {
    const [dragging, setDragging] = useState(true);
    return <Card>
      <FileDrop note={NOTE} accept=".pdf,.csv" dropLabel="Drop to upload" dragging={dragging}>
        <Received />
      </FileDrop>
      <div style={{ marginTop: 'var(--space-4)' }}>
        <Checkbox label="Show the drop target" checked={dragging}
          onChange={event => setDragging(event.target.checked)} />
      </div>
    </Card>;
  },
};

/** The picker and the states a consumer drives, without a network. */
export const Live: StoryObj = {
  render: function LiveStory() {
    const [file, setFile] = useState<FileDropFile | null>(null);
    return <Card><FileDrop note={NOTE} accept=".pdf,.csv" file={file}
      onFile={chosen => setFile({ name: chosen.name, size: `${Math.round(chosen.size / 1024)} KB`, status: 'done' })}
      onRemove={() => setFile(null)} /></Card>;
  },
};

/** The empty page: nothing is held yet, so the whole first-run block is the target. */
export const Area: StoryObj = {
  render: () => <Card><FileDrop title="Add your first invoices" note="PDF, PNG or JPEG." accept=".pdf,.png,.jpg,.jpeg" multiple /></Card>,
};

export const AreaDragging: StoryObj = {
  render: () => <Card><FileDrop title="Add your first invoices" note="PDF, PNG or JPEG." dropLabel="Drop to upload" dragging /></Card>,
};

// The table page the layer lies over: fabricated statements, so the blurred rows behind the words are a table's.
type Statement = { name: string; received: string; size: string };
const statements: Statement[] = [
  { name: 'statement-2026-08.pdf', received: '2026-08-31', size: '248 KB' },
  { name: 'statement-2026-07.pdf', received: '2026-07-31', size: '241 KB' },
  { name: 'statement-2026-06.pdf', received: '2026-06-30', size: '236 KB' },
  { name: 'statement-2026-05.pdf', received: '2026-05-31', size: '239 KB' },
  { name: 'statement-2026-04.pdf', received: '2026-04-30', size: '232 KB' },
  { name: 'statement-2026-03.pdf', received: '2026-03-31', size: '244 KB' },
];
const statementColumns: Column<Statement>[] = [
  { key: 'name', label: 'Statement' },
  { key: 'received', label: 'Received' },
  { key: 'size', label: 'Size', num: true },
];

/** The layer for a page that takes a file anywhere: the empty page's area, enlarged over a table page. Its ground is slightly transparent and blurred, so the table shows through softly. It is solid where the engine cannot blur or the reader asks for less transparency. A page mounts it only while a file is over the window. */
export const PageDragging: StoryObj = {
  render: function Render() {
    const { bar, shown } = useTableFilters(statements, {
      search: 'Search statements', placeholder: 'Statement', label: 'Statement filters', text: (r) => r.name, facets: [],
    });
    return <>
    <div className="ui-card-stack">
      {bar}
      <Card><DataTable columns={statementColumns} rows={shown} selectable={false} pager={false} empty="No statements match" /></Card>
    </div>
    <div className="ui-drop ui-drop--area ui-drop--page is-dragging" aria-hidden="true">
      <EmptyState icon="upload" title="Drop files to upload" sub="PDF, PNG or JPEG." />
    </div>
  </>;
  },
};

const RECEIPTS = { accept: '.pdf,.png,.jpg,.jpeg', maxSize: 10 * 1024 * 1024, limit: 10, note: 'PDF, PNG or JPEG, up to 10 files of 10 MB each.' };
const receipt = (name: string, size: string, more: Partial<FileDropFile> = {}): FileDropFile => ({
  name, size, status: 'done', kind: /\.(png|jpe?g)$/.test(name) ? 'image' : 'document', ...more,
});
const up = (progress: number): Partial<FileDropFile> => ({ status: 'uploading', progress });
const THREE = [receipt('taxi-airport-2026-11-03.pdf', '240 KB'), receipt('hotel-invoice-lisbon.pdf', '1.2 MB'), receipt('team-dinner.jpg', '3.4 MB')];
const MANY = [...THREE,
  receipt('team-dinner-2026-11-04-corrected-after-the-audit-final.pdf', '4.2 MB', up(90)),
  receipt('train-lisbon-porto.pdf', '310 KB', up(70)),
  receipt('pasted-image-1.png', '800 KB', up(55)),
  receipt('conference-ticket.pdf', '520 KB', up(30)),
  receipt('parking-2026-11-05.jpg', '2.1 MB', up(10)),
];
const FULL = [...MANY.map(file => ({ ...file, status: 'done' as const })),
  receipt('coffee-client-meeting.jpg', '900 KB'), receipt('metro-pass-lisbon.pdf', '120 KB')];
const actions = { onRemove: () => {}, onRetry: () => {}, onCancel: () => {}, onReplace: () => {}, onRemoveAll: () => {} };
const ZONE_WORDS = { idleLabel: <><strong>Drag files here</strong> or paste an image, or</>, dropLabel: 'Drop to add files' };
const onPage = (body: ReactNode) => <div style={{ padding: 'var(--space-10) var(--space-6)' }}>
  <div style={{ maxWidth: 'calc(var(--measure) + var(--space-6) * 2)' }}><Card elevation="flat">{body}</Card></div>
</div>;
const zone = (files: FileDropFile[], more: Partial<FileDropProps> = {}): StoryObj => ({
  parameters: { layout: 'fullscreen' },
  render: () => onPage(<FileDrop {...RECEIPTS} {...actions} {...ZONE_WORDS} files={files} {...more} />),
});

/** A page whose task is to collect several files keeps the dashed zone above its list. */
export const Zone = zone([]);
export const ZoneDragging = zone([], { dragging: true });
/** Only the edge and the words of the zone change while a file is over the list. */
export const ZoneDraggingFilled = zone(THREE, { dragging: true });
export const ZoneUploading = zone([THREE[0], { ...THREE[1], ...up(70) }, { ...THREE[2], ...up(30) }]);
export const ZoneDone = zone(THREE);
export const ZoneError = zone([THREE[0], { ...THREE[1], status: 'error', error: 'Lost connection', retryable: true }, THREE[2]]);
export const ZoneMany = zone(MANY);
export const ZoneLimit = zone(FULL);

/** A ZIP file and a PNG file of 14.2 MB, refused before the upload: no row, an error under the zone. */
export const ZoneRejected: StoryObj = {
  ...zone(THREE.slice(0, 2)),
  play: async ({ canvasElement }) => {
    const files = new DataTransfer();
    files.items.add(new File(['demo'], 'receipts-november.zip', { type: 'application/zip' }));
    files.items.add(new File([new Uint8Array(14.2 * 1024 * 1024)], 'conference-poster-scan.png', { type: 'image/png' }));
    canvasElement.querySelector('.ui-file')!.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: files }));
  },
};

const sizeWords = (bytes: number) => bytes >= 1048576 ? `${(bytes / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
const added = (file: File) => receipt(file.name, sizeWords(file.size), up(0));

function useUploads(start: FileDropFile[]) {
  const [files, setFiles] = useState(start);
  const busy = files.some(file => file.status === 'uploading');
  useEffect(() => {
    if (!busy) return;
    const step = setInterval(() => setFiles(list => list.map(file => file.status !== 'uploading' ? file
      : (file.progress ?? 0) >= 80 ? { ...file, status: 'done' } : { ...file, progress: (file.progress ?? 0) + 20 })), 300);
    return () => clearInterval(step);
  }, [busy]);
  return [files, setFiles] as const;
}

function LiveZone() {
  const toast = useToast();
  const words = useKitWords();
  const [files, setFiles] = useUploads(THREE);
  const latest = useRef(files);
  useEffect(() => { latest.current = files; }, [files]);
  const undo = (gone: FileDropFile, at: number) => {
    const { files: next, refused } = restoreFile(latest.current, gone, at, RECEIPTS.limit);
    if (!refused) return setFiles(next);
    toast({ tone: 'danger', compact: true, title: refused === 'duplicate'
      ? words.fileRefused(gone.name, 'duplicate') : words.filesOverLimit([gone.name], RECEIPTS.limit) });
  };
  const without = (gone: FileDropFile) => files.filter(file => file !== gone);
  return <FileDrop {...RECEIPTS} {...ZONE_WORDS} files={files}
    onFiles={next => setFiles([...files, ...next.map(added)])}
    onCancel={gone => setFiles(without(gone))}
    onRetry={again => setFiles(files.map(file => file === again ? { ...file, ...up(0) } : file))}
    onReplace={(old, next) => setFiles(files.map(file => file === old ? added(next) : file))}
    onRemove={gone => {
      const at = files.indexOf(gone);
      setFiles(without(gone));
      toast({ title: `${gone.name} removed`, compact: true, timer: 8,
        action: { label: 'Undo', onClick: () => undo(gone, at) } });
    }}
    onRemoveAll={() => {
      toast({ title: `${files.length} files removed`, compact: true });
      setFiles([]);
    }} />;
}

/** Drop, choose or paste files, then Cancel, Replace, Remove with its Undo, and Remove all with its question. Each upload is a timer and sends nothing. */
export const ZoneLive: StoryObj = {
  parameters: { layout: 'fullscreen' },
  render: () => <Toast>{onPage(<LiveZone />)}</Toast>,
};

