import { useState, type KeyboardEvent, type ReactNode } from 'react';
import { Dropdown, type DropdownProps } from './Dropdown';
import { Glyph } from './dropdown-rows';
import { Pill } from './primitives/Pill';
import './filter-kinds.css';

export type FilterKind = { id: string; label: string; icon: string; count?: number; panel: ReactNode };

function KindCount({ count }: { count?: number }) {
  return count ? <Pill className="ui-filter-kinds__count" aria-hidden="true">{count}</Pill> : null;
}

function moveKind(event: KeyboardEvent<HTMLDivElement>) {
  const tabs = [...event.currentTarget.querySelectorAll<HTMLButtonElement>('[aria-pressed]')];
  const current = tabs.indexOf(event.target as HTMLButtonElement);
  const step = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0;
  if (current < 0 || !step) return;
  event.preventDefault();
  const next = tabs[(current + step + tabs.length) % tabs.length];
  next.focus();
  next.click();
}

export function FilterKinds({ kinds, size, disabled, onFocus }: { kinds: FilterKind[]; size: DropdownProps['size']; disabled: boolean; onFocus: () => void }) {
  const [kind, setKind] = useState(kinds[0].id);
  const shown = kinds.find(item => item.id === kind) ?? kinds[0];
  const count = kinds.reduce((total, item) => total + (item.count ?? 0), 0);
  return <div data-filter-more="" onFocus={onFocus}>
    <Dropdown size={size} disabled={disabled} ariaLabel={count ? `Filters ${count} selected` : 'Filters'}
      triggerContent={<><Glyph name="listFilter" className="ui-dropdown__ic" hidden /><span>Filters</span>{' '}<KindCount count={count} /></>}
      dialog={{ label: 'Filters', wide: true, content: <div className="ui-filter-kinds">
        <div className="ui-filter-kinds__list" role="group" aria-label="Filter kinds" onKeyDown={moveKind}>
          {kinds.map(item => <button key={item.id} type="button" className="ui-dropdown__item ui-filter-kinds__kind"
            aria-label={item.count ? `${item.label} ${item.count} selected` : undefined} aria-pressed={item.id === shown.id} tabIndex={item.id === shown.id ? 0 : -1} onClick={() => setKind(item.id)}>
            <Glyph name={item.icon} className="ui-dropdown__ic" hidden /><span className="ui-filter-kinds__name">{item.label}</span>{' '}<KindCount count={item.count} />
          </button>)}
        </div>
        <select className="ui-select ui-select--sm ui-filter-kinds__pick" aria-label="Filter kind"
          value={shown.id} onChange={event => setKind(event.currentTarget.value)}>
          {kinds.map(item => <option key={item.id} value={item.id}>{item.label}{item.count ? ` (${item.count} selected)` : ''}</option>)}
        </select>
        <div key={shown.id} className="ui-filter-kinds__options">{shown.panel}</div>
      </div> }} />
  </div>;
}
