import { normalize, dedupe, selectAccounts, isRevised, isYear } from './data.js'

export const money = v => {
  if (v == null) return 'Not available'
  const a = Math.abs(v), s = v < 0 ? '−' : ''
  const f = n => n.toLocaleString('en-IN', { maximumFractionDigits: 2 })
  return a >= 1e7 ? `${s}₹${f(a / 1e7)} Cr` : a >= 1e5 ? `${s}₹${f(a / 1e5)} L` : `${s}₹${f(a)}`
}
export const pct = v => v == null ? 'n/a' : `${v > 0 ? '+' : ''}${v.toFixed(1)}%`
export const showDate = iso => iso ? new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' }) : 'Invalid date'
export const margin = (p, r) => p == null || !r ? null : p / r * 100
export const change = (now, before) => now == null || !before ? null : (now - before) / Math.abs(before) * 100
const fy = y => `${y}-${String((y + 1) % 100).padStart(2, '0')}`

export function yearSeries(accounts) {
  if (!accounts.length) return []
  const start = a => Number(a.year.slice(0, 4))
  const out = []
  for (let y = start(accounts[0]); y <= start(accounts.at(-1)); y++) {
    const a = accounts.find(x => start(x) === y)
    const revenue = a?.chosen.revenueINR ?? null, profit = a?.chosen.profitINR ?? null
    out.push({ year: fy(y), label: a ? fy(y) : `${fy(y)} (missing)`, missing: !a, revenue, profit, margin: margin(profit, revenue) })
  }
  return out
}

// Repayment filed earlier than a registration with the same lender and amount.
export function loanIssues(records) {
  const same = (a, b) => a.lender === b.lender && a.amount_inr === b.amount_inr
  return records.filter(r => r.form === 'Loan repaid' && r.date).flatMap(paid => {
    const regs = records.filter(r => r.form === 'Loan registered' && r.date && same(r, paid))
    return regs.length && regs.every(r => r.date > paid.date) ? [{ paid, registered: regs[0] }] : []
  })
}

export function revenueAnomalies(series) {
  const s = series.filter(x => x.revenue != null)
  return s.slice(1).map((cur, i) => ({ from: s[i], to: cur, pct: change(cur.revenue, s[i].revenue) }))
    .filter(x => x.pct != null && (x.pct <= -50 || x.pct >= 500))
}

const REQUIRED = { Accounts: ['financial_year', 'unit', 'revenue', 'profit'] }
const NUMERIC = ['revenue', 'profit']

export function analyse(json) {
  const records = normalize(json.filings)
  const { unique, duplicates } = dedupe(records)
  const accounts = selectAccounts(unique)
  const series = yearSeries(accounts)
  const missing = series.filter(x => x.missing).map(x => x.year)
  const jumps = revenueAnomalies(series)
  const issues = []
  const add = (severity, title, affected, detected, handled, verify, ids = []) =>
    issues.push({ severity, title, affected, detected, handled, verify, ids })

  duplicates.forEach(d => add(d.conflicting ? 'Critical' : 'Warning', 'Duplicate filing', d.id,
    `${d.id} appears ${d.count} times${d.conflicting ? ' with different content' : ' with the same content'}.`,
    d.conflicting ? 'All versions kept; needs a manual decision.' : 'Counted once. Every original stays in the filing explorer.', d.conflicting, [d.id]))

  accounts.filter(a => a.all.length > 1).forEach(a => {
    const old = a.all.filter(x => x !== a.chosen)
    add('Information', isRevised(a.chosen) ? 'Revised accounts' : 'Multiple accounts for one year', `FY ${a.year}`,
      `${old.map(o => `${o.id}: revenue ${money(o.revenueINR)}, profit ${money(o.profitINR)}`).join('; ')}. ${a.chosen.id}: revenue ${money(a.chosen.revenueINR)}, profit ${money(a.chosen.profitINR)}.`,
      `${a.chosen.id} used because it is ${isRevised(a.chosen) ? 'marked revised' : 'the latest filed'}.`, true, a.all.map(x => x.id))
  })

  const units = [...new Set(records.map(r => r.unit).filter(Boolean))]
  if (units.length > 1) add('Information', 'Mixed financial units', units.join(', '), 'Accounts are reported in different units.', 'All values converted to rupees before any calculation.', false,
    records.filter(r => r.unit).map(r => r.id))

  missing.forEach(y => add('Warning', 'Missing financial year', `FY ${y}`, 'No accounts filing in this dataset.', 'Left as a gap. Nothing estimated or set to zero.', true))

  loanIssues(unique).forEach(({ paid, registered }) => add('Critical', 'Loan chronology is inconsistent', `${paid.id}, ${registered.id}`,
    `Repayment filed ${showDate(paid.date)}, before registration filed ${showDate(registered.date)}.`,
    'Both records shown as filed. This does not show that the loan was repaid before it was taken.', true, [paid.id, registered.id]))

  jumps.forEach(j => add(j.pct < 0 ? 'Critical' : 'Warning', j.pct < 0 ? 'Unusual revenue decline' : 'Unusual revenue rise', `FY ${j.from.year} to ${j.to.year}`,
    `Revenue moved from ${money(j.from.revenue)} to ${money(j.to.revenue)} (${pct(j.pct)}).`,
    'Figures left as filed. A unit or entry error is possible but not established.', true,
    accounts.filter(a => a.year === j.from.year || a.year === j.to.year).map(a => a.chosen.id)))

  const formats = records.filter(r => r.date && r.date !== r.filed)
  if (formats.length) add('Information', 'Mixed date formats', formats.map(r => r.id).join(', '), `Non-ISO dates: ${formats.map(r => r.filed).join(', ')}.`, 'Read as DD/MM/YYYY for sorting. Original value kept.', false, formats.map(r => r.id))
  records.filter(r => !r.date).forEach(r => add('Warning', 'Invalid date', r.id, `"${r.filed}" is not a valid date.`, 'Shown unchanged and sorted last.', true, [r.id]))

  unique.forEach(r => {
    const bad = (REQUIRED[r.form] || []).filter(k => r[k] == null || r[k] === '' || (NUMERIC.includes(k) && typeof r[k] !== 'number'))
    if (!r.filed) bad.push('filed')
    if (r.form === 'Accounts') {
      if (r.financial_year && !isYear(r.financial_year)) bad.push('financial_year (use 2023-24)')
      if (r.unit && r.revenueINR == null && typeof r.revenue === 'number') bad.push('unit (use rupees, lakhs or crores)')
      if (r.revenueINR < 0 || r.profitINR > r.revenueINR) add('Warning', 'Implausible figures', r.id, `Revenue ${money(r.revenueINR)}, profit ${money(r.profitINR)}.`, 'Shown as filed.', true, [r.id])
      if (isYear(r.financial_year) && r.date && r.date <= `${Number(r.financial_year.slice(0, 4)) + 1}-03-31`)
        add('Warning', 'Filed before year end', r.id, `Accounts for FY ${r.financial_year} filed ${showDate(r.date)}.`, 'Shown as filed, assuming an April to March year.', true, [r.id])
    }
    if (bad.length) add('Warning', 'Missing or invalid fields', r.id, `Check: ${bad.join(', ')}.`, 'Affected values are left out, not estimated.', true, [r.id])
  })

  const order = { Critical: 0, Warning: 1, Information: 2 }
  issues.sort((a, b) => order[a.severity] - order[b.severity])
  const sorted = [...unique].sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999'))
  return { records, unique, sorted, duplicates, accounts, series, missing, jumps, issues }
}

export function insights({ series, accounts, missing, jumps }) {
  const s = series.filter(x => !x.missing), out = []
  if (!s.length) return [{ type: 'Note', text: 'There are no accounts filings to analyse.' }]
  const first = s[0], last = s.at(-1), prev = s.at(-2)
  out.push({ type: 'Fact', text: `Reported revenue was ${money(first.revenue)} in FY ${first.year} and ${money(last.revenue)} in FY ${last.year}.` })
  if (prev) out.push({ type: 'Fact', text: `In FY ${last.year}, revenue changed ${pct(change(last.revenue, prev.revenue))} against FY ${prev.year}.` })
  s.slice(1).forEach((x, i) => {
    if (x.profit == null || s[i].profit == null) return
    if (x.profit < 0 !== s[i].profit < 0) out.push({ type: 'Fact', text: x.profit < 0 ? `FY ${x.year} shows a loss of ${money(-x.profit)} after a profit.` : `The company moved from loss to a profit of ${money(x.profit)} in FY ${x.year}.` })
  })
  accounts.filter(a => isRevised(a.chosen)).forEach(a => out.push({ type: 'Fact', text: `Revised accounts were filed for FY ${a.year}.` }))
  missing.forEach(y => out.push({ type: 'Data warning', text: `FY ${y} has no accounts, so the trend across it is unknown.` }))
  jumps.forEach(j => out.push({ type: 'Potential risk', text: `Verify the ${pct(j.pct)} revenue movement in FY ${j.to.year} before relying on growth figures.` }))
  return out
}

export function describe(f) {
  const t = {
    Incorporation: `Company incorporated with directors ${[].concat(f.directors || 'not stated').join(' and ')} and capital of ${money(f.capital_inr)}.`,
    Accounts: `${isRevised(f) ? 'Revised accounts' : 'Accounts'} for FY ${f.financial_year}: revenue ${money(f.revenueINR)}, profit ${money(f.profitINR)}.`,
    'Annual return': `Annual return for FY ${f.financial_year}: ${f.shareholders} shareholders.`,
    'Share allotment': `${f.shares?.toLocaleString('en-IN')} shares allotted, raising ${money(f.raised_inr)}.`,
    'Loan registered': `Loan of ${money(f.amount_inr)} from ${f.lender} registered.`,
    'Loan repaid': `Repayment of ${money(f.amount_inr)} to ${f.lender} filed.`,
    'Director joined': `${f.name} joined as director.`,
    'Director left': `${f.name} left as director.`
  }
  return t[f.form] || f.form
}
