import { useState } from 'react';
import { EmptyState } from '../EmptyState';
import { Field } from '../Field';
import { Modal } from '../Modal';
import { Button } from '../primitives/Button';
import { Card } from '../primitives/Card';

type Row = { key: number; name: string };
type RepositoriesModalProps = { open: boolean; repositories: readonly string[]; onClose: () => void; onSave: (repositories: string[]) => void };

function RepositoryRows({ rows, onEdit, onRemove }: { rows: Row[]; onEdit: (key: number, name: string) => void; onRemove: (key: number) => void }) {
  return <Field label="Repositories">{control => <div role="group" aria-labelledby={`${control.id}-label`}>
    <Card elevation="flat" rows="space">
      {rows.map((row, at) => <div className="ui-card__row" key={row.key}>
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) auto', alignItems: 'center', gap: 'var(--space-3)', width: '100%' }}>
          <input className="ui-input" id={at === 0 ? control.id : undefined} aria-label={`Repository ${at + 1}`} placeholder="owner/repository"
            value={row.name} onChange={event => onEdit(row.key, event.target.value)} />
          <div className="ui-toolbar"><Button variant="ghost-danger" icon="x" iconOnly aria-label={`Remove ${row.name.trim() || `repository ${at + 1}`}`} onClick={() => onRemove(row.key)} /></div>
        </div>
      </div>)}
    </Card>
  </div>}</Field>;
}

export function RepositoriesModal({ open, repositories, onClose, onSave }: RepositoriesModalProps) {
  const [rows, setRows] = useState<Row[]>(() => repositories.map((name, key) => ({ key, name })));
  const [shown, setShown] = useState(open);
  if (open !== shown) {
    setShown(open);
    setRows(repositories.map((name, key) => ({ key, name })));
  }
  const add = () => setRows(now => [...now, { key: Math.max(-1, ...now.map(row => row.key)) + 1, name: '' }]);
  const addRow = <Button icon="plus" onClick={add}>Add row</Button>;
  return <Modal open={open} title="Edit repositories" onClose={onClose}
    footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button>
      <Button variant="primary" onClick={() => onSave(rows.map(row => row.name.trim()).filter(Boolean))}>Save</Button></>}>
    {rows.length
      ? <div className="ui-stack">
        <RepositoryRows rows={rows} onEdit={(key, name) => setRows(now => now.map(row => row.key === key ? { ...row, name } : row))}
          onRemove={key => setRows(now => now.filter(row => row.key !== key))} />
        <div>{addRow}</div>
      </div>
      : <EmptyState title="No repositories" sub="" icon="folder" actions={addRow} />}
  </Modal>;
}

export function Repositories({ initial = ['acme/web', 'acme/api', 'acme/docs'], defaultOpen = true }: { initial?: string[]; defaultOpen?: boolean }) {
  const [saved, setSaved] = useState(initial);
  const [open, setOpen] = useState(defaultOpen);
  const edit = <Button onClick={() => setOpen(true)}>Edit</Button>;
  return <main className="ui-app__main">
    <div className="ui-card-stack">
      <h1 className="ui-page-title">Repositories</h1>
      <Card elevation="flat" rows="space">
        {saved.length
          ? saved.map((name, at) => <div className="ui-card__row" key={at}>{name}</div>)
          : <EmptyState title="No repositories" sub="" icon="folder" actions={edit} />}
      </Card>
      {saved.length > 0 && <div>{edit}</div>}
    </div>
    <RepositoriesModal open={open} repositories={saved} onClose={() => setOpen(false)}
      onSave={names => { setSaved(names); setOpen(false); }} />
  </main>;
}
