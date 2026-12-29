import { createContext, useContext, useMemo, type ReactNode } from 'react';
import type { FileFault } from './fileChecks';

export type FieldActionVerb = 'show' | 'hide' | 'clear' | 'copy';
export type FactVerb = 'edit' | 'add';

export type KitWords = {
  signedInAs: (name: string, email: string) => string;
  signOut: string;
  account: string;
  theme: string;
  themeAuto: string;
  themeLight: string;
  themeDark: string;
  themeSystem: string;
  themeSwitch: (current: string, next: string) => string;
  themeShown: (current: string) => string;
  backFrom: (label: string) => string;
  collapseSidebar: string;
  expandSidebar: string;
  sidebar: string;
  sections: string;
  menu: string;
  menuSections: string;
  bookmarks: string;
  addBookmark: string;
  removeBookmark: string;
  bookmarked: string;
  bookmarkRemoved: string;
  undo: string;
  close: string;
  search: string;
  commandPalette: string;
  paletteResults: (label: string) => string;
  noMatches: string;
  resultCount: (count: number) => string;
  hintMove: string;
  hintRun: string;
  hintClose: string;
  table: string;
  noRows: string;
  loadingRows: string;
  selectAllRows: string;
  selectRow: (name: string) => string;
  holdHint: string;
  holdHelp: string;
  fieldAction: (verb: FieldActionVerb, label: string) => string;
  copied: string;
  copyFailed: string;
  copyCode: string;
  edit: string;
  add: string;
  factTitle: (verb: FactVerb, label: string) => string;
  change: string;
  update: string;
  cancel: string;
  saving: string;
  saved: string;
  notSaved: string;
  hidden: string;
  about: (label: string) => string;
  requestChange: string;
  requestTitle: (label: string) => string;
  newValue: (label: string) => string;
  sendRequest: string;
  fileCount: (count: number, limit: number | undefined, uploading: number) => string;
  removeAll: string;
  remove: string;
  retry: string;
  uploading: string;
  uploadFailed: string;
  uploadProgress: (status: string, percent: number, size: string | undefined) => string;
  dragFile: string;
  dragFiles: string;
  orFile: string;
  orFiles: string;
  dropFile: string;
  dropFiles: string;
  chooseFile: string;
  chooseFiles: string;
  replace: string;
  keepFiles: string;
  limitReached: string;
  removeToAdd: string;
  fileRefused: (name: string, fault: FileFault) => string;
  filesOverLimit: (names: string[], limit: number) => string;
  uploadCancelled: (name: string) => string;
  fileReplaced: (next: string, old: string) => string;
  removeAllTitle: (count: number) => string;
  removeAllBody: (uploading: number) => string;
  selectMonth: string;
  selectPeriod: string;
  selectDate: string;
  selectDates: string;
  dateFrom: (date: string) => string;
  dateUntil: (date: string) => string;
  previousYear: (year: string) => string;
  nextYear: (year: string) => string;
  previousMonth: (month: string) => string;
  nextMonth: (month: string) => string;
  periodShortcuts: string;
  today: string;
  thisMonth: string;
  selected: string;
  rangeStart: string;
  rangeEnd: string;
  inRange: string;
  footer: string;
  legal: string;
  loading: string;
  loaded: string;
  noAccess: string;
  needs: string;
  pagination: string;
  firstPage: string;
  previousPage: string;
  nextPage: string;
  pagerFirst: string;
  pagerPrev: string;
  pagerNext: string;
  pagerLast: string;
  pageNumber: (page: string) => string;
  pageOfPages: (page: string, last: string) => string;
  rowCount: (count: number, shown: string) => string;
  rowRange: (from: string, to: string, total: string) => string;
  jumpPage: string;
  jumpOf: (last: string) => string;
  rowsPerPage: string;
  on: string;
  assistant: string;
  askAssistant: string;
  openPage: string;
  collapse: string;
  history: string;
  searchConversations: string;
  newChat: string;
  startWithQuestion: string;
  youAsked: string;
  stepState: (state: 'done' | 'now' | 'next') => string;
  /** The position of a step of `StepForm`. `step` can be a mark in place of the number. */
  stepPosition: (step: string, count: string) => string;
  stepsCompleted: string;
  stepsComplete: (done: string, count: string) => string;
  stepDone: string;
  stepBlocked: string;
  stepIsBlocked: (name: string, reason: string) => string;
  back: string;
  continue: string;
  message: string;
  send: string;
  stop: string;
};

const VERBS: Record<FieldActionVerb, string> = { show: 'Show', hide: 'Hide', clear: 'Clear', copy: 'Copy' };
const FAULTS: Record<FileFault, string> = {
  type: 'is not an accepted type', size: 'is larger than the size limit', duplicate: 'is already in the list',
};
const listed = (names: string[]) => (names.length === 1 ? names[0] : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`);
const lowerFirst = (label: string) => (/^[A-Z][a-z]/.test(label) ? label[0].toLowerCase() + label.slice(1) : label);

const ENGLISH: KitWords = {
  signedInAs: (name, email) => `Signed in as ${name}, ${email}`,
  signOut: 'Sign out',
  account: 'Account',
  theme: 'Theme',
  themeAuto: 'Auto',
  themeLight: 'Light',
  themeDark: 'Dark',
  themeSystem: 'System',
  themeSwitch: (current, next) => `Theme: ${current}. Switch to ${next.toLowerCase()}.`,
  themeShown: (current) => `${current} theme`,
  backFrom: (label) => `Back from ${label}`,
  collapseSidebar: 'Collapse sidebar',
  expandSidebar: 'Expand sidebar',
  sidebar: 'Sidebar',
  sections: 'Sections',
  menu: 'Menu',
  menuSections: 'Menu sections',
  bookmarks: 'Bookmarks',
  addBookmark: 'Add bookmark',
  removeBookmark: 'Remove bookmark',
  bookmarked: 'Bookmarked. Remove bookmark',
  bookmarkRemoved: 'Bookmark removed',
  undo: 'Undo',
  close: 'Close',
  search: 'Search or run a command…',
  commandPalette: 'Command palette',
  paletteResults: (label) => `${label} results`,
  noMatches: 'No matches',
  resultCount: (count) => (count === 0 ? 'No results' : `${count} result${count === 1 ? '' : 's'}`),
  hintMove: 'move',
  hintRun: 'run',
  hintClose: 'close',
  table: 'Table',
  noRows: 'No rows',
  loadingRows: 'Loading rows…',
  selectAllRows: 'Select all rows on this page',
  selectRow: (name) => `Select ${name}`,
  holdHint: 'Hold to confirm',
  holdHelp: 'Hold to confirm, or press twice.',
  fieldAction: (verb, label) => `${VERBS[verb]} ${lowerFirst(label)}`,
  copied: 'Copied',
  copyFailed: 'Copy failed',
  copyCode: 'Copy code',
  edit: 'Edit',
  add: 'Add',
  factTitle: (verb, label) => `${verb === 'edit' ? 'Edit' : 'Add'} ${lowerFirst(label)}`,
  change: 'Change',
  update: 'Update',
  cancel: 'Cancel',
  saving: 'Saving…',
  saved: 'Saved',
  notSaved: 'Error: Not saved.',
  hidden: 'Hidden',
  about: (label) => `About ${lowerFirst(label)}`,
  requestChange: 'Request change',
  requestTitle: (label) => `Request a change to your ${lowerFirst(label)}`,
  newValue: (label) => `New ${lowerFirst(label)}`,
  sendRequest: 'Send request',
  fileCount: (count, limit, uploading) =>
    `${count}${limit === undefined ? '' : ` of ${limit}`} files${uploading ? `, ${uploading} uploading` : ''}`,
  removeAll: 'Remove all',
  remove: 'Remove',
  retry: 'Retry',
  uploading: 'Uploading',
  uploadFailed: 'Upload failed',
  uploadProgress: (status, percent, size) => `${status} ${percent}%${size ? ` of ${size}` : ''}`,
  dragFile: 'Drag a file here',
  dragFiles: 'Drag files here',
  orFile: 'or',
  orFiles: 'or paste an image, or',
  dropFile: 'Drop to replace',
  dropFiles: 'Drop to add files',
  chooseFile: 'Choose a file',
  chooseFiles: 'Choose files',
  replace: 'Replace',
  keepFiles: 'Keep files',
  limitReached: 'Limit reached',
  removeToAdd: 'Remove a file to add another.',
  fileRefused: (name, fault) => `${name} ${FAULTS[fault]}.`,
  filesOverLimit: (names, limit) =>
    `${listed(names)} ${names.length === 1 ? 'was' : 'were'} not added, because the limit is ${limit} files.`,
  uploadCancelled: (name) => `Upload of ${name} cancelled.`,
  fileReplaced: (next, old) => `${next} replaces ${old}.`,
  removeAllTitle: (count) => (count === 1 ? 'Remove the file?' : `Remove all ${count} files?`),
  removeAllBody: (uploading) =>
    `${uploading ? `${uploading} ${uploading === 1 ? 'upload stops' : 'uploads stop'}. ` : ''}You cannot undo this.`,
  selectMonth: 'Select a month',
  selectPeriod: 'Select a period',
  selectDate: 'Select a date',
  selectDates: 'Select dates',
  dateFrom: (date) => `From ${date}`,
  dateUntil: (date) => `Until ${date}`,
  previousYear: (year) => `Previous year, ${year}`,
  nextYear: (year) => `Next year, ${year}`,
  previousMonth: (month) => `Previous month, ${month}`,
  nextMonth: (month) => `Next month, ${month}`,
  periodShortcuts: 'Period shortcuts',
  today: 'today',
  thisMonth: 'this month',
  selected: 'selected',
  rangeStart: 'range start',
  rangeEnd: 'range end',
  inRange: 'in range',
  footer: 'Footer',
  legal: 'Legal',
  loading: 'Loading…',
  loaded: 'Loaded',
  noAccess: 'You don’t have access',
  needs: 'Needs',
  pagination: 'Pagination',
  firstPage: 'First page',
  previousPage: 'Previous page',
  nextPage: 'Next page',
  pagerFirst: 'First',
  pagerPrev: 'Prev',
  pagerNext: 'Next',
  pagerLast: 'Last',
  pageNumber: (page) => `Page ${page}`,
  pageOfPages: (page, last) => `page ${page} of ${last}`,
  rowCount: (count, shown) => `${shown} ${count === 1 ? 'row' : 'rows'}`,
  rowRange: (from, to, total) => (from === to ? `${from} of ${total}` : `${from}–${to} of ${total}`),
  jumpPage: 'Page',
  jumpOf: (last) => `of ${last}`,
  rowsPerPage: 'Rows',
  on: 'On',
  assistant: 'Assistant',
  askAssistant: 'Ask assistant',
  openPage: 'Open page',
  collapse: 'Collapse',
  history: 'History',
  searchConversations: 'Search the conversations',
  newChat: 'New chat',
  startWithQuestion: 'Start with a question',
  youAsked: 'You asked: ',
  stepState: (state) => ({ done: ', done', now: ', in progress', next: ', not started' })[state],
  stepPosition: (step, count) => `Step ${step} of ${count}`,
  stepsCompleted: 'Completed steps',
  stepsComplete: (done, count) => `${done} of ${count} steps complete`,
  stepDone: 'Done',
  stepBlocked: 'Blocked',
  stepIsBlocked: (name, reason) => `${name} is blocked. ${reason}`,
  back: 'Back',
  continue: 'Continue',
  message: 'Message',
  send: 'Send',
  stop: 'Stop',
};

const KitWordsContext = createContext<KitWords>(ENGLISH);

const given = (words: Partial<KitWords>) =>
  Object.fromEntries(Object.entries(words).filter(([, word]) => word !== undefined)) as Partial<KitWords>;

export function useKitWords(props: Partial<KitWords> = {}): KitWords {
  return { ...useContext(KitWordsContext), ...given(props) };
}

export function KitWordsProvider({ words, children }: { words: Partial<KitWords>; children?: ReactNode }) {
  const outer = useContext(KitWordsContext);
  const value = useMemo(() => ({ ...outer, ...given(words) }), [outer, words]);
  return <KitWordsContext.Provider value={value}>{children}</KitWordsContext.Provider>;
}
