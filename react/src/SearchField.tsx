import { forwardRef, useRef, type InputHTMLAttributes } from 'react';
import { icon } from '@apliteni/apliteni-ui';
import { GlyphAction, useClearField, useHasText } from './FieldAction';

export type SearchFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'aria-label' | 'size'> & {
  /** The control's name. A toolbar search box shows no label, so this is the
      only name it has. */
  ariaLabel: string;
  /** `sm` is the toolbar above a dense table, `md` the default and `lg` the form step. */
  size?: 'sm' | 'md' | 'lg';
  /** The whole group's width, for a field that sizes to its expected input instead
      of growing across the toolbar row. */
  width?: string;
  /** Move the focus back to the field after a clear. Off by default: the focus moves back
      only when the cross goes with the text. A direct tap on the field still focuses it. */
  focusAfterAction?: boolean;
};

/**
 * The toolbar's search box: one `.ui-input-group` holding the `search` glyph and
 * a native `type="search"` control on `.ui-input`. It has no visible label, so
 * the row keeps the height of the unlabelled controls beside it, and no CSS of
 * its own, so the toolbar's row rule and the field's focus ring reach it from
 * the kit's stylesheet.
 *
 * While the field holds text, a kit cross at its end clears it. A clear gives the field the focus
 * back only when the cross goes with the text; a controlled field that keeps its value keeps the
 * cross, and the cross keeps the focus. `focusAfterAction` moves the focus for every clear.
 * `input.css` hides the browser's own cross, so the field shows one.
 * why: docs/components/forms.md#search-field
 */
export const SearchField = forwardRef<HTMLInputElement, SearchFieldProps>(function SearchField(
  { ariaLabel, size, width, focusAfterAction = false, className, ...props }, ref,
) {
  const input = useRef<HTMLInputElement | null>(null);
  const { hasText, track } = useHasText(input, props.value, props.defaultValue);
  const { clear, keep } = useClearField(input);
  const setRef = (node: HTMLInputElement | null) => {
    input.current = node;
    if (typeof ref === 'function') ref(node); else if (ref) ref.current = node;
  };
  // icon() already marks the svg aria-hidden, so the slot adds no name of its
  // own and `ariaLabel` stays the control's whole name.
  return <div className="ui-input-group ui-input-action ui-tap"
    onClick={(event) => { if (focusAfterAction || !(event.target as Element).closest('button')) input.current?.focus(); }}
    style={width ? { width, flex: 'none' } : undefined}>
    <span className="ui-input-group__icon" dangerouslySetInnerHTML={{ __html: icon('search') }} />
    <input ref={setRef} {...props} type="search" aria-label={ariaLabel}
      onInput={event => { track(event); props.onInput?.(event); }}
      className={['ui-input', size === 'sm' && 'ui-input--sm', size === 'md' && 'ui-input--md', size === 'lg' && 'ui-input--lg', className].filter(Boolean).join(' ')} />
    {hasText && !props.disabled && !props.readOnly && <GlyphAction glyph="x" name="Clear search" {...keep}
      onClick={clear} />}
  </div>;
});
