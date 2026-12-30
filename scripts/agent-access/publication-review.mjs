// Private, offline review sheet for a completed build. No network or publishing actions.
import {readFileSync, writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {resolve, sep} from 'node:path'
import assert from 'node:assert/strict'

const root = fileURLToPath(new URL('../../', import.meta.url))
const read = path => readFileSync(resolve(root, path), 'utf8')
const load = path => JSON.parse(read('dist/' + path))
const output = process.argv[2] && resolve(process.argv[2])
assert(output && /\.html$/i.test(output), 'Supply a local .html output path outside dist and public')
for (const path of ['public', 'dist']) {
  assert(!output.toLowerCase().startsWith(resolve(root, path).toLowerCase() + sep), 'Keep editorial reviews private')
}

const template = read('.github/pull_request_template.md')
const checks = [...template.matchAll(/^- \[ \] \*\*(\d{2}) (.+?)\*\* — (.+)$/gm)]
assert.equal(checks.length, 12, 'Check the publication template')
const escape = text => text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
function rows(start, end) {
  return checks.slice(start-1,end).map(([,number,title,body],i) => {
    assert.equal(+number, start+i)
    return '<label class="row"><input type="checkbox" name="check'+number+'"><span>'+number+
      '</span><b>'+escape(title)+'</b><span>'+escape(body.replaceAll('`',''))+'</span></label>'
  }).join('\n')
}
const catalog = load('data/research/index.json')
const index = load('api/v1/articles.json')
assert(catalog.schema_version === 1 && index.schema_version === 1 && index.articles.length)
assert.equal(index.articles.length, catalog.articles.length)
const articles = index.articles.map(({id}, i) => {
  assert(/^[a-z0-9][a-z0-9_-]*$/.test(id))
  const data = read('dist/api/v1/articles/'+id+'.json')
  const doc = JSON.parse(data)
  const a = doc.article
  assert.equal(id, doc.id)
  assert.deepEqual(a, catalog.articles[i])
  const url = new URL(a.url)
  assert.equal(url.origin,'https://tradingninvestment.com')
  const html = read('dist'+url.pathname+'index.html')
  const version = createHash('sha256').update(template).update(html).update(data).digest('hex')
  const dates = new Set(a.observation_dates)
  if (doc.partial_year) dates.add(doc.partial_year.as_of)
  if (doc.partial_year?.real_total) dates.add(doc.partial_year.real_total.as_of)
  const notes = [
    'Published '+(a.published || 'date unavailable'),
    'Revised '+(a.modified || 'date unavailable'),
    'Observation dates '+([...dates].sort().join(', ') || 'need review'),
    doc.tables.filter(t => t.caption).length+' captioned tables',
    a.downloads.length+' data links',
    a.sources.length+' marked source links',
    doc.annual ? doc.annual.rows.length+' annual observations' : '',
    doc.partial_year ? 'YTD through '+doc.partial_year.as_of : '',
    doc.partial_year?.real_total ? 'Real YTD through '+doc.partial_year.real_total.as_of : '',
    a.kind === 'market' ? 'Separate market dashboard outside Research search' : ''
  ].filter(Boolean)
  return {id, url:a.url, title:a.title, version, notes:notes.join(' · '), strict:a.evidence_checked}
}).sort((a,b) => a.title.localeCompare(b.title))
const first = process.argv[3] || articles[0].id
assert(articles.some(a => a.id === first), 'Unknown article ID')
const dataset = JSON.stringify({articles, first}).replaceAll('<','\\u003c')

// This runs in the standalone file. A revised article gets a fresh set of checks.
function review({articles, first}) {
  const el = id => document.getElementById(id)
  const form = el('review')
  const selector = el('article')
  for (const article of articles) selector.add(new Option(article.title, article.id))
  let key
  const fields = [...form.querySelectorAll('[name]')]
  const warning = 'Local saving is unavailable. Print your completed review before closing.'
  function counts() {
    const boxes = fields.filter(f => f.type === 'checkbox')
    const done = items => items.filter(f => f.checked).length
    el('progress').textContent = done(boxes.slice(0,10))+'/10 before merge   ·   '+done(boxes.slice(10))+'/2 after deployment'
  }
  function select(id) {
    const item = articles.find(a => a.id === id) || articles.find(a => a.id === first)
    selector.value = item.id
    el('url').textContent = el('url').href = item.url
    el('title').textContent = item.title
    el('evidence').textContent = item.strict ? 'Stricter evidence checks passed' : 'Evidence review open'
    el('evidence').className = item.strict ? 'passed' : ''
    el('facts').textContent = item.notes
    key = 'tni-review-v1/'+item.id+'/'+item.version
    let saved = {}
    try { saved = JSON.parse(localStorage.getItem(key)) || {} }
    catch { el('save').textContent = warning }
    for (const f of fields) {
      if (f.type === 'checkbox') f.checked = saved[f.name] === true
      else f.value = saved[f.name] || ''
    }
    counts()
  }
  form.addEventListener('input', e => {
    if (!e.target.name) return
    counts()
    const record = Object.fromEntries(fields.map(f => [f.name, f.type === 'checkbox' ? f.checked : f.value]))
    try {
      localStorage.setItem(key, JSON.stringify(record))
      el('save').textContent = 'Saved in this browser for this version of the article.'
    } catch { el('save').textContent = warning }
  })
  form.addEventListener('submit', e => e.preventDefault())
  selector.onchange = () => { location.hash = selector.value }
  window.onhashchange = () => select(location.hash.slice(1))
  el('print').onclick = () => window.print()
  select(location.hash.slice(1))
}

const html = `<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>TNI · Article publication checklist</title>
<style>
*{box-sizing:border-box}body{margin:0;color:#10263b;background:#f4f8fa;font:16px/1.45 system-ui,sans-serif}
main{background:white;max-width:1120px;margin:2rem auto;padding:4% 5%;border:1px solid #d6e2e9;border-radius:14px}
header,h2,footer{display:flex;align-items:center;justify-content:space-between;gap:.6em;flex-wrap:wrap}
header,small,.field{color:#466177;font-size:.8em;text-transform:uppercase;font-weight:700;letter-spacing:.035em}
header b,a,footer b{color:#00695e}a{overflow-wrap:anywhere}h1{font-size:clamp(1.85em,4vw,3em);letter-spacing:-.035em;margin:.25em 0 .5em}
h2{background:#e6f5ef;color:#006c5e;padding:.5em .85em;font-size:1.28em;border-radius:8px;margin:1em 0 0}
h2 small{color:inherit;font-size:.61em}.human{background:#ebf2ff;color:#23548e}.live{background:#f1eefb;color:#604698}
.grid{display:grid;grid-template-columns:minmax(0,2fr) minmax(0,1fr);gap:1em;margin:1em 0 .35em}
input,select,button{font:inherit;color:#10263b}input:not([type=checkbox]),select{width:100%;padding:.55em;background:white;border:1px solid #a8bdca;border-radius:5px}
.field{display:block;margin-bottom:.35em}button{background:#00695e;color:white;border:none;padding:.65em 1em;border-radius:6px;cursor:pointer;font-weight:600}
.row{display:grid;grid-template-columns:22px 24px minmax(9em,23%) 1fr;align-items:center;gap:.7em;cursor:pointer;padding:.9em .4em;border-bottom:1px solid #cfdee6;font-size:.95em;color:#29445c}
.row:hover{background:#f9fbfc}.row b{color:#10263b}.row input{width:20px;height:20px;accent-color:#00695e;margin:0}
aside{border-left:3px solid #b8751e;background:#fff9ee;padding:.7em 1em;margin:.95em 0;font-size:.9em;color:#4d3c21}
aside:has(.passed){background:#f0faf6;border-color:#00695e;color:#185d53}#facts{margin:.25em 0 0}
#url,p{font-size:.89em}p{color:#435d73;margin:.55em 0}footer{border-top:1px solid #d5e2ea;margin-top:1.4em;padding-top:1em}
#title{display:none}#save{font-size:.81em}#progress{white-space:pre-wrap}
@media(max-width:710px){main{margin:0;border:none;border-radius:0}.grid{grid-template-columns:1fr}.row{grid-template-columns:22px 24px 1fr}.row span:last-child{grid-column:3}h2{font-size:1.04em}.row input{height:24px;width:24px}}
@page{margin:11mm}
@media print{main{padding:0;border:none;margin:0}body{font-size:9pt;background:white}h1{font-size:21pt}
#save,button,.help,#article{display:none}#title{display:block}.grid{grid-template-columns:2fr 1fr;gap:.5em}
.row{grid-template-columns:15px 18px 22% 1fr;gap:.55em;break-inside:avoid;padding:.58em .3em;font-size:8.6pt}
.row span:last-child{grid-column:4}.row input{width:13px;height:13px}h2{margin:.55em 0 0;font-size:12pt}
aside{margin:.5em 0}footer{margin-top:.5em;padding-top:.3em}*{print-color-adjust:exact}}
</style>
<main><header><b>Research &nbsp; / &nbsp; Editorial standards</b><span id="progress" aria-live="polite"></span></header>
<h1>Article publication checklist</h1>
<p class="help">This local build includes ${articles.length} catalog entries. ${articles.filter(a=>a.strict).length} passed the stricter evidence checks. Each checkbox records a reviewer’s decision. An API record alone does not establish data accuracy.</p>
<form id="review" autocomplete="off">
<div class="grid"><label><span class="field">Article or canonical URL</span><select id="article"></select><b id="title"></b></label>
<label><span class="field">Reviewer</span><input name="reviewer" aria-label="Reviewer"></label></div>
<a id="url" target="_blank" rel="noopener noreferrer"></a>
<aside><b id="evidence"></b><div id="facts"></div></aside>
<h2>Build checks <small>Before merge</small></h2>${rows(1,6)}
<h2 class="human">Human review <small>Before merge</small></h2>${rows(7,10)}
<h2 class="live">Live verification <small>After deployment</small></h2>${rows(11,12)}
<div class="grid"><label><span class="field">Review notes and evidence</span><input name="notes"></label>
<label><span class="field">Google indexing status and date</span><input name="indexing"></label></div>
<p>Track Google indexing separately. A passing build and an IndexNow submission do not confirm indexing.</p>
<footer><b>TradingNInvestment &nbsp; / &nbsp; Research</b><span id="save">Reviews stay in this browser when local storage is available.</span>
<button id="print" type="button">Print or save as PDF</button></footer></form></main>
<script>(${review.toString()})(${dataset})</script></html>`
writeFileSync(output, html, {encoding:'utf8', flag:'wx'})
console.log('Created a private checklist for '+articles.length+' catalog records in '+output)
