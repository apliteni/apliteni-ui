import { segmentedNextIndex } from '@apliteni/apliteni-ui';
import { Icon } from './primitives/Icon';
import { NewDot } from './primitives/StatusDot';
/** `icon` leads the label. With `iconOnly` the glyph is all a reader sees and `label` is the button's name. `isNew` puts the new-item dot after the label. */
export type SegmentOption = { label: string; value: string; ariaLabel?: string; disabled?: boolean; icon?: string; iconOnly?: boolean; isNew?: boolean };
type SegmentedBase = { options: SegmentOption[]; label: string; appearance?: 'pill' | 'underline'; size?: 'sm'; block?: boolean; disabled?: boolean; accent?: boolean; /** @deprecated The neutral form is the default now. Ask for the accent with `accent`. */ neutral?: boolean };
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
  return <div className={`ui-seg${size === 'sm' ? ' ui-seg--sm' : ''}${block ? ' ui-seg--block' : ''}${appearance === 'underline' ? ' ui-seg--underline' : ''}${accent ? ' ui-seg--accent' : ''}`} role={props.multiple ? 'group' : 'radiogroup'} aria-label={label}>
    {options.map(option => <button type="button" key={option.value} data-value={option.value} disabled={disabled || option.disabled}
      role={props.multiple ? 'checkbox' : 'radio'} aria-checked={chosen(option.value)}
      className={[(chosen(option.value) ? 'is-active' : null), option.icon && option.iconOnly ? 'ui-seg--icon' : null].filter(Boolean).join(' ') || undefined} aria-label={option.ariaLabel ?? (option.icon && option.iconOnly ? option.label : undefined)} title={option.icon && option.iconOnly ? option.label : undefined}
      tabIndex={props.multiple || option.value === tabValue ? 0 : -1}
      onClick={() => choose(option.value)} onKeyDown={e => {
        if (props.multiple) return;
        const next = segmentedNextIndex(e.key, enabled.indexOf(option), enabled.length);
        if (next == null) return;
        e.preventDefault();
        const buttons = [...e.currentTarget.parentElement!.querySelectorAll('button:not(:disabled)')];
        (buttons[next] as HTMLButtonElement)?.focus(); choose(enabled[next].value);
      }}>{option.icon && <Icon name={option.icon} />}{!(option.icon && option.iconOnly) && option.label}<NewDot isNew={option.isNew} /></button>)}
  </div>;
}
