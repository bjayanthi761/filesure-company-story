import { ResponsiveContainer, BarChart, Bar, LineChart, Line, ComposedChart, XAxis, YAxis, CartesianGrid, Tooltip, Legend, Cell, ReferenceLine } from 'recharts'
import { money } from '../utils/analysis.js'

const NAVY = '#14315c', GREEN = '#15803d', RED = '#b91c1c'
const axis = (series) => <XAxis dataKey="label" fontSize={11} interval={0} angle={-40} textAnchor="end" height={52} tickFormatter={v => v.replace(' (missing)', ' ✕')} />

function Card({ title, note, children }) {
  return <figure className="card"><figcaption><h3>{title}</h3><p>{note}</p></figcaption>
    <ResponsiveContainer width="100%" height={270}>{children}</ResponsiveContainer></figure>
}

export default function Charts({ series }) {
  const common = [
    <CartesianGrid key="g" vertical={false} stroke="#e5e9f0" />,
    <Tooltip key="t" formatter={v => money(v)} />, <Legend key="l" />, <ReferenceLine key="z" y={0} stroke="#475569" />
  ]
  const y = <YAxis width={70} fontSize={11} tickFormatter={money} />
  const profitCells = series.map(s => <Cell key={s.year} fill={s.profit < 0 ? RED : GREEN} />)
  return <div className="grid two">
    <Card title="Revenue trend" note="✕ marks a year with no accounts. The line breaks there.">
      <LineChart data={series}>{axis(series)}{y}{common}<Line dataKey="revenue" name="Revenue" stroke={NAVY} strokeWidth={2.5} connectNulls={false} /></LineChart>
    </Card>
    <Card title="Profit trend" note="Green is profit, red is loss.">
      <BarChart data={series}>{axis(series)}{y}{common}<Bar dataKey="profit" name="Profit" fill={GREEN}>{profitCells}</Bar></BarChart>
    </Card>
    <Card title="Revenue versus profit" note="Both on the same rupee scale.">
      <ComposedChart data={series}>{axis(series)}{y}{common}<Bar dataKey="revenue" name="Revenue" fill={NAVY} /><Bar dataKey="profit" name="Profit" fill={GREEN}>{profitCells}</Bar></ComposedChart>
    </Card>
    <Card title="Profit margin" note="Profit as a share of revenue.">
      <LineChart data={series}>{axis(series)}<YAxis width={45} fontSize={11} tickFormatter={v => `${v}%`} />
        <CartesianGrid vertical={false} stroke="#e5e9f0" /><Tooltip formatter={v => `${v.toFixed(1)}%`} /><Legend /><ReferenceLine y={0} stroke="#475569" />
        <Line dataKey="margin" name="Profit margin" stroke="#0f766e" strokeWidth={2.5} connectNulls={false} /></LineChart>
    </Card>
  </div>
}
