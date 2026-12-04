import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { DatePicker, type DatePickerRange } from './DatePicker';
import { Drawer } from './Drawer';
import { Field, TextField } from './Field';
import { Modal } from './Modal';
import { Button } from './primitives/Button';

// Demo data as of 15 September 2026, so every specimen renders the same grid
// whenever it is read.
const TODAY = '2026-09-15';

const meta: Meta<typeof DatePicker> = {
  title: 'Components/Date picker', component: DatePicker, id: 'react-date-picker',
  // An open panel is absolutely positioned, so the canvas has to leave it room.
  decorators: [Story => <div style={{ minHeight: 360 }}><Story /></div>],
  parameters: { viewport: { options: {
    phone: { name: 'Phone', styles: { width: '390px', height: '844px' }, type: 'mobile' },
  } } },
  args: { today: TODAY },
};
export default meta;

const presets = [
  { label: 'This month', range: { start: '2026-09', end: '2026-09' } },
  { label: 'Previous month', range: { start: '2026-08', end: '2026-08' } },
  { label: 'This year', range: { start: '2026-01', end: '2026-12' } },
  { label: 'Previous year', range: { start: '2025-01', end: '2025-12' } },
];

export const Month: StoryObj<typeof DatePicker> = {
  render: args => <DatePicker {...args} defaultValue="2026-08" />,
};

export const MonthOpen: StoryObj<typeof DatePicker> = {
  render: args => <DatePicker {...args} defaultValue="2026-08" defaultOpen />,
};

export const Bounded: StoryObj<typeof DatePicker> = {
  render: args => (
    <DatePicker
      {...args}
      defaultValue="2026-08"
      min="2026-03"
      max="2026-09"
      disabledPeriods={['2026-07']}
      defaultOpen
    />
  ),
};

// Shortcuts against bounds: "This year" is clamped to what the bounds allow and
// "Previous year" is off, because the grid would refuse all of it cell by cell.
export const RangeBounded: StoryObj<typeof DatePicker> = {
  render: function RangeBoundedStory(args) {
    const [span, setSpan] = useState<DatePickerRange>({ start: '2026-06', end: '2026-08' });
    return (
      <DatePicker
        {...args}
        mode="range"
        range={span}
        onRangeChange={setSpan}
        presets={presets}
        min="2026-04"
        max="2026-09"
        defaultOpen
      />
    );
  },
};

export const Range: StoryObj<typeof DatePicker> = {
  render: function RangeStory(args) {
    const [span, setSpan] = useState<DatePickerRange>({ start: '2026-04', end: '2026-08' });
    return (
      <DatePicker
        {...args}
        mode="range"
        range={span}
        onRangeChange={setSpan}
        presets={presets}
        defaultOpen
      />
    );
  },
};

// A period the host blocks inside a chosen range. The range still spans it, so
// its name still says "in range"; what it loses is the tint, because the
// disabled ink over that ground cannot be read. The story is here so the
// contrast gate measures the pair rather than inferring it.
export const RangeWithBlocked: StoryObj<typeof DatePicker> = {
  render: function RangeWithBlockedStory(args) {
    const [span, setSpan] = useState<DatePickerRange>({ start: '2026-04', end: '2026-08' });
    return (
      <DatePicker
        {...args}
        mode="range"
        range={span}
        onRangeChange={setSpan}
        disabledPeriods={['2026-06']}
        defaultOpen
      />
    );
  },
};

// Bounds written in the other grain. A day picker given whole months still
// honours them: September opens on the 1st, October closes on the 31st, and a
// month in `disabledPeriods` shuts every day in it.
export const DayBoundedByMonths: StoryObj<typeof DatePicker> = {
  render: args => (
    <DatePicker
      {...args}
      mode="day"
      defaultValue="2026-09-17"
      min="2026-09"
      max="2026-10"
      disabledPeriods={['2026-10']}
      defaultOpen
    />
  ),
};

// The host blocks the period its own value names — the bounds moved, or the
// month the reader chose has closed. Blocked wins the paint: the cell goes bare
// like any other blocked cell and keeps the pick as weight, rather than wearing
// the accent fill under disabled ink.
export const SelectedThenBlocked: StoryObj<typeof DatePicker> = {
  render: args => (
    <DatePicker
      {...args}
      mode="day"
      defaultValue="2026-09-17"
      disabledPeriods={['2026-09-17', '2026-09-18']}
      defaultOpen
    />
  ),
};

export const Day: StoryObj<typeof DatePicker> = {
  render: args => <DatePicker {...args} mode="day" defaultValue="2026-09-17" defaultOpen />,
};

export const DayBounded: StoryObj<typeof DatePicker> = {
  render: args => (
    <DatePicker
      {...args}
      mode="day"
      defaultValue="2026-09-17"
      min="2026-09-07"
      max="2026-09-25"
      disabledPeriods={['2026-09-19', '2026-09-20']}
      defaultOpen
    />
  ),
};

const dayPresets = [
  { label: 'This week', range: { start: '2026-09-14', end: '2026-09-20' } },
  { label: 'Last week', range: { start: '2026-09-07', end: '2026-09-13' } },
  { label: 'This month', range: { start: '2026-09-01', end: '2026-09-30' } },
];

// A range of days, the same two presses the month range takes: a start, then an
// end, with the days between them shown as the span.
export const DayRange: StoryObj<typeof DatePicker> = {
  render: function DayRangeStory(args) {
    const [span, setSpan] = useState<DatePickerRange>({ start: '2026-09-07', end: '2026-09-18' });
    return (
      <DatePicker
        {...args}
        mode="day-range"
        range={span}
        onRangeChange={setSpan}
        presets={dayPresets}
        defaultOpen
      />
    );
  },
};

// A day range against bounds and blocked days: the span runs over a blocked day
// — which stays in the range and says so, and only goes bare — and a shortcut
// the bounds leave nothing of is off.
export const DayRangeBounded: StoryObj<typeof DatePicker> = {
  render: function DayRangeBoundedStory(args) {
    const [span, setSpan] = useState<DatePickerRange>({ start: '2026-09-07', end: '2026-09-18' });
    return (
      <DatePicker
        {...args}
        mode="day-range"
        range={span}
        onRangeChange={setSpan}
        presets={dayPresets}
        min="2026-09-03"
        max="2026-09-25"
        disabledPeriods={['2026-09-12', '2026-09-13']}
        defaultOpen
      />
    );
  },
};

// The four modes side by side. None of them is labelled: the trigger's own
// text is the control's name, because a word in front of "Apr 2026 – Aug 2026"
// can only say what the value already says.
export const EveryMode: StoryObj<typeof DatePicker> = {
  render: args => (
    <div style={{ display: 'grid', gap: 'var(--space-3)', justifyItems: 'start' }}>
      <DatePicker {...args} defaultValue="2026-08" />
      <DatePicker {...args} mode="day" defaultValue="2026-09-17" />
      <DatePicker {...args} mode="range" defaultRange={{ start: '2026-04', end: '2026-08' }} />
      <DatePicker {...args} mode="day-range" defaultRange={{ start: '2026-09-07', end: '2026-09-18' }} />
    </div>
  ),
};

export const Empty: StoryObj<typeof DatePicker> = {
  render: args => <DatePicker {...args} ariaLabel="Reporting month" />,
};

// The pair, so the disabled trigger is read against the enabled one. The
// caption is in the story rather than a decorator, because the contrast gate
// calls render() and not the decorators around it, and a disabled control's own
// words are skipped by it.
export const Disabled: StoryObj<typeof DatePicker> = {
  render: args => (
    <div style={{ display: 'grid', gap: 'var(--space-3)', justifyItems: 'start' }}>
      <p style={{ margin: 0, fontSize: 'var(--text-sm)' }}>Enabled, then disabled.</p>
      <DatePicker {...args} defaultValue="2026-08" />
      <DatePicker {...args} defaultValue="2026-08" disabled />
    </div>
  ),
};

// Keyboard-only use, shown rather than described: the panel is open on the
// chosen month, and the keys that move the grid are listed beside it.
export const Keyboard: StoryObj<typeof DatePicker> = {
  render: args => (
    // Two columns, because the open panel floats over whatever is under it and
    // the keys have to stay readable beside the grid they describe. The row wraps,
    // so where two 300px columns and their gap do not fit, the keys go below and a
    // phone does not scroll sideways. A wrapping row and not an auto-fit grid: the
    // centred canvas sizes the story to its content, and auto-fit then makes one track.
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-6)', alignItems: 'flex-start' }}>
      <div style={{ width: 300, maxWidth: '100%' }}>
        <DatePicker {...args} defaultValue="2026-08" defaultOpen />
      </div>
      <ul style={{ flex: '1 1 300px', margin: 0, paddingInlineStart: 'var(--space-5)', fontSize: 'var(--text-sm)', display: 'grid', gap: 'var(--space-2)' }}>
        <li>Left and Right move one month; Up and Down move one row.</li>
        <li>Home and End go to the ends of the row.</li>
        <li>Page Up and Page Down change the year.</li>
        <li>Enter or Space picks; Esc closes and returns to the trigger.</li>
      </ul>
    </div>
  ),
};

// The phone layout: the panel is the kit's bottom drawer, so it arrives with a
// scrim, a close control and a focus trap, and the shortcuts sit above the grid.
// `sheet` is passed rather than left to the viewport so the gates that mount
// this story in JSDOM — which has no matchMedia — measure the sheet and not the
// popover.
export const Phone: StoryObj<typeof DatePicker> = {
  globals: { viewport: { value: 'phone', isRotated: false } },
  render: function PhoneStory(args) {
    const [span, setSpan] = useState<DatePickerRange>({ start: '2026-04', end: '2026-08' });
    return (
      <DatePicker
        {...args}
        sheet
        mode="range"
        range={span}
        onRangeChange={setSpan}
        presets={presets}
        defaultOpen
      />
    );
  },
};

// The same sheet in day mode, where the grid is the taller of the two.
export const PhoneDay: StoryObj<typeof DatePicker> = {
  globals: { viewport: { value: 'phone', isRotated: false } },
  render: args => <DatePicker {...args} sheet mode="day" defaultValue="2026-09-17" defaultOpen />,
};

// A six-week month with the chosen day in the last week: the sheet opens scrolled to it. #835
export const PhoneDayLastWeek: StoryObj<typeof DatePicker> = {
  globals: { viewport: { value: 'phone', isRotated: false } },
  render: args => <DatePicker {...args} sheet mode="day" defaultValue="2026-08-31" defaultOpen />,
};

// Last year's shortcuts against this year's bounds, so every chip is switched off. The
// row still scrolls, and with no chip left to take the stop the scrollport takes it —
// the state its focus band is for. why: docs/foundations.md#the-focus-ring
const stalePresets = [
  { label: 'Q1 2025', range: { start: '2025-01', end: '2025-03' } },
  { label: 'Q2 2025', range: { start: '2025-04', end: '2025-06' } },
  { label: 'Q3 2025', range: { start: '2025-07', end: '2025-09' } },
  { label: 'Q4 2025', range: { start: '2025-10', end: '2025-12' } },
];

export const PhoneShortcutsAllOff: StoryObj<typeof DatePicker> = {
  globals: { viewport: { value: 'phone', isRotated: false } },
  render: function PhoneShortcutsAllOffStory(args) {
    const [span, setSpan] = useState<DatePickerRange>({ start: '2026-04', end: '2026-08' });
    return (
      <DatePicker {...args} sheet mode="range" range={span} onRangeChange={setSpan}
        presets={stalePresets} min="2026-01" max="2026-12" defaultOpen />
    );
  },
};

// A day range in the sheet, with its shortcuts above the grid.
export const PhoneDayRange: StoryObj<typeof DatePicker> = {
  globals: { viewport: { value: 'phone', isRotated: false } },
  render: function PhoneDayRangeStory(args) {
    const [span, setSpan] = useState<DatePickerRange>({ start: '2026-09-07', end: '2026-09-18' });
    return (
      <DatePicker {...args} sheet mode="day-range" range={span}
        onRangeChange={setSpan} presets={dayPresets} defaultOpen />
    );
  },
};

// Inside a Field, the sheet's title is the field's label: the sheet covers the field, so
// the reader still sees which date the calendar sets. #832
export const SheetInField: StoryObj<typeof DatePicker> = {
  globals: { viewport: { value: 'phone', isRotated: false } },
  render: args => <Field label="Due date">{({ id }) => (
    <DatePicker {...args} id={id} sheet defaultValue="2026-08" defaultOpen />
  )}</Field>,
};

// Escape in the open calendar closes only the calendar; the dialog stays. #832
export const InModal: StoryObj<typeof DatePicker> = {
  render: args => {
    const [open, setOpen] = useState(true);
    return <Modal open={open} title="Edit invoice" onClose={() => setOpen(false)}>
      <Field label="Due date">{({ id }) => <DatePicker {...args} id={id} defaultValue="2026-08" defaultOpen />}</Field>
    </Modal>;
  },
};

// The last field of a Drawer form, at the end of a body that scrolls: the panel opens over
// the body and its footer, as a Dropdown panel does, and shows in full. `fields` is how many
// text fields come before the picker, and `mode` is the picker's own. #1006
export const InDrawer: StoryObj<{ fields: number; mode: 'month' | 'day' }> = {
  args: { fields: 6, mode: 'month' },
  parameters: { layout: 'fullscreen' },
  render: ({ fields, mode }) => {
    const [open, setOpen] = useState(true);
    const close = () => setOpen(false);
    return <Drawer open={open} title="Edit product" onClose={close} footer={<Button variant="primary" onClick={close}>Save</Button>}>
      <div style={{ display: 'grid', gap: 'var(--space-4)' }}>
        {Array.from({ length: Number(fields) }, (_, i) => <TextField key={i} label={i ? `Detail ${i}` : 'Name'} />)}
        <Field label="Expected from">{({ id }) => (
          <DatePicker id={id} mode={mode} today={TODAY} defaultValue={mode === 'day' ? '2026-09-15' : '2026-09'} />
        )}</Field>
      </div>
    </Drawer>;
  },
};
