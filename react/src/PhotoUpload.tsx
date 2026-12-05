import { useEffect, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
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
  onChange?: (file: File | null) => void;
};

const DEFAULT_LIMIT = 10 * 1024 * 1024;
const acceptsImage = (file: File) => /^image\/(png|jpeg|webp)$/.test(file.type);
const errorFor = (state: PhotoUploadState) => state === 'wrong-type' ? 'Choose a PNG, JPG or WebP image.'
  : state === 'too-large' ? 'holiday-raw.png is larger than 10 MB.' : undefined;
const photoStateFor = (file: File, maxBytes: number): PhotoUploadState | undefined => {
  if (!acceptsImage(file)) return 'wrong-type';
  if (file.size > maxBytes) return 'too-large';
};

type PhotoControlProps = { shown: PhotoUploadState; preview?: string; coarse: boolean; error?: string; onPick: () => void; onDrop: (event: DragEvent<HTMLButtonElement>) => void };
type PhotoStatusProps = Pick<PhotoControlProps, 'shown' | 'coarse' | 'error'> & { saved: boolean };
function PhotoStatus({ shown, coarse, error, saved }: PhotoStatusProps) {
  const layer = !error && shown !== 'failed' && shown !== 'uploading';
  return <>
    {shown === 'uploading' && <span className="rx-photo-upload__progress" aria-label="Uploading photo, 45%" role="progressbar" aria-valuenow={45} />}
    {error && <span className="rx-photo-upload__error" role="alert"><Icon name="circleAlert" /></span>}
    {layer && <span className="rx-photo-upload__layer" aria-hidden="true"><Icon name="arrowUp" />{saved ? 'Change' : 'Upload'}</span>}
    {coarse && shown === 'empty' && <span className="rx-photo-upload__badge" aria-hidden="true"><Icon name="arrowUp" /></span>}
    {saved && <span className="rx-photo-upload__badge" aria-hidden="true"><Icon name="pencil" /></span>}
  </>;
}
function PhotoControl({ shown, preview, coarse, error, onPick, onDrop }: PhotoControlProps) {
  const saved = shown === 'saved';
  const photo = saved || shown === 'uploading' || shown === 'failed';
  const name = saved ? 'Change photo' : error ?? (shown === 'failed' ? 'Upload failed. Retry.' : 'Upload photo');
  return <button className="rx-photo-upload__control" type="button" aria-label={name} disabled={shown === 'uploading'} onClick={onPick}
    onDragOver={event => event.preventDefault()} onDrop={onDrop}>
    {photo ? <img src={preview} alt="" /> : <span className="rx-photo-upload__user"><Icon name="user" /></span>}
    <PhotoStatus shown={shown} coarse={coarse} error={error} saved={saved} />
  </button>;
}

/** An upload control for one square image. It owns only its display state. */
export function PhotoUpload({ label = 'Photo', src, state, maxBytes = DEFAULT_LIMIT, onChange }: PhotoUploadProps) {
  const input = useRef<HTMLInputElement>(null);
  const [localState, setLocalState] = useState<PhotoUploadState>(src ? 'saved' : 'empty');
  const [preview, setPreview] = useState(src);
  const [cropOpen, setCropOpen] = useState(false);
  const [coarse, setCoarse] = useState(false);
  const shown = state ?? localState;
  useEffect(() => {
    const query = globalThis.matchMedia?.('(hover: none) and (pointer: coarse)');
    const update = () => setCoarse(Boolean(query?.matches));
    update(); query?.addEventListener('change', update);
    return () => query?.removeEventListener('change', update);
  }, []);
  const choose = (file?: File) => {
    if (!file) return;
    const rejected = photoStateFor(file, maxBytes);
    if (rejected) { setLocalState(rejected); return; }
    setPreview(URL.createObjectURL(file)); setCropOpen(true); setLocalState('uploading'); onChange?.(file);
  };
  const onInput = (event: ChangeEvent<HTMLInputElement>) => { choose(event.currentTarget.files?.[0]); event.currentTarget.value = ''; };
  const onDrop = (event: DragEvent<HTMLButtonElement>) => { event.preventDefault(); choose(event.dataTransfer.files[0]); };
  const error = errorFor(shown);
  const saved = shown === 'saved';
  const failed = shown === 'failed';
  return <div className="rx-photo-upload" data-state={shown}>
    <span className="rx-photo-upload__label">{label}</span>
    <div className="rx-photo-upload__slot">
      <PhotoControl shown={shown} preview={preview} coarse={coarse} error={error} onPick={() => input.current?.click()} onDrop={onDrop} />
      {saved && <Button variant="ghost-danger" size="xs" icon="x" iconOnly aria-label="Remove photo" title="Remove photo"
        onClick={() => { setPreview(undefined); setLocalState('empty'); onChange?.(null); }} />}
    </div>
    {failed && <Button size="sm" icon="refresh" onClick={() => input.current?.click()}>Retry</Button>}
    {error && <span className="rx-photo-upload__message">{error}</span>}
    <input ref={input} className="ui-sr" type="file" aria-label="Choose a photo" accept="image/png,image/jpeg,image/webp" tabIndex={-1} onChange={onInput} />
    <Modal open={cropOpen} title="Crop photo" onClose={() => setCropOpen(false)} footer={<><Button variant="ghost" onClick={() => setCropOpen(false)}>Cancel</Button><Button variant="primary" onClick={() => { setCropOpen(false); setLocalState('saved'); }}>Save photo</Button></>}>
      <p>Drag the photo to move it. To use another photo, choose a file.</p>
      {preview && <img className="rx-photo-upload__crop" src={preview} alt="" />}
    </Modal>
  </div>;
}
