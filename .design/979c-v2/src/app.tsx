import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Button, Card, Chart, Dropdown, EmptyState, FilterBar, Icon, KeyValueList, ProposedValue, SearchField, Segmented, StatBand, TextField } from '../../../react/src';
import { Amount, CATEGORIES, COLUMNS, FILED, Ledger, TXS, eur, eurAxis, sums, useBar } from './shared';
import { ACCOUNT, CATEGORY, TYPE, DATE, PAYEE, Bar, ListChip, Panel, AmountFields, amountText, reversed, useFilters } from './bar';
import { Log } from './log';
import './days.css';

const pages = {
 't1a': ['Totals and charts', ['a', 'Equal figures before filters']],
 't1b': ['Suggested category', ['a', 'Bare checkmark']],
 't1c': ['Still table rows', ['a', 'Rows without an action']],
 't2a': ['Saved views', ['a', 'Named views above filters'], ['b', 'Compact view menu']],
 's1': ['Wizard steps', ['a', 'Compact step row'], ['b', 'Equal step cells']],
 't2b': ['Amount filter', ['a', 'Amount panel']],
 's4': ['Busy days', ['a', 'Wide day bars']],
 's2': ['Final check', ['a', 'Return to the step']],
 's3': ['Waiting step', ['a', 'Wait inside the step']],
 'menu': ['Category menu search', ['a', 'Room for option names']],
 'colour': ['Current step colour', ['a', 'Kit selected colours'], ['b', 'Accent fill']],
 'filters': ['More filters', ['a', 'One pick adds a filter']],
 'start': ['First start', ['a', 'Documentation as next step']],
} as const;
const key = (location.pathname.split('/').pop()?.replace('.html','') || 't1a') as keyof typeof pages;
const page = pages[key] || pages.t1a;
const choices = page.slice(1) as unknown as string[][];
function Totals() {
 const {bar,shown}=useBar(FILED); const {moneyIn,moneyOut,net}=sums(shown);
 const groups = CATEGORIES.map(label=>[label,-shown.filter(r=>r.category===label && r.amount<0).reduce((a,r)=>a+r.amount,0)] as const).filter(([,n])=>n);
 return <><StatBand variant="band" label="December totals" stats={[{label:'Money in',value:<Amount value={moneyIn}/>},{label:'Money out',value:<Amount value={moneyOut}/>},{label:'Net change',value:<Amount value={net}/>}]} />
 <div className="review-group">{bar}<Ledger rows={shown}/></div>
 <div className="review-charts"><Card title="Money out by category" elevation="flat"><Chart look="rows" title="Money out by category" table={false} periods={groups.map(([label])=>({label}))} series={[{id:'out',name:'Money out',tone:'accent',values:groups.map(([,n])=>n)}]} format={eur} formatAxis={eurAxis}/></Card>
 <Card title="Net change by month" elevation="flat"><Chart variant="line" table={false} title="Net change by month" periods={['Jul','Aug','Sep','Oct','Nov','Dec'].map(label=>({label}))} series={[{id:'net',name:'Net change',tone:'accent',values:[2140,3380,2915,4460,3720,net]}]} format={eur} formatAxis={eurAxis}/></Card></div></>;
}
function Category() {
 const [rows,setRows]=useState(TXS); const {bar,shown}=useBar(rows);
 const update=(name:string,patch:object)=>setRows(all=>all.map(row=>row.name===name?{...row,...patch}:row));
 return <div className="review-group">{bar}<Ledger rows={shown} columns={COLUMNS.map(col=>col.key!=='category'?col:{...col,render:(row:typeof TXS[number])=>row.proposed && !row.category?
 <ProposedValue applyVariant="ghost" ariaLabel={`Category for ${row.payee}`} items={CATEGORIES.map(label=>({label,value:label}))} proposed={row.proposed} onChange={value=>update(row.name,{category:String(value),proposed:undefined})} onDismiss={()=>update(row.name,{proposed:undefined})}/>:
 <Dropdown ghost size="sm" search ariaLabel={`Category for ${row.payee}`} placeholder="None" value={row.category||undefined} selectedValue={row.category||undefined} items={CATEGORIES.map(label=>({label,value:label}))} onSelect={value=>update(row.name,{category:String(value)})}/>})}/></div>;
}
function Still() {
 const {bar}=useBar([]);
 return <div className="review-group">{bar}<div role="region" aria-label="Empty transactions" tabIndex={0} className="ui-table-scroll"><table className="ui-table"><caption className="ui-sr">Transactions</caption><thead><tr>{COLUMNS.map(c=><th key={c.key} scope="col">{c.label}</th>)}</tr></thead><tbody>{[0,1,2].map(n=><tr key={n} aria-hidden="true">{COLUMNS.map(c=><td key={c.key}><span className="review-skeleton"/></td>)}</tr>)}</tbody></table></div><EmptyState icon="" title="No transactions yet" sub="Transactions appear here after a bank file is imported."/></div>;
}
function Views({variant}:{variant:string}) {
 const [views,setViews]=useState([{value:'all',label:'All transactions',values:{}},{value:'card',label:'Card spending',values:{account:'Card'}},{value:'sales',label:'Sales income',values:{category:'Sales'}}]);
 const [id,setId]=useState('all'); const [name,setName]=useState(''); const [saving,setSaving]=useState(false);
 const f=useFilters(); const pick=(next:string)=>{setId(next);f.setValues(views.find(v=>v.value===next)!.values);};
 const changed=JSON.stringify(f.values)!==JSON.stringify(views.find(v=>v.value===id)!.values);
 const chooser=variant==='a'?<Segmented label="Saved views" value={id} onChange={pick} options={views}/>:<Dropdown ghost search ariaLabel="Saved views" value={id} selectedValue={id} items={views} onSelect={v=>pick(String(v))}/>;
 return <><div className="review-row">{chooser}</div><div className="review-group"><div className="ui-toolbar">{f.search}<Bar filled={f.filled} onClear={()=>f.setValues({})}><ListChip filter={CATEGORY} value={f.values.category} onChange={v=>f.set('category',v)}/><ListChip filter={ACCOUNT} value={f.values.account} onChange={v=>f.set('account',v)}/></Bar>{changed&&<Button size="sm" variant="ghost" onClick={()=>setSaving(true)}>Save view</Button>}</div>
 {saving&&<form className="review-form review-field" onSubmit={e=>{e.preventDefault();const value=`saved-${views.length}`;setViews([...views,{value,label:name,values:f.values}]);setId(value);setSaving(false);}}><TextField label="View name" value={name} required onChange={e=>setName(e.target.value)}/><div className="review-row"><Button type="submit" variant="primary">Save</Button><Button variant="ghost" onClick={()=>setSaving(false)}>Cancel</Button></div></form>}
 <Ledger rows={f.shown}/></div></>;
}
function AmountFilter() {
 const f=useFilters(); const [draft,setDraft]=useState(f.values);
 return <div className="review-group"><div className="ui-toolbar">{f.search}<Bar filled={f.filled} onClear={()=>{f.setValues({});setDraft({});}}><ListChip filter={CATEGORY} value={f.values.category} onChange={v=>f.set('category',v)}/><Panel id="amount" label="Amount" title="Amount" text={amountText(f.values)} onClear={()=>{setDraft({});f.setValues({});}}><AmountFields values={draft} set={(id,v)=>{const next={...draft,[id]:v};setDraft(next);if(!reversed(next))f.setValues({...f.values,from:next.from,to:next.to});}}/></Panel></Bar></div><Ledger rows={f.shown}/></div>;
}
const names=['People','Limits','Rules','Check'];
function StepRow({step,onStep,variant='a',accent=false}:{step:number;onStep:(n:number)=>void;variant?:string;accent?:boolean}) {
 return <ol className={`review-steps ${variant==='b'?'review-spread':''}`} aria-label="Setup steps">{names.map((name,n)=><li key={name}><button className={`ui-nav__item review-step ${accent?'review-step--accent':''}`} aria-current={step===n?'step':undefined} aria-label={`${n+1}. ${name}, ${n<step?'Done':n===step?'Current':'To do'}`} onClick={()=>onStep(n)}><span className="review-mark" aria-hidden="true">{n<step?<Icon name="check"/>:n+1}</span><span className="review-step-text"><span>{name}</span><span className="review-state">{n<step?'Done':n===step?'Current':'To do'}</span></span></button></li>)}</ol>;
}
function Team({variant,final=false,accent=false}:{variant:string;final?:boolean;accent?:boolean}) {
 const [step,setStep]=useState(final?3:1); const [members,setMembers]=useState('Mara, Tomas, Ines'); const count=members.split(',').filter(x=>x.trim()).length; const [limit,setLimit]=useState('1000'); const [approver,setApprover]=useState('Mara'); const [sent,setSent]=useState(false);
 return <div className="review-group review-reading"><StepRow step={step} onStep={setStep} variant={variant} accent={accent}/><div className="review-form">
 {sent?<p role="status">Invites sent to {count} team members.</p>:<>{step===0?<TextField autoFocus={final} className="ui-input--lg" label="Team members" value={members} onChange={e=>setMembers(e.target.value)}/>:step===1?<div className="review-field"><TextField autoFocus={final} className="ui-input--lg" label="Monthly limit per member" before="EUR" inputMode="decimal" value={limit} onChange={e=>setLimit(e.target.value)}/></div>:step===2?<div className="review-field"><TextField autoFocus={final} className="ui-input--lg" label="Approver" value={approver} onChange={e=>setApprover(e.target.value)}/></div>:<KeyValueList form="settings" rows={[
 {label:'Team members',value:members,onEdit:()=>setStep(0)},
 {label:'Monthly limit',value:eur(Number(limit)),onEdit:()=>setStep(1)},
 {label:'Total each month',value:eur(Number(limit)*count)},
 {label:'Approver',value:approver,onEdit:()=>setStep(2)}]}/>}
 <div className="review-row">{step>0&&<Button size="lg" variant="ghost" onClick={()=>setStep(step-1)}>Back</Button>}<Button size="lg" variant="primary" disabled={!count||!limit||!Number.isFinite(Number(limit))||Number(limit)<0} onClick={()=>step===3?setSent(true):setStep(final?3:step+1)}>{step===3?'Send invites':final?'Return to check':'Next'}</Button></div></>}
 </div></div>;
}
function Waiting() {return <ol className="review-wait review-reading" aria-label="Account setup steps">
 <li className="review-wait-item"><span className="review-row"><Icon name="check"/>Company details: Done</span></li>
 <li className="review-wait-item"><span className="review-row"><Icon name="check"/>Documents: Done</span></li>
 <li className="review-wait-item" aria-current="step"><strong>Bank review: Waiting</strong><p>The bank checks your documents. A review takes 2 to 3 working days. An email tells you when it ends.</p></li>
 <li className="review-wait-item"><span className="review-muted">Sign the agreement: To do</span><p>The bank must finish its review before you can sign.</p><div><Button disabled>Sign</Button></div></li></ol>;}
function Menu() {const [value,setValue]=useState('Software');return <div className="review-menu"><Dropdown search defaultOpen ariaLabel="Category" value={value} selectedValue={value} panelClass="review-category-panel" items={[...CATEGORIES,'Professional services and subscriptions'].map(label=>({label,value:label}))} onSelect={v=>setValue(String(v))}/></div>;}
function More() {const f=useFilters();const all=[CATEGORY,ACCOUNT,DATE,TYPE,PAYEE];const held=all.filter(x=>['category','account'].includes(x.id)||x.id in f.values);return <div className="review-group"><div className="ui-toolbar">{f.search}<FilterBar size="sm" label="Filters" filters={held.map(x=>({...x,value:f.values[x.id]}))} add={[DATE,TYPE,PAYEE].map(x=>({...x,items:x.items.slice(1)}))} onAdd={(id,v)=>f.set(id,String(v??''))} onChange={(id,v)=>f.set(id,String(v??''))} onClear={()=>f.setValues({})}/></div><Ledger rows={f.shown}/></div>;}
function Start() {const [docs,setDocs]=useState(false);return docs?<div className="review-group review-reading"><h2>Prepare a bank file</h2><p>Export a CSV file from your bank. Include the date, payee, amount and currency.</p><a href="#a" onClick={()=>setDocs(false)}>Back to transactions</a></div>:<EmptyState icon="" title="No transactions yet" sub="Import a bank file to see your transactions." actions={<a href="#a/docs" onClick={()=>setDocs(true)}>Read the import guide</a>}/>;}
function Colours({variant}:{variant:string}) {const order=variant==='b'?[true,false]:[false,true];return <div className="review-charts">{order.map(accent=><section className="review-group" key={String(accent)} aria-label={accent?'Accent fill':'Kit selected colours'}><h2 className="proto-title">{accent?'Accent fill':'Kit selected colours'}</h2><Team variant="a" accent={accent}/></section>)}</div>;}
function App() {
 const [variant,setVariant]=useState(location.hash.slice(1).split('/')[0]||'a');
 useEffect(()=>{const run=()=>setVariant(location.hash.slice(1).split('/')[0]||'a');window.addEventListener('hashchange',run);return()=>window.removeEventListener('hashchange',run);},[]);
 const heading=['s1','s2','colour'].includes(key)?'Set up the team':key==='s3'?'Open the business account':key==='s4'?'Audit log':'Transactions';
 return <><nav className="review-bar" aria-label="Prototype variants"><span className="review-title">{page[0]}</span>{choices.map(([id,title])=><a key={id} href={`#${id}`} aria-current={variant===id?'page':undefined}>{title}</a>)}</nav><main className="review-body" key={variant}><div className="review-group"><h1>{heading}</h1></div>
 {key==='t1a'?<Totals/>:key==='t1b'?<Category/>:key==='t1c'?<Still/>:key==='t2a'?<Views variant={variant}/>:key==='t2b'?<AmountFilter/>:key==='s4'?<Log layout="b" state="all"/>:key==='s3'?<Waiting/>:key==='menu'?<Menu/>:key==='filters'?<More/>:key==='start'?<Start/>:key==='colour'?<Colours variant={variant}/>:<Team variant={variant} final={key==='s2'}/>}
 </main></>;
}
createRoot(document.getElementById('root')!).render(<App/>);
