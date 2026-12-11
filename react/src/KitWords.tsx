import { createContext, useContext, type ReactNode } from 'react';

export type KitWords = {
  signedInAs: (name: string, email: string) => string;
  signOut: string;
  account: string;
  theme: string;
  themeAuto: string;
  themeLight: string;
  themeDark: string;
  themeSwitch: (current: string, next: string) => string;
  themeShown: (current: string) => string;
  backFrom: (label: string) => string;
  collapseSidebar: string;
  expandSidebar: string;
  sidebar: string;
  sections: string;
  menu: string;
  menuSections: string;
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
};

const ENGLISH: KitWords = {
  signedInAs: (name, email) => `Signed in as ${name}, ${email}`,
  signOut: 'Sign out',
  account: 'Account',
  theme: 'Theme',
  themeAuto: 'Auto',
  themeLight: 'Light',
  themeDark: 'Dark',
  themeSwitch: (current, next) => `Theme: ${current}. Switch to ${next.toLowerCase()}.`,
  themeShown: (current) => `${current} theme`,
  backFrom: (label) => `Back from ${label}`,
  collapseSidebar: 'Collapse sidebar',
  expandSidebar: 'Expand sidebar',
  sidebar: 'Sidebar',
  sections: 'Sections',
  menu: 'Menu',
  menuSections: 'Menu sections',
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
};

const KitWordsContext = createContext<KitWords>(ENGLISH);

const given = (words: Partial<KitWords>) =>
  Object.fromEntries(Object.entries(words).filter(([, word]) => word !== undefined)) as Partial<KitWords>;

export function useKitWords(props: Partial<KitWords> = {}): KitWords {
  return { ...useContext(KitWordsContext), ...given(props) };
}

export function KitWordsProvider({ words, children }: { words: Partial<KitWords>; children?: ReactNode }) {
  return <KitWordsContext.Provider value={useKitWords(words)}>{children}</KitWordsContext.Provider>;
}
