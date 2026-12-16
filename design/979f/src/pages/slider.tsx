import { mount, Page, StateSheet, shown, useHashState } from '../shared';
import { useEffect, useId, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { Card, Icon, KeyValueList, StatBand } from '../../../../react/src';
import { Crossfade } from '../../../../react/src/Crossfade';

const STATES = ['estimate', 'moved', 'disabled', 'states'] as const;
const MIN = 10000;
const MAX = 250000;
const STEP = 1000;
const STEPS = [{ from: 50000, rate: 3.5 }, { from: 150000, rate: 4 }];
const START = { estimate: MIN, moved: 150000, disabled: MIN, states: 90000 };
const LOOKS = { a: 'switch paint', b: 'grip handle', c: 'meter with steps' };

const money = (amount: number) => `€${Math.round(amount).toLocaleString('en-US')}`;
const rate = (balance: number) => STEPS.reduce((now, step) => (balance >= step.from ? step.rate : now), 3);
const percent = (value: number) => `${value.toFixed(1)}%`;
const ratio = (value: number) => (value - MIN) / (MAX - MIN);
const earnings = (balance: number) => balance * rate(balance) / 100;

type SliderProps = { value: number; onChange?: (value: number) => void; disabled?: boolean; state?: string };

function RangeSlider({ value, onChange, disabled, state }: SliderProps) {
  const id = useId();
  const move = (next: number) => onChange?.(Math.min(MAX, Math.max(MIN, next)));
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    const pages = { PageUp: 10, PageDown: -10 }[event.key];
    if (!pages) return;
    event.preventDefault();
    move(value + pages * STEP);
  };
  const hidden = VARIANT === 'b';
  return <div className={`px-range px-range--${VARIANT}${shown(state)}`} style={{ '--px-range-ratio': ratio(value) } as CSSProperties}>
    {!hidden && <div className="px-range__head">
      <label className="ui-field__label" htmlFor={id}>Balance</label>
      <output className="px-range__value" htmlFor={id}>{money(value)}</output>
    </div>}
    <div className="px-range__track">
      <input id={id} className="px-range__input" type="range" min={MIN} max={MAX} step={STEP} value={value} disabled={disabled}
        aria-label={hidden ? 'Balance' : undefined}
        aria-valuetext={`${money(value)}, estimated earnings ${money(earnings(value))} in a year`}
        onChange={event => move(Number(event.target.value))} onKeyDown={onKeyDown} />
      <span className="px-range__handle" aria-hidden="true">{VARIANT === 'b' && <Icon name="grip" />}</span>
      {VARIANT === 'b' && <output className="px-range__bubble" htmlFor={id}>{money(value)}</output>}
    </div>
    {VARIANT === 'c' && <ol className="px-range__steps" aria-label="Yield steps">
      {STEPS.map(step => <li key={step.from} className="px-range__step" style={{ '--px-range-at': ratio(step.from) } as CSSProperties}>
        <b>{percent(step.rate)}</b>
        <span>from {money(step.from)}</span>
      </li>)}
    </ol>}
    {disabled && <p className="ui-field__hint">Open a savings account to see an estimate.</p>}
  </div>;
}

function Facts({ value }: { value: number }) {
  const yieldNow = <Crossfade value={percent(rate(value))} />;
  const earned = `${money(earnings(value))} a year`;
  if (VARIANT === 'a') return <KeyValueList form="strong" rows={[
    { label: 'Highest yield', value: yieldNow },
    { label: 'Estimated earnings', value: earned },
  ]} />;
  if (VARIANT === 'b') return <StatBand variant="open" label="Estimate" stats={[
    { label: 'Estimated earnings', value: money(earnings(value)), caption: 'a year' },
    { label: 'Highest yield', value: yieldNow },
  ]} />;
  return <KeyValueList form="strong" rows={[{ label: 'Highest yield', value: yieldNow }]} />;
}

function Estimate({ start, disabled, state }: { start: number; disabled?: boolean; state?: string }) {
  const [value, setValue] = useState(start);
  useEffect(() => setValue(start), [start]);
  return <Card title="See what a higher balance earns" elevation="soft" className={`px-estimate px-estimate--${VARIANT}`}>
    <div className="px-estimate__body">
      {VARIANT === 'c' && <p className="px-estimate__lead">
        <span className="px-estimate__figure">{money(earnings(value))}</span>
        <span>Estimated earnings a year</span>
      </p>}
      <RangeSlider value={value} onChange={setValue} disabled={disabled} state={state} />
      <Facts value={value} />
    </div>
  </Card>;
}

function App() {
  const { key, turn } = useHashState(STATES);
  if (key === 'states') return <StateSheet title={`RangeSlider ${VARIANT.toUpperCase()}: ${LOOKS[VARIANT]}`} wide items={[
    { name: 'Rest', node: <RangeSlider value={START.states} /> },
    { name: 'Hover', node: <RangeSlider value={START.states} state="hover" /> },
    { name: 'Keyboard focus', node: <RangeSlider value={START.states} state="focus" /> },
    { name: 'Pressed', node: <RangeSlider value={START.states} state="pressed" /> },
    { name: 'Disabled', node: <RangeSlider value={START.states} disabled /> },
  ]} />;
  return <Page title="Savings">
    <Estimate key={turn} start={START[key]} disabled={key === 'disabled'} />
  </Page>;
}

mount(App);
