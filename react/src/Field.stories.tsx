import type { Meta, StoryObj } from '@storybook/react';
import type { ReactNode } from 'react';
import { Field, TextField, TextArea, SelectField, FileField } from './Field';
import { Card } from './primitives/Card';
import { Checkbox, CheckList } from './Checkbox';
import { Dropdown } from './Dropdown';
import { DatePicker } from './DatePicker';
import { CopyButton } from './FieldAction';
import { KeyValueList } from './KeyValueList';

// Every specimen sits on the card, for the reason the vanilla Inputs gallery gives
// since #556: a field's own paint IS --surface, so on the page ground an inert one
// has nothing left to show, and the Disabled story below read as empty space. On the
// card the edge is what draws it; react/src/field-ground.test.tsx records that edge.
//
// The card is in each render rather than in the decorator on purpose. That gate calls
// renders and not decorators, so a surface left in a decorator would be unmeasured.
const onCard = (body: ReactNode) => <Card>{body}</Card>;

// The decorator carries width only. The card's own padding is --space-6 a side, so
// the panel width is widened by both of them and the field keeps the measure it had.
const meta: Meta = { id: 'react-fields', title: 'Components/Fields', decorators: [(Story, context) => context.parameters.layout === 'fullscreen' ? <Story /> : <div style={{ maxWidth: 'calc(var(--panel-md) + var(--space-6) * 2)' }}><Story /></div>] };
export default meta;

export const Text: StoryObj = { render: () => onCard(<TextField label="Project name" placeholder="Example project" hint="Use a name your team knows." required />) };
export const Number: StoryObj = { render: () => onCard(<TextField label="Weight" type="number" unit="kg" defaultValue={12} />) };
export const Email: StoryObj = { render: () => onCard(<TextField label="Email" type="email" placeholder="name@example.com" />) };
export const Multiline: StoryObj = { render: () => onCard(<TextArea label="Notes" hint="Add details for your team." />) };
export const Select: StoryObj = { render: () => onCard(<SelectField label="Currency"><option>EUR</option><option>USD</option></SelectField>) };
export const Fill: StoryObj = { name: 'Fill', parameters: { layout: 'fullscreen' }, render: () => formPage(<div className="ui-stack">
  <SelectField label="Currency" fill><option value="">Choose…</option><option>EUR</option><option>USD</option></SelectField>
  <Field label="Due date" fill>{control => <DatePicker {...control} mode="day" />}</Field>
</div>, 'md') };
export const File: StoryObj = { render: () => onCard(<FileField label="Attachment" accept=".pdf" hint="PDF, up to 5 MB. The application checks the file before upload." />) };
export const CheckboxList: StoryObj = { render: () => onCard(<CheckList legend="Notify me about">
  <Checkbox label="Invoices" hint="A message when an invoice is issued or paid." defaultChecked />
  <Checkbox label="Weekly summary" hint="Totals for the week, sent on Monday." />
  <Checkbox label="Product news" />
  <Checkbox label="Security alerts" hint="Always on for the workspace owner." defaultChecked disabled />
</CheckList>) };
// #979: one choice as a plain list, and both forms as blocks with a second line.
export const RadioList: StoryObj = { render: () => onCard(<CheckList legend="Payout plan">
  <Checkbox type="radio" name="plan-list" label="Weekly" defaultChecked />
  <Checkbox type="radio" name="plan-list" label="Monthly" />
  <Checkbox type="radio" name="plan-list" label="On request" disabled />
</CheckList>) };
export const RadioBlocks: StoryObj = { render: () => onCard(<CheckList legend="Payout plan" appearance="blocks">
  <Checkbox type="radio" name="plan-blocks" label="Weekly" hint="Every Monday, for the week before." defaultChecked />
  <Checkbox type="radio" name="plan-blocks" label="Monthly" hint="On the first working day of the month." />
  <Checkbox type="radio" name="plan-blocks" label="On request" hint="Available from 500 EUR." disabled />
</CheckList>) };
export const CheckboxBlocks: StoryObj = { render: () => onCard(<CheckList legend="Notify me about" appearance="blocks">
  <Checkbox label="Invoices" hint="A message when an invoice is issued or paid." defaultChecked />
  <Checkbox label="Weekly summary" hint="Totals for the week, sent on Monday." />
  <Checkbox label="Product news" />
</CheckList>) };
export const Invalid: StoryObj = { render: () => onCard(<div style={{ display: 'grid', gap: 20 }}>
  <TextField label="Project name" error="Enter a project name." required />
  <TextArea label="Notes" error="Enter a note." />
  <SelectField label="Currency" error="Choose a currency."><option value="">Choose…</option><option>EUR</option></SelectField>
  <FileField label="Attachment" error="Choose a PDF smaller than 5 MB. The file you chose is 7.4 MB, so the upload did not start." />
</div>) };
export const Disabled: StoryObj = { render: () => onCard(<div style={{ display: 'grid', gap: 20 }}>
  <TextField label="Project name" defaultValue="Example project" disabled />
  <TextArea label="Notes" defaultValue="Draft" disabled />
  <SelectField label="Currency" disabled><option>EUR</option></SelectField>
  <FileField label="Attachment" disabled />
</div>) };
export const Hover: StoryObj = { ...Text };
export const Focus: StoryObj = { render: () => onCard(<TextField label="Project name" autoFocus />) };
export const DragOver: StoryObj = { ...File, play: async ({ canvasElement }) => {
  canvasElement.querySelector('.ui-file')!.dispatchEvent(new Event('dragover', { bubbles: true, cancelable: true }));
} };
export const HasFile: StoryObj = { render: () => onCard(<FileField label="Attachment" accept=".pdf"
  files={[
    { name: 'brand-guide.pdf', kind: 'document', status: 'done', size: '1.2 MB' },
    { name: 'poster-final.png', kind: 'image', status: 'uploading', progress: 70, size: '3.4 MB' },
  ]}
  limit={10} onRemoveAll={() => {}} />) };
export const FileFailed: StoryObj = { name: 'File failed', render: () => onCard(<FileField label="Attachment" accept=".pdf"
  files={[
    { name: 'brand-guide.pdf', kind: 'document', status: 'done', size: '1.2 MB' },
    { name: 'poster-final.png', kind: 'image', status: 'error', size: '14.2 MB', error: 'Larger than 10 MB' },
    { name: 'quarterly-report.pdf', kind: 'document', status: 'error', size: '820 KB', error: 'Lost connection', retryable: true },
  ]}
  limit={10} onRetry={() => {}} onRemove={() => {}} />) };
export const CompactFile: StoryObj = { name: 'Compact file', render: () => onCard(<FileField label="CV" compact accept=".pdf,.docx" hint="PDF or DOCX, up to 5 MB." />) };

export const Password: StoryObj = { render: () => onCard(<TextField label="Password" type="password" autoComplete="current-password" icon="lock" required />) };
export const Search: StoryObj = { render: () => onCard(<TextField label="Search components" type="search" placeholder="Search components…" icon="search" />) };
// A field action is one glyph at the end of the field: show, clear or copy its value. #979
export const FieldActions: StoryObj = { name: 'Field actions', render: () => onCard(<div className="ui-stack">
  <TextField label="Password" type="password" action="reveal" autoComplete="current-password" defaultValue="demo-lantern-42" />
  <TextField label="Recipient" action="clear" defaultValue="Northwind Supply" />
  <TextField label="Payment link" action="copy" defaultValue="pay.example.test/demo-1042" readOnly />
  <TextField label="Search components" type="search" icon="search" action="clear" defaultValue="Buttons" />
</div>) };
export const FieldActionsDisabled: StoryObj = { name: 'Field actions, disabled', render: () => onCard(<div className="ui-stack">
  <TextField label="Password" type="password" action="reveal" defaultValue="demo-lantern-42" disabled />
  <TextField label="Payment link" action="copy" defaultValue="pay.example.test/demo-1042" disabled />
</div>) };
// Fields side by side, as many as fit at 12rem each. A 12rem wider than the row, as with a
// large browser text size on a phone, shrinks to the row.
const fieldRow = (fields: ReactNode) => <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(12rem, 100%), 1fr))', gap: 'var(--space-5)' }}>{fields}</div>;
// A card of a set panel width on the page. The story runs full screen, so the centred layout
// does not shrink a row of fields to one column.
const formPage = (body: ReactNode, panel: 'md' | 'lg', title?: string) => <div style={{ padding: 'var(--space-10) var(--space-6)' }}><div style={{ maxWidth: `calc(var(--panel-${panel}) + var(--space-6) * 2)` }}><Card title={title}>{body}</Card></div></div>;
export const MessageBox: StoryObj = { name: 'Message box', parameters: { layout: 'fullscreen' }, render: () => formPage(<TextArea ariaLabel="Message" placeholder="Message" />, 'md', 'New message') };
// A short text inside the field, before or after the value, and the copy glyph after a value. #979
export const TextBeforeAndAfter: StoryObj = { name: 'Text before and after', parameters: { layout: 'fullscreen' }, render: () => formPage(<div className="ui-stack">
  {fieldRow(<>
    <TextField label="Amount" before="$" inputMode="decimal" autoComplete="off" defaultValue="1,240.00" />
    <TextField label="Fee" after="%" inputMode="decimal" autoComplete="off" defaultValue="12.5" />
  </>)}
  <TextField label="Payment link" action="copy" defaultValue="pay.example.test/demo-1042" readOnly />
</div>, 'md') };
export const TextBeforeAndAfterStates: StoryObj = { name: 'Text before and after, states', parameters: { layout: 'fullscreen' }, render: () => formPage(<div className="ui-stack">
  {fieldRow(<>
    <TextField label="Amount" before="$" inputMode="decimal" defaultValue="0.00" error="Enter an amount above 0." />
    <TextField label="Fee" after="%" inputMode="decimal" defaultValue="120" error="Enter a fee up to 100." />
  </>)}
  {fieldRow(<>
    <TextField label="Amount" before="$" defaultValue="1,240.00" disabled />
    <TextField label="Fee" after="%" defaultValue="12.5" disabled />
  </>)}
  <TextField label="Website" icon="link" before="https://" defaultValue="pay.example.test" readOnly />
</div>, 'md') };
// A value the reader cannot edit takes the copy glyph right after it.
export const CopyAfterValue: StoryObj = { name: 'Copy after a value', render: () => onCard(<KeyValueList rows={[
  { label: 'Account', value: <>DE00 0000 0000 0000 0000 00<CopyButton label="Account" value="DE00000000000000000000" /></> },
  { label: 'Reference', value: <>INV-2041<CopyButton label="Reference" value="INV-2041" /></> },
]} />) };
export const Composed: StoryObj = { render: () => onCard(<Field label="Due date" hint="Use the delivery date." required>{control => <input {...control} className="ui-input" type="date" />}</Field>) };

export const TextFields: StoryObj = { parameters: { layout: 'fullscreen' }, render: () => <div style={{ padding: 'var(--space-10)', minHeight: '100vh' }}><div style={{ maxWidth: 'calc(var(--panel-md) + var(--space-6) * 2)' }}>{onCard(<div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
  <TextField label="Work email" type="email" placeholder="you@example.com" icon="mail" required hint="Use your work email address." />
  <TextField label="Agent name" placeholder="e.g. Research bot" />
  <TextField label="Password" type="password" defaultValue="demo123" icon="lock" required />
  <TextField label="API token" defaultValue="demo-revoked-token" error="This token has already been revoked." />
  <TextField label="Disabled" placeholder="Read only" disabled />
</div>)}</div></div> };
export const AdornedStates: StoryObj = { render: () => onCard(<div style={{ display: 'grid', gap: 'var(--space-5)' }}>
  <TextField label="Search components" type="search" icon="search" placeholder="Search components…" />
  <TextField label="Unavailable search" type="search" icon="search" defaultValue="Buttons" disabled />
  <TextField label="Password" type="password" icon="lock" hint="Use your account password." error="Enter your password." required />
  <TextField label="Weight" type="number" icon="cube" unit="kg" defaultValue={12} />
</div>) };
const OWNERS = [{ label: 'Avery Example', value: 'avery' }, { label: 'Jordan Example', value: 'jordan' }];
export const DropdownControl: StoryObj = { render: () => onCard(<div style={{ display: 'grid', gap: 20 }}>
  <Field label="Owner" hint="The person who answers for this project.">{control => <Dropdown {...control} variant="select" items={OWNERS} value="Avery Example" />}</Field>
  <Field label="Reviewer" error="That option is no longer available. Choose another.">{control => <Dropdown {...control} variant="select" items={OWNERS} placeholder="Choose a reviewer" />}</Field>
</div>) };
// A text input, a dropdown and a date picker side by side: in a field all three take
// the input's height. The input has the field corner, and the triggers keep the pill. #812, #836
// Full screen like TextFields, so the centred layout does not shrink the row to one column.
const formRow = (fields: ReactNode) => formPage(fieldRow(fields), 'lg');
export const FormRow: StoryObj = { parameters: { layout: 'fullscreen' }, render: () => formRow(<>
  <TextField label="Task" defaultValue="Pay the studio invoice" />
  <Field label="Owner">{control => <Dropdown {...control} variant="select" items={OWNERS} value="Avery Example" selectedValue="avery" />}</Field>
  <Field label="Due">{control => <DatePicker {...control} mode="day" defaultValue="2026-11-20" />}</Field>
  <Field label="Reviewer">{control => <Dropdown {...control} variant="select" items={OWNERS} placeholder="Choose a reviewer" disabled />}</Field>
</>) };
// Field marks the text input and the date trigger invalid and links each error. #835
export const FormRowInvalid: StoryObj = { parameters: { layout: 'fullscreen' }, render: () => formRow(<>
  <TextField label="Task" error="Enter a task name." />
  <Field label="Due" error="Choose a date after 23 November 2026.">{control => <DatePicker {...control} mode="day" defaultValue="2026-11-20" />}</Field>
  <Field label="Owner" error="That option is no longer available.">{control => <Dropdown {...control} variant="select" items={OWNERS} placeholder="Choose an owner" />}</Field>
</>) };
// A long value keeps one line and ends with an ellipsis, so the trigger stays as high as
// the input beside it. #812
const OFFICES = [{ label: 'Northwind Studio, design and print office, third floor', value: 'northwind' }];
export const FormRowLongValue: StoryObj = { parameters: { layout: 'fullscreen' }, render: () => formRow(<>
  <TextField label="Task" defaultValue="Pay the studio invoice" />
  <Field label="Office">{control => <Dropdown {...control} variant="select" items={OFFICES} value={OFFICES[0].label} selectedValue="northwind" />}</Field>
</>) };
// The medium and large steps, so a page can see them side by side. A field in a card keeps
// its explicit size: the form promotion leaves the md and lg classes alone. #1103
export const Sizes: StoryObj = { parameters: { layout: 'fullscreen' }, render: () => formPage(<div className="ui-stack">
  {fieldRow(<>
    <TextField label="Medium field" size="md" placeholder="36px" />
    <SelectField label="Medium select" size="md"><option>EUR</option><option>USD</option></SelectField>
  </>)}
  {fieldRow(<>
    <TextField label="Large field" size="lg" placeholder="50px" />
    <SelectField label="Large select" size="lg"><option>EUR</option><option>USD</option></SelectField>
  </>)}
</div>, 'lg') };
