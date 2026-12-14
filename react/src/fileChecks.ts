import type { FileDropFile } from './FileDropFile';

export type FileFault = 'type' | 'size' | 'duplicate';

export type FileLimits = {
  accept?: string;
  maxSize?: number;
  limit?: number;
};

export type SortedFiles = {
  accepted: File[];
  refused: { name: string; fault: FileFault }[];
  over: string[];
};

const extension = (name: string) => {
  const cut = name.lastIndexOf('.');
  return cut > 0 ? name.slice(cut).toLowerCase() : '';
};

const accepts = (accept: string | undefined, file: File) => {
  const patterns = (accept ?? '').split(',').map(pattern => pattern.trim().toLowerCase()).filter(Boolean);
  if (!patterns.length) return true;
  const type = file.type.toLowerCase();
  return patterns.some(pattern => pattern.startsWith('.') ? extension(file.name) === pattern
    : pattern.endsWith('/*') ? type.startsWith(pattern.slice(0, -1)) : type === pattern);
};

const faultOf = (file: File, limits: FileLimits, names: Set<string>): FileFault | undefined => {
  if (!accepts(limits.accept, file)) return 'type';
  if (limits.maxSize !== undefined && file.size > limits.maxSize) return 'size';
  if (names.has(file.name)) return 'duplicate';
  return undefined;
};

export function sortFiles(chosen: File[], held: FileDropFile[], limits: FileLimits, replacing?: FileDropFile): SortedFiles {
  const names = new Set(held.filter(file => file !== replacing).map(file => file.name));
  const room = replacing || limits.limit === undefined ? Infinity : limits.limit - held.length;
  const sorted: SortedFiles = { accepted: [], refused: [], over: [] };
  for (const file of chosen) {
    const fault = faultOf(file, limits, names);
    if (fault) sorted.refused.push({ name: file.name, fault });
    else if (sorted.accepted.length >= room) sorted.over.push(file.name);
    else {
      sorted.accepted.push(file);
      names.add(file.name);
    }
  }
  return sorted;
}

export type RestoredFiles = { files: FileDropFile[]; refused?: 'duplicate' | 'limit' };

export function restoreFile(held: FileDropFile[], file: FileDropFile, at: number, limit?: number): RestoredFiles {
  if (held.some(other => other.name === file.name)) return { files: held, refused: 'duplicate' };
  if (limit !== undefined && held.length >= limit) return { files: held, refused: 'limit' };
  return { files: [...held.slice(0, at), file, ...held.slice(at)] };
}

const PASTED = /^pasted-image-(\d+)\.png$/;

export function namePasted(files: File[], held: FileDropFile[]): File[] {
  let last = Math.max(0, ...held.map(file => Number(PASTED.exec(file.name)?.[1] ?? 0)));
  return files.map(file => file.type.startsWith('image/') && (!file.name || file.name === 'image.png')
    ? new File([file], `pasted-image-${++last}.png`, { type: file.type })
    : file);
}
