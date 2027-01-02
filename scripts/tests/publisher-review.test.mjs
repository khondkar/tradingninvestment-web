import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'

// The publisher opens one local file, so test its actual embedded parser and
// serializer without touching a clipboard, browser session or Render value.
const source = readFileSync(new URL('../agent-access/publisher.html', import.meta.url), 'utf8')
const code = source.split('<script>')[1].split('// Local interface')[0]
const { readReviews, parseLine, prepare, checks } = runInNewContext(
  code + '\n;({readReviews,parseLine,prepare,checks})', { URL }
)
const other = 'https://tradingninvestment.com/other-study/'
const article = 'https://tradingninvestment.com/test-study/'
const line = 'TNI review ready | ' + article + ' | ' + 'a'.repeat(64)
const request = parseLine(line)
const previous = {
  publisher: 'Example', reviewer: 'Editor', date: '2025-02-18', release: 'b'.repeat(64),
  passed: ['01','02','03','04','05','06','07','08','09','10'], waived: {},
}
const original = readReviews(JSON.stringify({[other]:previous,[article]:previous}))
const input = { original, request, publisher:'Test publisher', reviewer:'', date:'2026-01-03', exceptions:[] }

test('publisher sheet matches the ten current checks and ships without approvals', () => {
  const checklist = readFileSync(new URL('../../.github/pull_request_template.md',import.meta.url),'utf8')
  const titles = [...checklist.matchAll(/^- \[ \] \*\*\d\d (.*?)\*\*/gm)].slice(0,10).map(m=>m[1])
  assert.deepEqual([...checks], titles)
  assert.match(code, /const preset = null;/)
  assert.match(source, /connect-src 'none'/)
  assert.match(source, /location\.protocol!==['"]file:/)
})

test('one explicit decision preserves other records and targets exactly one release', () => {
  const result = JSON.parse(prepare(input))
  assert.deepEqual(result[other], previous)
  assert.deepEqual(result[article], {...previous,publisher:input.publisher,reviewer:input.publisher,
    date:input.date,release:request.release})
  assert.equal(original[article].release,previous.release)
  const exception = JSON.parse(prepare({...input,reviewer:'Editor',exceptions:[['09','Device review deferred']]}))[article]
  assert.equal(exception.reviewer,'Editor')
  assert.equal(exception.passed.length,9)
  assert.ok(!exception.passed.includes('09'))
  assert.deepEqual(exception.waived,{'09':'Device review deferred'})
})

test('reject ambiguous releases, duplicate fields, lost approvals and invalid decisions', () => {
  for (const value of [line.slice(0,-1),line+'\n'+line,line.replace('/test-study/', '/../test-study/'),
    line.replace('tradingninvestment.com','example.org'),line.replace('ready','missing')]) {
    assert.throws(()=>parseLine(value))
  }
  for (const value of ['{}','null','[]','{"foo":1}',JSON.stringify(original).replace('"Example"', '"A","publisher":"B"')]) {
    assert.throws(()=>readReviews(value))
  }
  assert.throws(()=>readReviews(JSON.stringify(original),{url:other,release:'c'.repeat(64)}))
  for (const invalid of [{publisher:' '},{date:'2999-02-01'},{date:'2025-02-29'},
    {exceptions:[['10',' ']]},{exceptions:[['09','a'],['09','b']]},{exceptions:[['11','later']]}]) {
    assert.throws(()=>prepare({...input,...invalid}))
  }
})
