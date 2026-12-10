import type { KeyboardEvent } from 'react';
import { segmentedNextIndex } from '@apliteni/apliteni-ui';
import { Icon } from './primitives/Icon';
import { NewDot } from './primitives/StatusDot';
/** `icon` leads the label. With `iconOnly` the glyph is all a reader sees and `label` is the button's name. `isNew` puts the new-item dot after the label. */
export type SegmentOption = { label: string; value: string; ariaLabel?: string; disabled?: boolean; icon?: string; iconOnly?: boolean; isNew?: boolean };
type SegmentedBase = { options: SegmentOption[]; label: string; appearance?: 'pill' | 'underline'; size?: 'sm' | 'md' | 'lg'; block?: boolean; disabled?: boolean; accent?: boolean; /** @deprecated The neutral form is the default now. Ask for the accent with `accent`. */ neutral?: boolean };
/** One choice is a radio group. `multiple` makes each tile a checkbox and `value` the list of chosen values. #979 */
export type SegmentedProps = SegmentedBase & (
  | { multiple?: false; value: string; onChange: (value: string) => void }
  | { multiple: true; value: string[]; onChange: (value: string[]) => void });

/** Every control draws the neutral form by default; `accent` asks for the accent fill. */
export function Segmented(props: SegmentedProps) {
  const { options, label, appearance = 'pill', size, block = false, disabled = false, accent = false } = props;
  const enabled = options.filter(o => !o.disabled);
  const chosen = (value: string) => props.multiple ? props.value.includes(value) : props.value === value;
  const tabValue = enabled.some(o => chosen(o.value)) ? enabled.find(o => chosen(o.value))!.value : enabled[0]?.value;
  const choose = (value: string) => {
    if (props.multiple) props.onChange(chosen(value) ? props.value.filter(v => v !== value) : [...props.value, value]);
    else props.onChange(value);
  };
  return <div className={`ui-seg${size === 'sm' ? ' ui-seg--sm' : ''}${size === 'lg' ? ' ui-seg--lg' : ''}${block ? ' ui-seg--block' : ''}${appearance === 'underline' ? ' ui-seg--underline' : ''}${accent ? ' ui-seg--accent' : ''}`} role={props.multiple ? 'group' : 'radiogroup'} aria-label={label}>
    {options.map(option => <SegmentTile key={option.value} option={option} role={props.multiple ? 'checkbox' : 'radio'} checked={chosen(option.value)}
      disabled={disabled || option.disabled} tabbable={props.multiple || option.value === tabValue} onChoose={() => choose(option.value)}
      onKeyDown={e => {
        if (props.multiple) return;
        const next = segmentedNextIndex(e.key, enabled.indexOf(option), enabled.length);
        if (next == null) return;
        e.preventDefault();
        const buttons = [...e.currentTarget.parentElement!.querySelectorAll('button:not(:disabled)')];
        (buttons[next] as HTMLButtonElement)?.focus(); choose(enabled[next].value);
      }} />)}
  </div>;
}

type TileProps = { option: SegmentOption; role: 'radio' | 'checkbox'; checked: boolean; disabled?: boolean; tabbable: boolean; onChoose: () => void; onKeyDown: (e: KeyboardEvent<HTMLButtonElement>) => void };
/** One tile. A wordless tile takes its label as its name and its tooltip. */
function SegmentTile({ option, role, checked, disabled, tabbable, onChoose, onKeyDown }: TileProps) {
  const wordless = Boolean(option.icon && option.iconOnly);
  return <button type="button" data-value={option.value} disabled={disabled} role={role} aria-checked={checked}
    className={[(checked ? 'is-active' : null), wordless ? 'ui-seg--icon' : null].filter(Boolean).join(' ') || undefined} aria-label={option.ariaLabel ?? (wordless ? option.label : undefined)} title={wordless ? option.label : undefined}
    tabIndex={tabbable ? 0 : -1} onClick={onChoose} onKeyDown={onKeyDown}>{option.icon && <Icon name={option.icon} />}{!wordless && option.label}<NewDot isNew={option.isNew} /></button>;
}
