import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ReferenceLine } from 'recharts'
import { Upload, Trash2 } from 'lucide-react'
import { comparisonRows } from '../utils/companies.js'
import { money } from '../utils/analysis.js'

const COLORS = ['#14315c', '#0f766e', '#7c3aed', '#c2410c', '#0369a1', '#be185d']
const percent = v => `${Number(v).toFixed(1)}%`

export function CompanyBar({ companies, active, onSelect, onUpload, messages }) {
  return <div className="card companybar">
    <div className="filters">
      <label>Company <select value={active} onChange={e => onSelect(e.target.value)}>{companies.map(c => <option key={c.id} value={c.id}>{c.json.company}</option>)}</select></label>
      <label className="upload"><Upload size={16} /> Upload JSON
        <input type="file" accept=".json,application/json" multiple onChange={e => { onUpload([...e.target.files]); e.target.value = '' }} /></label>
    </div>
    <div aria-live="polite">{messages.map((m, i) => <p key={i} className={m.ok ? 'good' : 'bad'}>{m.text}</p>)}</div>
  </div>
}

export function Compare({ companies, picked, setPicked }) {
  const chosen = companies.filter(c => picked.includes(c.id))
  const toggle = id => setPicked(p => p.includes(id) ? p.filter(x => x !== id) : [...p, id])
  return <section id="compare"><h2>Compare companies</h2>
    <div className="filters">{companies.map(c => <label key={c.id}><input type="checkbox" checked={picked.includes(c.id)} onChange={() => toggle(c.id)} /> {c.json.company}</label>)}</div>
    {chosen.length < 2 ? <p>{companies.length < 2 ? 'Upload another company to compare.' : 'Select at least two companies.'}</p> : <>
      {chosen.map(c => { const n = c.d.issues.filter(i => i.severity === 'Critical').length; return n ? <p key={c.id}><span className="tag Critical">{c.json.company}: {n} critical data issue(s)</span></p> : null })}
      <div className="grid">{[['revenue', 'Revenue', money], ['profit', 'Profit', money], ['margin', 'Profit margin', percent]].map(([field, title, format]) =>
        <figure className="card" key={field}><h3>{title}</h3>
          <ResponsiveContainer width="100%" height={300}><BarChart data={comparisonRows(chosen, field)}>
            <CartesianGrid vertical={false} stroke="#e5e9f0" /><XAxis dataKey="year" fontSize={11} /><YAxis width={70} fontSize={11} tickFormatter={format} />
            <Tooltip formatter={v => format(v)} /><Legend /><ReferenceLine y={0} stroke="#475569" />
            {chosen.map(c => <Bar key={c.id} dataKey={c.id} name={c.json.company} fill={COLORS[companies.indexOf(c) % COLORS.length]} />)}
          </BarChart></ResponsiveContainer></figure>)}</div>
      <p>A gap means no usable figure for that year. It is not zero.</p>
    </>}
  </section>
}

export function Manage({ companies, onSelect, onRemove }) {
  return <section id="companies"><h2>Manage companies</h2>
    <ul className="card manage">{companies.map(c => <li key={c.id}>
      <span><b>{c.json.company}</b><br />{c.d.records.length} filings, {c.d.issues.length} data issues{c.id === 'demo' && ', demo company'}</span>
      <span><button onClick={() => { onSelect(c.id); window.scrollTo(0, 0) }}>View</button>
        {c.id !== 'demo' && <button className="bad" onClick={() => window.confirm(`Remove ${c.json.company}?`) && onRemove(c.id)}><Trash2 size={14} /> Remove</button>}</span>
    </li>)}</ul>
  </section>
}
