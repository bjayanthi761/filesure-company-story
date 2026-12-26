import { useEffect, useState } from 'react'
import Dashboard from './components/Dashboard.jsx'
import { CompanyBar, Compare, Manage } from './components/Companies.jsx'
import { loadData } from './utils/data.js'
import { analyse } from './utils/analysis.js'
import { parseCompany, loadSaved, save } from './utils/companies.js'

// Each company is analysed on its own, so records never mix.
const build = (id, json) => ({ id, json, d: analyse(json) })
const MAX_BYTES = 2 * 1024 * 1024

export default function App() {
  const [companies, setCompanies] = useState(null)
  const [active, setActive] = useState('demo')
  const [messages, setMessages] = useState([])
  const [picked, setPicked] = useState([])
  const [error, setError] = useState('')

  useEffect(() => {
    loadData().then(json => setCompanies([build('demo', json), ...loadSaved().map(c => build(c.id, c.json))]))
      .catch(e => setError(e.message))
  }, [])

  if (error) return <main className="state" role="alert"><h1>The demo filings could not be read</h1><p>{error}</p><p>Check public/data/filings.json, then reload.</p></main>
  if (!companies) return <main className="state" role="status">Loading filings…</main>

  const update = list => {
    setCompanies(list)
    return save(list.filter(c => c.id !== 'demo'))
  }

  async function upload(files) {
    let list = companies
    const results = []
    for (const file of files) {
      try {
        if (file.size > MAX_BYTES) throw new Error('File is larger than 2 MB.')
        const json = parseCompany(await file.text(), list.map(c => c.json.company))
        const company = build(`c${Date.now()}${Math.random().toString(36).slice(2, 6)}`, json)
        list = [...list, company]
        setActive(company.id)
        results.push({ ok: true, text: `${file.name}: added ${json.company}. ${company.d.issues.length} data notes to review.` })
      } catch (e) { results.push({ ok: false, text: `${file.name}: ${e.message}` }) }
    }
    if (!update(list)) results.push({ ok: false, text: 'The browser could not save the uploads. They will be lost on reload.' })
    setMessages(results)
  }

  const remove = id => {
    update(companies.filter(c => c.id !== id))
    if (active === id) setActive('demo')
    setMessages([])
  }
  const current = companies.find(c => c.id === active) || companies[0]

  return <Dashboard key={current.id} json={current.json} d={current.d}
    controls={<CompanyBar companies={companies} active={current.id} onSelect={setActive} onUpload={upload} messages={messages} />}>
    <Compare companies={companies} picked={picked} setPicked={setPicked} />
    <Manage companies={companies} onSelect={setActive} onRemove={remove} />
  </Dashboard>
}
