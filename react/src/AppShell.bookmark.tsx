import { useRef, type RefObject } from 'react';
import { Button } from './primitives/Button';
import { Tooltip } from './Tooltip';
import { useKitWords } from './KitWords';
import { useToast } from './Toast';
import { useIsoLayoutEffect } from './dialog';

export type AppShellBookmark = { href: string; label: string; value?: string };
export type AppShellBookmarks = { items: AppShellBookmark[]; onChange: (items: AppShellBookmark[]) => void };
type BookmarkHold = { latest: RefObject<AppShellBookmarks | undefined>; focus: RefObject<string | null> };

// Why: the button remounts when it moves between the band and the page, so the shell keeps what Undo and the focus need.
export function useBookmarkHold(bookmarks: AppShellBookmarks | undefined): BookmarkHold {
  const latest = useRef(bookmarks);
  const focus = useRef<string | null>(null);
  useIsoLayoutEffect(() => { latest.current = bookmarks; });
  return { latest, focus };
}

export function BookmarkToggle({ bookmarks, hold, find, page, focusAfterAction = false }: { bookmarks: AppShellBookmarks; hold: BookmarkHold; find: (items: AppShellBookmark[]) => number; page: AppShellBookmark; focusAfterAction?: boolean }) {
  const words = useKitWords();
  const toast = useToast();
  const button = useRef<HTMLButtonElement>(null);
  const at = find(bookmarks.items);
  const saved = at !== -1;
  useIsoLayoutEffect(() => {
    const wanted = hold.focus.current;
    hold.focus.current = null;
    const doc = button.current?.ownerDocument;
    if (wanted !== page.href) return;
    // A toast Undo can already have moved the focus to another live control; the button takes
    // it back only when its own removal lost it, or when the app opts in.
    if (!focusAfterAction && doc?.activeElement !== doc?.body) return;
    button.current?.focus();
  });

  const toggle = () => {
    if (button.current?.ownerDocument.activeElement === button.current) hold.focus.current = page.href;
    if (!saved) return bookmarks.onChange([...bookmarks.items, page]);
    const removed = bookmarks.items[at];
    bookmarks.onChange(bookmarks.items.filter((_, index) => index !== at));
    toast({ title: words.bookmarkRemoved, timer: 8, action: { label: words.undo, onClick: () => {
      const { items, onChange } = hold.latest.current ?? bookmarks;
      if (find(items) !== -1) return;
      hold.focus.current = page.href;
      onChange([...items.slice(0, at), removed, ...items.slice(at)]);
    } } });
  };

  return <Tooltip control text={saved ? words.removeBookmark : words.addBookmark}>
    <Button ref={button} variant="soft" size="sm" icon="bookmark" iconOnly title="" className={`ui-react-app__bookmark${saved ? ' is-saved' : ''}`}
      aria-label={saved ? words.bookmarked : words.addBookmark} onClick={toggle} />
  </Tooltip>;
}
