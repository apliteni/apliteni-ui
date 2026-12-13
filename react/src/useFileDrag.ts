import { useState, type DragEvent } from 'react';

const carriesFiles = (event: DragEvent) => Array.from(event.dataTransfer.types).includes('Files');

export const withFile = <T,>(handler: ((file: T) => void) | undefined, file: T) => handler && (() => handler(file));

export function useFileDrag(closed: boolean | undefined, take: (files: File[]) => void) {
  const [over, setOver] = useState(false);
  const handlers = {
    onDragOver: (event: DragEvent) => {
      // Why: preventDefault() is how an element says "drop here", so a closed drop must not promise a drop it then refuses.
      if (closed || !carriesFiles(event)) return;
      event.preventDefault();
      setOver(true);
    },
    onDragLeave: (event: DragEvent) => {
      if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOver(false);
    },
    onDrop: (event: DragEvent) => {
      if (closed || !carriesFiles(event)) return;
      event.preventDefault();
      setOver(false);
      take(Array.from(event.dataTransfer.files));
    },
  };
  return { over, handlers };
}
