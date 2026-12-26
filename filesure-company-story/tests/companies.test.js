import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { parseCompany, comparisonRows } from '../src/utils/companies.js'
import { analyse } from '../src/utils/analysis.js'
const read = p => fs.readFileSync(p, 'utf8')
const demo = parseCompany(read('public/data/filings.json')), other = parseCompany(read('samples/sample-second-company.json'))

test('clear errors for bad uploads', () => {
  assert.throws(() => parseCompany('{x'), /Invalid JSON/)
  assert.throws(() => parseCompany('{"filings":[]}'), /company/)
  assert.throws(() => parseCompany('{"company":"A","filings":[{"id":1}]}'), /Filing 1/)
  assert.throws(() => parseCompany(JSON.stringify(demo), [demo.company.toUpperCase()]), /already loaded/)
})
test('missing and odd fields are flagged, not crashes', () => {
  const d = analyse(parseCompany('{"company":"B","filings":[{"id":7,"form":"Accounts","filed":"bad","financial_year":"FY20"}]}'))
  assert.equal(d.series.length, 0)
  assert.ok(d.issues.some(i => i.title === 'Missing or invalid fields'))
})
test('comparison keeps companies separate', () => {
  const rows = comparisonRows([{ id: 'a', d: analyse(demo) }, { id: 'b', d: analyse(other) }], 'profit')
  const y = rows.find(r => r.year === '2023-24')
  assert.equal(y.a, 77000); assert.equal(y.b, null)
})
