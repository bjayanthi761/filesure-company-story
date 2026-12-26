import { Fragment, useState } from 'react'
import { describe, showDate } from '../utils/analysis.js'

export default function FilingTable({ records, issues }) {
  const [q, setQ] = useState(''), [form, setForm] = useState(''), [year, setYear] = useState('')
  const [asc, setAsc] = useState(true), [open, setOpen] = useState(null)
  const options = k => [...new Set(records.map(r => r[k]).filter(Boolean))].sort()
  const rows = records.filter(r => r.id.toLowerCase().includes(q.trim().toLowerCase())
    && (!form || r.form === form) && (!year || r.financial_year === year))
    .sort((a, b) => (asc ? 1 : -1) * (a.date || '9999').localeCompare(b.date || '9999'))
  const status = r => issues.filter(i => i.ids.includes(r.id) && !['Mixed financial units'].includes(i.title))
  return <div className="card">
    <div className="filters">
      <input aria-label="Search by filing ID" placeholder="Search filing ID" value={q} onChange={e => setQ(e.target.value)} />
      <select aria-label="Filing type" value={form} onChange={e => setForm(e.target.value)}><option value="">All types</option>{options('form').map(o => <option key={o}>{o}</option>)}</select>
      <select aria-label="Financial year" value={year} onChange={e => setYear(e.target.value)}><option value="">All years</option>{options('financial_year').map(o => <option key={o}>{o}</option>)}</select>
    </div>
    <div className="scroll"><table>
      <thead><tr><th>ID</th><th>Type</th><th><button onClick={() => setAsc(!asc)}>Date {asc ? '↑' : '↓'}</button></th><th>Year</th><th>Details</th><th>Data quality</th><th>Original</th></tr></thead>
      <tbody>{rows.map(r => <Fragment key={r.key}>
        <tr><td>{r.id}</td><td>{r.form}</td><td>{showDate(r.date)}</td><td>{r.financial_year || '–'}</td><td>{describe(r)}</td>
          <td>{status(r).length ? status(r).map(i => <span key={i.title} className={`tag ${i.severity}`}>{i.title}</span>) : 'No issue found'}</td>
          <td><button aria-expanded={open === r.key} onClick={() => setOpen(open === r.key ? null : r.key)}>{open === r.key ? 'Hide' : 'View'}</button></td></tr>
        {open === r.key && <tr><td colSpan="7"><pre>{JSON.stringify(r.raw, null, 2)}</pre></td></tr>}
      </Fragment>)}</tbody>
    </table></div>
    {!rows.length && <p>No filings match. Clear the search or filters.</p>}
  </div>
}
