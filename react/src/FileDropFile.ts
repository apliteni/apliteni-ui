// The file types that FileDrop, FileField and their shared row read. They live apart from
// FileDrop, so the row does not import the component that renders it.
export type FileDropStatus = 'uploading' | 'done' | 'error';

/** The file kind, drawn as a type tile so a list of rows tells kinds apart. */
export type FileDropKind = 'document' | 'sheet' | 'image' | 'archive' | 'video' | 'audio';

/** The file the consumer is uploading. */
export type FileDropFile = {
  name: string;
  /** Already written for a reader; the kit picks no unit. */
  size?: string;
  /** Left out, the file is uploading: the kit never reports a success nobody claimed. */
  status?: FileDropStatus;
  /** 0 to 100. Left out, the word stands without a bar. */
  progress?: number;
  /** What this file did wrong, when the status is an error. */
  error?: string;
  /** True when the consumer can retry the upload, e.g. a lost connection.
   *  Left out, the failure is final — a too-large or wrong-type file — and the
   *  row offers Remove only. */
  retryable?: boolean;
  /** Replaces the word the status carries. */
  state?: string;
  /** The type tile; left out, a generic document. */
  kind?: FileDropKind;
};
