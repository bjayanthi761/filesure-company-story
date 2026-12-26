const UNITS = { rupees: 1, lakhs: 1e5, crores: 1e7 }

export function validate(json) {
  if (!json || !Array.isArray(json.filings)) throw new Error('filings.json needs a "filings" array.')
  if (typeof json.company !== 'string' || !json.company.trim()) throw new Error('Missing "company" name.')
  json.filings.forEach((f, i) => {
    const bad = m => { throw new Error(`Filing ${i + 1}: ${m}`) }
    if (!f || !f.id || typeof f.form !== 'string' || !f.form) bad('needs an "id" and a "form".')
    for (const [k, v] of Object.entries(f)) if (k !== 'directors' && v && typeof v === 'object') bad(`"${k}" must be a single value.`)
  })
  return json
}

export async function loadData(url = `${import.meta.env.BASE_URL}data/filings.json`) {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`Could not load filings (HTTP ${res.status}).`)
  return validate(await res.json())
}

// Accepts YYYY-MM-DD or DD/MM/YYYY; returns ISO, or null for impossible dates.
export function parseDate(s) {
  let m, y, mo, d
  if ((m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s))) [, y, mo, d] = m
  else if ((m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(s))) [, d, mo, y] = m
  else return null
  const iso = `${y}-${mo}-${d}`, t = new Date(iso)
  return !isNaN(t) && t.toISOString().startsWith(iso) ? iso : null
}

export const toINR = (v, unit) =>
  typeof v === 'number' && UNITS[unit] ? Math.round(v * UNITS[unit] * 100) / 100 : null

// Returns new objects; the source record is kept untouched in `raw`.
export const normalize = filings => filings.map((raw, i) => ({
  ...raw, raw, key: i, id: String(raw.id), date: parseDate(raw.filed),
  revenueINR: toINR(raw.revenue, raw.unit), profitINR: toINR(raw.profit, raw.unit)
}))

const signature = f => JSON.stringify(Object.entries({ ...f.raw, filed: f.date ?? f.raw.filed }).sort())

// Same ID and same content (after date normalisation) is counted once.
// Same ID with different content is kept and reported.
export function dedupe(records) {
  const groups = Map.groupBy ? Map.groupBy(records, r => r.id)
    : records.reduce((m, r) => m.set(r.id, [...(m.get(r.id) || []), r]), new Map())
  const unique = [], duplicates = []
  for (const [id, list] of groups) {
    const distinct = [...new Map(list.map(r => [signature(r), r])).values()]
    unique.push(...distinct)
    if (list.length > 1) duplicates.push({ id, count: list.length, conflicting: distinct.length > 1 })
  }
  return { unique, duplicates }
}

export const isRevised = f => /revised/i.test(f.raw.note || '')

export const isYear = y => /^\d{4}-\d{2}$/.test(y) && Number(y.slice(5)) === (Number(y.slice(0, 4)) + 1) % 100

// One accounts record per year: explicitly revised first, then latest filed.
export function selectAccounts(unique) {
  const byYear = {}
  for (const f of unique.filter(f => f.form === 'Accounts' && isYear(f.financial_year)))
    (byYear[f.financial_year] ||= []).push(f)
  return Object.keys(byYear).sort().map(year => {
    const all = byYear[year]
    const chosen = [...all].sort((a, b) =>
      isRevised(b) - isRevised(a) || (b.date || '').localeCompare(a.date || ''))[0]
    return { year, chosen, all }
  })
}
