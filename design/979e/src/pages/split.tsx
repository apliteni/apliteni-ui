import { useState } from 'react';
import { Button, KeyValueList, Modal } from '../../../../react/src';
import { Page, mount } from '../shared';
const rows = [{ label: 'Schedule', value: 'Each working day' }, { label: 'Cut-off', value: '17:00' }, { label: 'Arrives', value: 'Next working day' }, { label: 'Paid to', value: 'Main account' }];
function App() {
  const [open, setOpen] = useState(true);
  document.documentElement.dataset.picture = PROTO.variant;
  return <Page title="Check payout timing" disclosure={!open}><Button variant="ghost" onClick={() => setOpen(true)}>How payouts work</Button>
    <Modal open={open} title="How payouts work" onClose={() => setOpen(false)} art="invoices" footer={<Button variant="primary" onClick={() => setOpen(false)}>Got it</Button>}>
      <p>Each working day we add up the sales that cleared before the cut-off and send them to your bank account as one payout.</p>
      <KeyValueList form="strong" rows={rows} />
      <p className="ui-wizard__state">All data is fabricated.</p>
    </Modal></Page>;
}
mount(App);
