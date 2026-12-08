import { useRef, type KeyboardEvent, type PointerEvent, type RefObject } from 'react';

/** The photo's place in the crop stage: the zoom, and its move in px from the centre. */
export type CropView = { zoom: number; x: number; y: number };
type Box = { width: number; height: number; nw: number; nh: number };

/** The circle's radius as a share of the stage width: the mask's 168.75 of 600. */
const RADIUS = 168.75 / 600;
const OUTPUT_MAX = 1024;
const MOVE_STEP = 10;
export const START: CropView = { zoom: 1, x: 0, y: 0 };

const boxOf = (img: HTMLImageElement | null, stage: HTMLElement | null): Box | undefined => {
  const box = { width: stage?.clientWidth ?? 0, height: stage?.clientHeight ?? 0, nw: img?.naturalWidth ?? 0, nh: img?.naturalHeight ?? 0 };
  return box.width && box.height && box.nw && box.nh ? box : undefined;
};
/** The px of the image that one stage px shows: the cover fit times the zoom. */
const scaleOf = (view: CropView, box: Box) => Math.max(box.width / box.nw, box.height / box.nh) * view.zoom;

/** Keeps the circle on the photo: a move stops where the photo's edge meets the circle. */
export function clampView(view: CropView, box?: Box): CropView {
  if (!box) return view;
  const scale = scaleOf(view, box);
  const r = RADIUS * box.width;
  const limit = (value: number, half: number) => Math.max(-half, Math.min(half, value));
  return { ...view, x: limit(view.x, Math.max(0, box.nw * scale / 2 - r)), y: limit(view.y, Math.max(0, box.nh * scale / 2 - r)) };
}

/** Clamps a view against the laid-out stage and image. */
export const fitView = (view: CropView, img: HTMLImageElement | null, stage: HTMLElement | null) => clampView(view, boxOf(img, stage));

/** The square of the image, in image px, that the circle shows. */
export function cropRect(view: CropView, box: Box) {
  const scale = scaleOf(view, box);
  const r = RADIUS * box.width;
  return { x: box.nw / 2 + (-r - view.x) / scale, y: box.nh / 2 + (-r - view.y) / scale, size: 2 * r / scale };
}

/** Draws the circle's square into a new file. Without a laid-out image it keeps the chosen file. */
export async function cropToFile(file: File, img: HTMLImageElement | null, stage: HTMLElement | null, view: CropView): Promise<File> {
  const box = boxOf(img, stage);
  if (!box || !img) return file;
  const rect = cropRect(clampView(view, box), box);
  const side = Math.round(Math.min(rect.size, OUTPUT_MAX));
  const canvas = document.createElement('canvas');
  canvas.width = side; canvas.height = side;
  const context = canvas.getContext('2d');
  if (!context) return file;
  context.drawImage(img, rect.x, rect.y, rect.size, rect.size, 0, 0, side, side);
  const blob = await new Promise<Blob | null>(done => canvas.toBlob(done, file.type, 0.92));
  return blob ? new File([blob], file.name, { type: blob.type }) : file;
}

const KEY_MOVES: Record<string, [number, number]> = {
  ArrowLeft: [-MOVE_STEP, 0], ArrowRight: [MOVE_STEP, 0], ArrowUp: [0, -MOVE_STEP], ArrowDown: [0, MOVE_STEP],
};

type StageProps = { url?: string; view: CropView; onView: (view: CropView) => void; imgRef: RefObject<HTMLImageElement | null>; stageRef: RefObject<HTMLDivElement | null> };

/** The crop stage: a drag moves the photo, a click centres the circle on that spot, and the arrow keys move it. */
export function CropStage({ url, view, onView, imgRef, stageRef }: StageProps) {
  const drag = useRef<{ id: number; x: number; y: number; from: CropView; moved: boolean }>(undefined);
  const set = (next: CropView) => onView(fitView(next, imgRef.current, stageRef.current));
  const down = (event: PointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture?.(event.pointerId);
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, from: view, moved: false };
  };
  const move = (event: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== event.pointerId) return;
    const dx = event.clientX - d.x, dy = event.clientY - d.y;
    if (!d.moved && Math.hypot(dx, dy) < 4) return;
    d.moved = true;
    set({ ...d.from, x: d.from.x + dx, y: d.from.y + dy });
  };
  const up = (event: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    drag.current = undefined;
    if (!d || d.moved) return;
    const r = event.currentTarget.getBoundingClientRect();
    set({ ...view, x: view.x - (event.clientX - r.left - r.width / 2), y: view.y - (event.clientY - r.top - r.height / 2) });
  };
  const key = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = KEY_MOVES[event.key];
    if (!step) return;
    event.preventDefault();
    set({ ...view, x: view.x + step[0], y: view.y + step[1] });
  };
  return <div ref={stageRef} className="rx-photo-upload__stage ui-focusable" tabIndex={0} role="group" aria-label="Photo position"
    onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { drag.current = undefined; }} onKeyDown={key}>
    {url && <img ref={imgRef} className="rx-photo-upload__crop" src={url} alt="" draggable={false}
      style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.zoom})` }} />}
    <svg className="rx-photo-upload__mask" width="100%" height="100%" viewBox="0 0 600 450" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <path fillRule="evenodd" fill="var(--scrim)" d="M0 0H600V450H0Z M131.25 225 a168.75 168.75 0 1 0 337.5 0 a168.75 168.75 0 1 0 -337.5 0Z" />
      <circle cx="300" cy="225" r="168.75" fill="none" stroke="var(--strong)" strokeWidth="3" />
    </svg>
  </div>;
}
