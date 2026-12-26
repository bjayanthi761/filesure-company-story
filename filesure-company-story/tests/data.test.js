import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { parseDate, toINR, validate, normalize, dedupe } from '../src/utils/data.js'
import { analyse, insights } from '../src/utils/analysis.js'
const json = JSON.parse(fs.readFileSync('public/data/filings.json'))
const d = analyse(json), year = y => d.series.find(x => x.year === y)

test('units', () => { assert.equal(toINR(6.38, 'crores'), 63800000); assert.equal(toINR(8.91, 'lakhs'), 891000); assert.equal(toINR(5, 'x'), null) })
test('dates', () => { assert.equal(parseDate('29/10/2019'), '2019-10-29'); assert.equal(parseDate('31/02/2019'), null) })
test('duplicate counted once', () => { assert.equal(d.records.length, 19); assert.equal(d.unique.length, 18); assert.deepEqual(d.duplicates, [{ id: 'S1081', count: 2, conflicting: false }]) })
test('conflicting duplicate kept', () => { const r = dedupe(normalize([{ id: 'A', form: 'x', revenue: 1 }, { id: 'A', form: 'x', revenue: 2 }])); assert.equal(r.unique.length, 2); assert.ok(r.duplicates[0].conflicting) })
test('revised selected', () => { assert.equal(year('2021-22').revenue, 41290000); assert.equal(year('2021-22').profit, 2980000) })
test('missing year is null', () => { assert.deepEqual(d.missing, ['2020-21']); assert.equal(year('2020-21').revenue, null) })
test('loan chronology', () => assert.ok(d.issues.some(i => i.severity === 'Critical' && i.ids.includes('S1190') && i.ids.includes('S1102'))))
test('revenue anomalies', () => assert.deepEqual(d.jumps.map(j => [j.to.year, Math.round(j.pct)]), [['2023-24', -99], ['2024-25', 12522]]))
test('negative profit', () => assert.ok(year('2019-20').margin < 0))
test('source unchanged', () => assert.equal(json.filings[6].filed, '29/10/2019'))
test('empty and invalid data', () => { const e = analyse({ filings: [] }); assert.equal(e.series.length, 0); assert.equal(insights(e).length, 1); assert.throws(() => validate({})); assert.throws(() => JSON.parse('{bad')) })
