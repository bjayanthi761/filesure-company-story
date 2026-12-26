import { validate } from './data.js'

const KEY = 'filesure.companies'
export const nameKey = n => n.trim().toLowerCase()

// Turns uploaded text into a company, or throws a message the user can act on.
export function parseCompany(text, existingNames = []) {
  let json
  try { json = JSON.parse(text.replace(/^\uFEFF/, '')) }
  catch (e) { throw new Error(`Invalid JSON. ${e.message}`) }
  validate(json)
  if (!json.filings.length) throw new Error('The "filings" array is empty.')
  if (existingNames.map(nameKey).includes(nameKey(json.company))) throw new Error(`"${json.company}" is already loaded. Remove it first to upload a new version.`)
  return json
}

export function loadSaved() {
  try {
    const names = []
    return JSON.parse(localStorage.getItem(KEY) || '[]').flatMap(c => {
      try { validate(c.json); names.push(c.json.company); return [c] } catch { return [] }
    })
  } catch { return [] }
}

// Returns false when the browser cannot store the data (full or blocked).
export function save(list) {
  try { localStorage.setItem(KEY, JSON.stringify(list.map(({ id, json }) => ({ id, json })))); return true }
  catch { return false }
}

export function comparisonRows(companies, field) {
  const years = [...new Set(companies.flatMap(c => c.d.series.map(s => s.year)))].sort()
  return years.map(year => Object.fromEntries([['year', year],
    ...companies.map(c => [c.id, c.d.series.find(s => s.year === year)?.[field] ?? null])]))
}
