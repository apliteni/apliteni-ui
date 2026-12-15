import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { Drawer } from './Drawer';
import { TextField } from './Field';
import { DrawerSection, KeyValueList } from './KeyValueList';
import { Badge } from './primitives/Badge';
import { Button } from './primitives/Button';

const meta: Meta<typeof Drawer> = { id: 'react-drawer', title: 'Components/Drawer', component: Drawer };
export default meta;

// The shape #272 was reported on: a transaction opened from a table, against the right edge.
export const Playground: StoryObj<typeof Drawer> = {
  render: () => {
    const [open, setOpen] = useState(true);
    return (
      <>
        <Button variant="primary" onClick={() => setOpen(true)}>Open</Button>
        <Drawer open={open} title="Transaction" onClose={() => setOpen(false)}
          footer={(
            <>
              <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
              <Button variant="primary" onClick={() => setOpen(false)}>Save</Button>
            </>
          )}>
          <div className="ui-field">
            <label className="ui-field__label" htmlFor="rx-drawer-demo-note">Note</label>
            <input id="rx-drawer-demo-note" className="ui-input" placeholder="e.g. Refund — duplicate charge" />
          </div>
        </Drawer>
      </>
    );
  },
};

export const LeftSmall: StoryObj<typeof Drawer> = {
  render: () => {
    const [open, setOpen] = useState(true);
    return (
      <>
        <Button variant="primary" onClick={() => setOpen(true)}>Open</Button>
        <Drawer open={open} side="left" size="sm" title="Filters" onClose={() => setOpen(false)}>
          <div className="ui-field">
            <label className="ui-field__label" htmlFor="rx-drawer-demo-status">Status</label>
            <select id="rx-drawer-demo-status" className="ui-select">
              <option>Any</option>
              <option>Settled</option>
              <option>Pending</option>
            </select>
          </div>
        </Drawer>
      </>
    );
  },
};

// The record's state after its title (#868): a short title, and a title of 60 characters that
// ends in an ellipsis before the badge.
const SOURCE = [{ label: 'Imported', value: '23 Nov 2026' }, { label: 'Expected', value: '25 Nov 2026' }];
const SCHEDULE = [{ label: 'Schedule', value: 'Daily' }, { label: 'Format', value: 'CAMT.053' }];
const StatusDrawer = ({ title }: { title: string }) => {
  const [open, setOpen] = useState(true);
  return (
    <>
      <Button variant="primary" onClick={() => setOpen(true)}>Open</Button>
      <Drawer open={open} title={title} onClose={() => setOpen(false)}
        status={<Badge variant="warn">Late</Badge>}
        headerActions={<Button size="sm">View imports</Button>}>
        <DrawerSection title="Import"><KeyValueList rows={SOURCE} /></DrawerSection>
        <DrawerSection title="Statement"><KeyValueList rows={SCHEDULE} /></DrawerSection>
      </Drawer>
    </>
  );
};
export const Status: StoryObj<typeof Drawer> = {
  render: () => <StatusDrawer title="Northwind Bank" />,
};
export const StatusLongTitle: StoryObj<typeof Drawer> = {
  render: () => <StatusDrawer title="Northwind Supply EUR operating account, daily bank statement" />,
};

// A body longer than the panel: it scrolls, and the footer stays at the panel's end (#887).
const SUPPLIER = ['Name', 'Legal name', 'Country', 'Currency', 'Payment terms', 'Account holder', 'IBAN', 'BIC',
  'Bank name', 'Street', 'City', 'Postcode', 'VAT number', 'Contact', 'Cost centre', 'Contract start', 'Contract end',
  'Notice period', 'Monthly limit', 'Note'];
export const LongForm: StoryObj<typeof Drawer> = {
  render: () => {
    const [open, setOpen] = useState(true);
    return (
      <>
        <Button variant="primary" onClick={() => setOpen(true)}>Open</Button>
        <Drawer open={open} title="New supplier" onClose={() => setOpen(false)}
          footer={(
            <>
              <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
              <Button variant="primary" onClick={() => setOpen(false)}>Save</Button>
            </>
          )}>
          <DrawerSection title="Supplier">
            <div className="ui-stack">
              {SUPPLIER.map((label) => <TextField key={label} label={label} />)}
            </div>
          </DrawerSection>
        </Drawer>
      </>
    );
  },
};
