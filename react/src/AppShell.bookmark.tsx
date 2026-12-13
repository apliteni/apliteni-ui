import { useRef } from 'react';
import { Button } from './primitives/Button';
import { Tooltip } from './Tooltip';
import { useKitWords } from './KitWords';
import { useToast } from './Toast';
import { useIsoLayoutEffect } from './dialog';

export type AppShellBookmark = { href: string; label: string; value?: string };
export type AppShellBookmarks = { items: AppShellBookmark[]; onChange: (items: AppShellBookmark[]) => void };

export function BookmarkToggle({ bookmarks, find, page }: { bookmarks: AppShellBookmarks; find: (items: AppShellBookmark[]) => number; page: AppShellBookmark }) {
  const words = useKitWords();
  const toast = useToast();
  const latest = useRef(bookmarks);
  useIsoLayoutEffect(() => { latest.current = bookmarks; });
  const at = find(bookmarks.items);
  const saved = at !== -1;

  const toggle = () => {
    if (!saved) return bookmarks.onChange([...bookmarks.items, page]);
    const removed = bookmarks.items[at];
    bookmarks.onChange(bookmarks.items.filter((_, index) => index !== at));
    toast({ title: words.bookmarkRemoved, timer: 8, action: { label: words.undo, onClick: () => {
      const { items, onChange } = latest.current;
      if (find(items) !== -1) return;
      onChange([...items.slice(0, at), removed, ...items.slice(at)]);
    } } });
  };

  return <Tooltip control text={saved ? words.removeBookmark : words.addBookmark}>
    <Button variant="soft" size="sm" icon="bookmark" iconOnly title="" className={`ui-react-app__bookmark${saved ? ' is-saved' : ''}`}
      aria-label={saved ? words.bookmarked : words.addBookmark} onClick={toggle} />
  </Tooltip>;
}
