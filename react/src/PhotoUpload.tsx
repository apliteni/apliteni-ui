import { useRef, useState, type ChangeEvent, type DragEvent, type KeyboardEvent } from 'react';
import { Button } from './primitives/Button';
import { Icon } from './primitives/Icon';
import { Modal } from './Modal';
import './PhotoUpload.css';

export type PhotoUploadState = 'empty' | 'uploading' | 'failed' | 'wrong-type' | 'too-large' | 'saved';

export type PhotoUploadProps = {
  label?: string;
  src?: string;
  state?: PhotoUploadState;
  maxBytes?: number;
  /** The name of the refused file, for a `state` that the app sets. A file that the person chooses names itself. */
  fileName?: string;
  /** The upload's progress from 0 to 100. Without it, the uploading state reports no value. */
  progress?: number;
  onChange?: (file: File | null) => void;
};

const DEFAULT_LIMIT = 10 * 1024 * 1024;
const acceptsImage = (file: File) => /^image\/(png|jpeg|webp)$/.test(file.type);
const sizeText = (bytes: number) => bytes >= 1024 * 1024 ? `${+(bytes / 1024 / 1024).toFixed(1)} MB`
  : bytes >= 1024 ? `${+(bytes / 1024).toFixed(1)} KB` : `${bytes} B`;
const errorFor = (state: PhotoUploadState, maxBytes: number, fileName = 'The file') => state === 'wrong-type' ? `${fileName} is not a PNG, JPG or WebP image. Choose another photo.`
  : state === 'too-large' ? `${fileName} is larger than ${sizeText(maxBytes)}. Choose another photo.` : undefined;
const photoStateFor = (file: File, maxBytes: number): PhotoUploadState | undefined => {
  if (!acceptsImage(file)) return 'wrong-type';
  if (file.size > maxBytes) return 'too-large';
};

type PhotoControlProps = { shown: PhotoUploadState; preview?: string; error?: string; progress?: number; onPick: () => void; onDrop: (event: DragEvent<HTMLButtonElement>) => void };
type PhotoStatusProps = Pick<PhotoControlProps, 'shown' | 'error' | 'progress'> & { saved: boolean };
function PhotoStatus({ shown, error, progress, saved }: PhotoStatusProps) {
  const failed = shown === 'failed';
  const layer = !error && !failed && shown !== 'uploading';
  return <>
    {shown === 'uploading' && <span className="rx-photo-upload__progress" aria-label="Uploading photo" role="progressbar"
      aria-valuemin={progress === undefined ? undefined : 0} aria-valuemax={progress === undefined ? undefined : 100} aria-valuenow={progress} />}
    {layer && <span className="rx-photo-upload__layer" aria-hidden="true"><Icon name="arrowUp" />{saved ? 'Change' : 'Upload'}</span>}
    {failed && <span className="rx-photo-upload__badge" aria-hidden="true"><Icon name="refresh" /></span>}
    {error && <span className="rx-photo-upload__badge" aria-hidden="true"><Icon name="alert" /></span>}
  </>;
}
function PhotoControl({ shown, preview, error, progress, onPick, onDrop }: PhotoControlProps) {
  const saved = shown === 'saved';
  const photo = saved || shown === 'uploading' || shown === 'failed';
  const name = saved ? 'Change photo' : error ?? (shown === 'failed' ? 'Upload failed. Retry.' : 'Upload photo');
  return <button className="rx-photo-upload__control" type="button" aria-label={name} disabled={shown === 'uploading'} onClick={onPick}
    onDragOver={event => event.preventDefault()} onDrop={onDrop}>
    {photo ? <img src={preview} alt="" /> : <span className="rx-photo-upload__user"><Icon name="user" /></span>}
    <PhotoStatus shown={shown} error={error} progress={progress} saved={saved} />
  </button>;
}

/** An upload control for one square image. It owns only its display state. */
export function PhotoUpload({ label = 'Photo', src, state, maxBytes = DEFAULT_LIMIT, fileName, progress, onChange }: PhotoUploadProps) {
  const input = useRef<HTMLInputElement>(null);
  const [localState, setLocalState] = useState<PhotoUploadState>(src ? 'saved' : 'empty');
  const [refused, setRefused] = useState<string>();
  const [preview, setPreview] = useState(src);
  const [cropOpen, setCropOpen] = useState(false);
  const [cropFile, setCropFile] = useState<File>();
  const [cropUrl, setCropUrl] = useState<string>();
  const [zoom, setZoom] = useState(1);
  const shown = state ?? localState;
  const choose = (file?: File) => {
    if (!file) return;
    const rejected = photoStateFor(file, maxBytes);
    if (rejected) { setRefused(file.name); setLocalState(rejected); return; }
    setCropFile(file); setCropUrl(URL.createObjectURL(file)); setZoom(1); setCropOpen(true);
  };
  const closeCrop = () => {
    setCropOpen(false);
    if (cropUrl) URL.revokeObjectURL(cropUrl);
    setCropFile(undefined); setCropUrl(undefined);
  };
  const saveCrop = () => {
    if (cropFile) onChange?.(cropFile);
    if (cropUrl) setPreview(cropUrl);
    setLocalState('saved');
    setCropOpen(false); setCropFile(undefined); setCropUrl(undefined);
  };
  const zoomByKey = (event: KeyboardEvent<HTMLInputElement>) => {
    const step = event.key === 'ArrowRight' || event.key === 'ArrowUp' ? 0.1 : event.key === 'ArrowLeft' || event.key === 'ArrowDown' ? -0.1 : 0;
    if (!step) return;
    event.preventDefault();
    setZoom(z => Math.min(3, Math.max(1, Math.round((z + step) * 10) / 10)));
  };
  const onInput = (event: ChangeEvent<HTMLInputElement>) => { choose(event.currentTarget.files?.[0]); event.currentTarget.value = ''; };
  const onDrop = (event: DragEvent<HTMLButtonElement>) => { event.preventDefault(); choose(event.dataTransfer.files[0]); };
  const error = errorFor(shown, maxBytes, fileName ?? refused);
  const saved = shown === 'saved';
  return <div className="rx-photo-upload" data-state={shown}>
    <span className="ui-field__label">{label}</span>
    <div className="rx-photo-upload__slot">
      <PhotoControl shown={shown} preview={preview} error={error} progress={progress} onPick={() => input.current?.click()} onDrop={onDrop} />
      {saved && <Button variant="ghost-danger" size="xs" icon="x" iconOnly aria-label="Clear photo" title="Clear photo"
        onClick={() => { setPreview(undefined); setLocalState('empty'); onChange?.(null); }} />}
    </div>
    {error && <span className="rx-photo-upload__message" role="alert">{error}</span>}
    <input ref={input} className="ui-sr" type="file" aria-label="Choose a photo" accept="image/png,image/jpeg,image/webp" tabIndex={-1} onChange={onInput} />
    <Modal open={cropOpen} title="Crop photo" onClose={closeCrop} footer={<><Button variant="ghost" onClick={closeCrop}>Cancel</Button><Button variant="primary" onClick={saveCrop}>Save photo</Button></>}>
      <p>Drag the photo to move it. To use another photo, choose a file.</p>
      <div className="rx-photo-upload__stage">
        {cropUrl && <img className="rx-photo-upload__crop" src={cropUrl} alt="" style={{ transform: `scale(${zoom})` }} />}
        <svg className="rx-photo-upload__mask" width="100%" height="100%" viewBox="0 0 600 450" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <path fillRule="evenodd" fill="var(--scrim)" d="M0 0H600V450H0Z M131.25 225 a168.75 168.75 0 1 0 337.5 0 a168.75 168.75 0 1 0 -337.5 0Z" />
          <circle cx="300" cy="225" r="168.75" fill="none" stroke="var(--strong)" strokeWidth="3" />
        </svg>
      </div>
      <label className="rx-photo-upload__zoom">
        <span>Zoom: <span>{zoom.toFixed(1)}×</span></span>
        <input type="range" min="1" max="3" step="0.1" value={zoom} onChange={event => setZoom(Number(event.currentTarget.value))} onKeyDown={zoomByKey} />
      </label>
    </Modal>
  </div>;
}
