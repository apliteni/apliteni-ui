import { forwardRef, useId, type CSSProperties, type InputHTMLAttributes, type KeyboardEvent } from 'react';

export type RangeSliderProps = Omit<InputHTMLAttributes<HTMLInputElement>,
  'type' | 'value' | 'defaultValue' | 'onChange' | 'min' | 'max' | 'step' | 'children' | 'aria-valuetext'> & {
  label: string;
  hideLabel?: boolean;
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
  step?: number;
  format?: (value: number) => string;
  valueText?: (value: number) => string;
  hint?: string;
};

const PAGE_STEPS = 10;
const decimalsOf = (n: number) => (String(n).split('.')[1] ?? '').length;
const snap = (next: number, min: number, max: number, step: number) => {
  const places = Math.max(decimalsOf(min), decimalsOf(step));
  const exact = (n: number) => Number(n.toFixed(places + 6));
  const steps = (n: number) => exact((n - min) / step);
  const index = Math.min(Math.max(0, Math.floor(steps(max))), Math.max(0, Math.round(steps(next))));
  return Number((min + index * step).toFixed(places));
};
const ratioOf = (value: number, min: number, max: number) => (max > min ? Math.min(1, Math.max(0, (value - min) / (max - min))) : 0);

export const RangeSlider = forwardRef<HTMLInputElement, RangeSliderProps>(function RangeSlider({
  label, hideLabel = false, value, onChange, min, max, step = 1, format = String, valueText, hint,
  id: suppliedId, className, onKeyDown, 'aria-describedby': describedBy, ...props
}, ref) {
  const generatedId = useId();
  const id = suppliedId ?? generatedId;
  const hintId = hint ? `${id}-hint` : undefined;
  const set = (next: number) => onChange(snap(next, min, max, step));
  const page = (event: KeyboardEvent<HTMLInputElement>) => {
    onKeyDown?.(event);
    const direction = { PageUp: 1, PageDown: -1 }[event.key];
    if (!direction || event.defaultPrevented) return;
    event.preventDefault();
    set(value + direction * PAGE_STEPS * step);
  };
  const style = { '--ui-range-ratio': ratioOf(value, min, max) } as CSSProperties;
  return <div className={['ui-range', className].filter(Boolean).join(' ')} style={style}>
    {!hideLabel && <div className="ui-range__head">
      <label className="ui-field__label" htmlFor={id}>{label}</label>
      <output className="ui-range__value" htmlFor={id} aria-live="off">{format(value)}</output>
    </div>}
    <div className="ui-range__track">
      <input {...props} ref={ref} id={id} className="ui-range__input" type="range" min={min} max={max} step={step} value={value}
        aria-label={hideLabel ? label : undefined} aria-valuetext={(valueText ?? format)(value)}
        aria-describedby={[describedBy, hintId].filter(Boolean).join(' ') || undefined}
        onChange={event => set(Number(event.currentTarget.value))} onKeyDown={page} />
      <span className="ui-range__handle" aria-hidden="true" />
    </div>
    {hint && <div id={hintId} className="ui-field__hint">{hint}</div>}
  </div>;
});
