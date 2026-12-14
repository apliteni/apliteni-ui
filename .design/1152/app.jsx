import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Modal, Button, Card, TextField, EmptyState } from '@apliteni/apliteni-ui/react';
import '@apliteni/apliteni-ui/css';
import '@apliteni/apliteni-ui/react/css';
import './layout.css';
const query = new URLSearchParams(location.search);
document.documentElement.dataset.theme = query.get('theme') || 'light';
const initial = query.get('state') === 'empty' ? [] : ['acme/web', 'acme/api', 'acme/docs'];
function App() {
  const [variant, setVariant] = useState(query.get('variant') || 'a');
  const [saved, setSaved] = useState(initial);
  const [rows, setRows] = useState(initial);
  const [open, setOpen] = useState(query.has('variant'));
  const [status, setStatus] = useState('');
  const begin = (v, empty = false) => { setVariant(v); setRows(empty ? [] : saved); setOpen(true); };
  const add = () => setRows([...rows, '']);
  const edit = (index, value) => setRows(rows.map((row, at) => at === index ? value : row));
  const cancel = () => { setRows(saved); setOpen(false); setStatus('Changes cancelled'); };
  return <><main className="review ui-stack" hidden={open}>
    <h1>Edit repositories</h1>
    <p>Compare two list layouts. Changes stay in this preview.</p>
    <div className="ui-toolbar"><Button onClick={() => begin('a')}>A: Shared label</Button><Button onClick={() => begin('b')}>B: Row labels</Button></div>
    <div className="ui-toolbar"><Button onClick={() => begin('a', true)}>A: Empty</Button><Button onClick={() => begin('b', true)}>B: Empty</Button></div>
    <div className="ui-toolbar"><Button onClick={() => { document.documentElement.dataset.theme = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light'; }}>Switch theme</Button></div>
    <p role="status">{status}</p>
    </main><Modal open={open} title="Edit repositories" onClose={cancel} footer={<><Button variant="ghost" onClick={cancel}>Cancel</Button><Button variant="primary" onClick={() => { setSaved(rows); setOpen(false); setStatus('Repositories saved in this preview'); }}>Save</Button></>}>
      {rows.length ? <>
        <Card elevation="flat" rows="space">
          {variant === 'a' && <div className="ui-field__label" id="repositories-label">Repositories</div>}
          {rows.map((row, index) => <div className="ui-card__row" key={index}>
            <div className="edit-row">
              {variant === 'a' ? <div className="ui-tap"><input className="ui-input" aria-label={`Repository ${index + 1}`} value={row} onChange={event => edit(index, event.target.value)} placeholder="owner/repository" /></div>
                : <TextField size="md" label={`Repository ${index + 1}`} value={row} onChange={event => edit(index, event.target.value)} placeholder="owner/repository" />}
              <div className="remove-place ui-toolbar"><Button variant="ghost-danger" icon="trash" iconOnly title={`Remove repository ${index + 1}`} aria-label={`Remove repository ${index + 1}`} onClick={() => setRows(rows.filter((_, at) => at !== index))} /></div>
            </div>
          </div>)}
        </Card>
        <div><Button icon="plus" onClick={add}>Add row</Button></div>
      </> : <EmptyState title="No repositories" sub="" icon="folder" actions={<Button icon="plus" onClick={add}>Add row</Button>} />}
    </Modal>
  </>;
}
createRoot(document.getElementById('root')).render(<App />);
