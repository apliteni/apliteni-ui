import type { HTMLAttributes, ReactNode } from 'react';
import type { DropdownItem } from './dropdown-rows';

type Attrs = HTMLAttributes<HTMLDivElement>;

export const withPinned = (list: DropdownItem[], pinned: DropdownItem | undefined) => (pinned ? [...list, pinned] : list);

export const shownPinned = (pinned: DropdownItem | undefined, replaced: unknown) => (replaced ? undefined : pinned);

export const pinnedClass = (pinned: DropdownItem | undefined) => pinned && 'ui-dropdown__panel--pinned';

export const picksActive = (key: string, active: DropdownItem | undefined, pinned: DropdownItem | undefined) =>
  key === 'Enter' || (key === ' ' && pinned !== undefined && active === pinned);

export const hostList = (pinned: DropdownItem | undefined, search: boolean, attrs: Attrs): { panel: Attrs; list?: Attrs } => {
  if (!pinned || search) return { panel: attrs };
  const { style, ...named } = attrs;
  return attrs.role === 'menu' ? { panel: named, list: { role: 'presentation', style } } : { panel: {}, list: attrs };
};

export const ListHost = ({ attrs, owns, children }: { attrs?: Attrs; owns?: string; children: ReactNode }) =>
  (attrs ? <div className="ui-dropdown__list" {...attrs} aria-owns={attrs.role === 'listbox' ? owns : undefined}>{children}</div> : <>{children}</>);

export const PinnedRow = ({ row, draw }: { row?: DropdownItem; draw: (row: DropdownItem, key: string) => ReactNode }) =>
  (row ? <div className="ui-dropdown__pinned" role="presentation">{draw(row, 'pinned')}</div> : null);
