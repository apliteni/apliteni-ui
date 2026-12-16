import { useId, type ReactNode } from 'react';
import { Badge } from './primitives/Badge';
import { Icon } from './primitives/Icon';
import { useKitWords } from './KitWords';

export type TileProps = {
  glyph: string;
  name: string;
  line: string;
  on?: boolean;
  disabledReason?: string;
  onOpen: () => void;
};

export type TileGridProps = { children?: ReactNode };

export function TileGrid({ children }: TileGridProps) {
  return <div className="ui-tiles">{children}</div>;
}

export function Tile({ glyph, name, line, on = false, disabledReason, onOpen }: TileProps) {
  const words = useKitWords();
  const id = useId();
  const blocked = Boolean(disabledReason);
  return (
    <button type="button" className="ui-tile" disabled={blocked} aria-haspopup="dialog"
      aria-labelledby={on ? `${id}-name ${id}-on` : `${id}-name`} aria-describedby={`${id}-line`} onClick={onOpen}>
      <span className="ui-tile__glyph"><Icon name={glyph} /></span>
      <span className="ui-tile__text">
        <span className="ui-tile__name" id={`${id}-name`}>{name}</span>
        {on && <span className="ui-tile__on" id={`${id}-on`}><Badge variant="success">{words.on}</Badge></span>}
        <span className="ui-tile__line" id={`${id}-line`}>{blocked ? disabledReason : line}</span>
      </span>
    </button>
  );
}
