import { useState } from 'react';
import { illo } from '@apliteni/apliteni-ui';
import { Badge, Button, Card, DataTable, KeyValueList, Modal, NumericValue } from '../../../../react/src';
import { Page, mount, useVariant } from '../shared';

type Payout = { name: string; sent: string; arrives: string; sales: number; amount: string; state: 'Paid' | 'On its way' };

const PAYOUTS: Payout[] = [
  { name: 'p1', sent: '14 Dec', arrives: '15 Dec', sales: 31, amount: '2,184.50', state: 'On its way' },
  { name: 'p2', sent: '11 Dec', arrives: '14 Dec', sales: 44, amount: '3,020.00', state: 'Paid' },
  { name: 'p3', sent: '10 Dec', arrives: '11 Dec', sales: 27, amount: '1,766.20', state: 'Paid' },
  { name: 'p4', sent: '9 Dec', arrives: '10 Dec', sales: 38, amount: '2,541.75', state: 'Paid' },
  { name: 'p5', sent: '8 Dec', arrives: '9 Dec', sales: 22, amount: '1,398.00', state: 'Paid' },
  { name: 'p6', sent: '7 Dec', arrives: '8 Dec', sales: 35, amount: '2,260.40', state: 'Paid' },
];

const COLUMNS = [
  { key: 'sent' as const, label: 'Sent', cell: 'title' as const },
  { key: 'arrives' as const, label: 'Arrives' },
  { key: 'sales' as const, label: 'Sales', num: true },
  { key: 'state' as const, label: 'Status', render: (row: Payout) => <Badge variant={row.state === 'Paid' ? 'success' : 'neutral'}>{row.state}</Badge> },
  { key: 'amount' as const, label: 'Amount', num: true, render: (row: Payout) => <NumericValue value={row.amount} unit="€" /> },
];

const FACTS = [
  { label: 'Schedule', value: 'Each working day' },
  { label: 'Cut-off', value: '17:00' },
  { label: 'Arrives', value: 'Next working day' },
  { label: 'Paid to', value: 'Main account' },
];

function App() {
  const variant = useVariant(['a', 'b']);
  const [open, setOpen] = useState(true);
  const close = () => setOpen(false);
  return <>
    <Page title="Payouts" tools={<Button variant="ghost" onClick={() => setOpen(true)}>How payouts work</Button>}>
      <Card elevation="flat"><DataTable columns={COLUMNS} rows={PAYOUTS} selectable={false} pager={false} scroll scrollLabel="Payouts" /></Card>
    </Page>
    <Modal open={open} title="How payouts work" onClose={close}>
      <div className="proto-split">
        <div className={`proto-split__text proto-type--${variant}`}>
          <p>Each working day we add up the sales that cleared before the cut-off and send them to your bank account as one payout.</p>
          <KeyValueList rows={FACTS} />
        </div>
        <div className="proto-split__action"><Button variant="primary" onClick={close}>Got it</Button></div>
        <div className="proto-split__picture" aria-hidden="true" dangerouslySetInnerHTML={{ __html: illo('invoices') }} />
      </div>
    </Modal>
  </>;
}

mount(App);
