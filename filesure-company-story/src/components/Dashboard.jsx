import { ArrowUp, Download, Building2, AlertTriangle, AlertOctagon, Info } from 'lucide-react'
import Charts from './Charts.jsx'
import FilingTable from './FilingTable.jsx'
import { insights, describe, money, pct, change, showDate } from '../utils/analysis.js'

const NAV = [['overview', 'Overview'], ['performance', 'Performance'], ['insights', 'Insights'], ['timeline', 'Timeline'], ['quality', 'Data quality'], ['filings', 'Filings'], ['compare', 'Compare'], ['companies', 'Companies']]
const ICON = { Critical: AlertOctagon, Warning: AlertTriangle, Information: Info }

function download(company, d, notes) {
  const text = [company, 'Company summary', '', ...d.series.map(s => s.missing ? `FY ${s.year}: no accounts` : `FY ${s.year}: revenue ${money(s.revenue)}, profit ${money(s.profit)}`),
    '', 'What the numbers tell us', ...notes.map(n => `${n.type}: ${n.text}`), '', 'Data quality', ...d.issues.map(i => `${i.severity}: ${i.title} (${i.affected}). ${i.detected} ${i.handled}`)].join('\n')
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }))
  a.download = `${company.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}-summary.txt`; a.click(); URL.revokeObjectURL(a.href)
}

export default function Dashboard({ json, d, controls, children }) {
  const filed = d.series.filter(s => !s.missing), last = filed.at(-1), prev = filed.at(-2)
  const inc = d.sorted.find(r => r.form === 'Incorporation')
  const notes = insights(d)
  const metrics = last ? [
    ['Latest revenue', money(last.revenue), `FY ${last.year}`],
    ['Latest profit', money(last.profit), `FY ${last.year}`, last.profit < 0 ? 'bad' : 'good'],
    ['Profit margin', last.margin == null ? 'n/a' : `${last.margin.toFixed(1)}%`, `FY ${last.year}`, last.margin < 0 ? 'bad' : 'good'],
    ['Revenue change', pct(prev ? change(last.revenue, prev.revenue) : null), prev ? `vs FY ${prev.year}. See data warning.` : 'No earlier year', prev && last.revenue < prev.revenue ? 'bad' : 'good']
  ] : []
  if (!d.jumps.length && metrics[3] && prev) metrics[3][2] = `vs FY ${prev.year}`

  return <>
    <header className="top" id="top"><a href="#top"><Building2 size={20} /> FileSure</a>
      <button onClick={() => download(json.company, d, notes)}><Download size={16} /> Download summary</button></header>
    <nav aria-label="Sections">{NAV.map(([id, l]) => <a key={id} href={`#${id}`}>{l}</a>)}</nav>
    <main>
      {controls}
      <section id="overview">
        <h1>{json.company}</h1>
        <p>{d.issues.filter(i => i.severity === 'Critical').length} critical data issues need checking before these figures are relied on. {typeof json.note === 'string' && json.note}</p>
        <dl className="facts">
          <div><dt>Incorporated</dt><dd>{inc ? showDate(inc.date) : 'Not available'}</dd></div>
          <div><dt>Reporting period</dt><dd>{last ? `FY ${filed[0].year} to ${last.year}` : 'No accounts'}</dd></div>
          <div><dt>Filing records</dt><dd>{d.records.length} ({d.unique.length} unique)</dd></div>
          <div><dt>Years with accounts</dt><dd>{filed.length} of {d.series.length}</dd></div>
        </dl>
        <div className="grid four">{metrics.map(([l, v, n, tone]) => <div className="card" key={l}><h3>{l}</h3><strong className={tone}>{v}</strong><p>{n}</p></div>)}</div>
      </section>
      <section id="performance"><h2>Revenue and profit</h2>{filed.length ? <Charts series={d.series} /> : <p>No accounts to chart.</p>}</section>
      <section id="insights"><h2>What the numbers tell us</h2>
        <ul className="card">{notes.map(n => <li key={n.text}><b>{n.type}:</b> {n.text}</li>)}</ul></section>
      <section id="timeline"><h2>Company history</h2><p>Ordered by filing date, which may differ from when the event happened.</p>
        <ol className="timeline">{d.sorted.map(f => <li key={f.key}><time>{showDate(f.date)}</time><div><b>{f.form}</b> <small>{f.id}</small><p>{describe(f)}</p>{!f.date && <p className="bad">Invalid date: {f.filed}</p>}</div></li>)}</ol></section>
      <section id="quality"><h2>Data quality &amp; what we did</h2>
        <p>{['Critical', 'Warning', 'Information'].map(s => <span key={s} className={`tag ${s}`}>{d.issues.filter(i => i.severity === s).length} {s}</span>)}</p>
        <div className="grid two">{d.issues.map((i, n) => { const I = ICON[i.severity]; return <article key={n} className={`card issue ${i.severity}`}>
          <h3><I size={18} /> {i.title}</h3><span className={`tag ${i.severity}`}>{i.severity}</span> <small>{i.affected}</small>
          <p><b>Detected:</b> {i.detected}</p><p><b>What we did:</b> {i.handled}</p><p><b>Needs verification:</b> {i.verify ? 'Yes' : 'No'}</p></article> })}</div></section>
      <section id="filings"><h2>Filing explorer</h2><FilingTable records={d.records} issues={d.issues} /></section>
      {children}
    </main>
    <a className="up" href="#top" aria-label="Back to top"><ArrowUp size={20} /></a>
  </>
}
