import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {updateOptions} from '../funded-evidence.mjs'
import {scopeFor,reviewOffers,officialConfirms,compareDeals,parseDirectory,inspectPages,appendMonths,parseFirmMonth,validateCatalog} from '../funded-sources.mjs'

const now=Date.parse('2027-01-04T14:00:00Z')
test('a new calendar year keeps dated fee corroboration without overwriting newer rules',()=>{
  const {options}=JSON.parse(readFileSync('public/trading/brokerage/funded-accounts/account-options.json','utf8'))
  const steady=options.find(o=>o.firmId==='funded-futures-network'&&o.plan==='STEADY'&&o.size===50000)
  Object.assign(steady,{date:'2027-01-01',price:229,provider:'mint',checks:[],status:'listed',activation:0,billing:'one-time'})
  // Keep the ambiguous legacy variant in this test after the provider
  // separated pay-now and fee-later plans in its live feed.
  const plan={firmId:'iq-capital',plan:'Core (Challenge)',size:50000,provider:'mint',date:'2027-01-01',activation:155}
  const ambiguous={...plan,date:'2026-12-26'}
  options.push(plan,ambiguous)
  updateOptions(options)
  assert.equal(steady.date,'2027-01-01')
  assert.equal(steady.checks[0].date,'2026-12-31')
  assert.equal(steady.status,'matched')
  assert.equal(plan.activation,155)
  assert.equal(ambiguous.activation,null)
})
test('6-hour deal checks include due daily work and Monday catch-up without repeats',()=>{
  const due=(daily,weekly)=>scopeFor('due',{daily,weekly},now)
  assert.deepEqual(due(),{deals:true,daily:true,weekly:true})
  assert.deepEqual(due('2027-01-04','2027-01-04'),{deals:true,daily:false,weekly:false})
  assert(due('2027-01-03','2026-12-31').weekly)
  assert.equal(scopeFor('due',{daily:'2027-01-04',weekly:'2027-01-04'},now+86400000).weekly,false)
  assert.throws(()=>scopeFor('publish'))
})
const o={brand:'Example',code:'FLY20',official:'https://holaprime.com/forex/2-step-fly/',detail:'20% off Hola Prime Fly challenges.',endsOn:null}
test('confirmation needs exact campaign terms and firm, never directory claims or expired coupons',()=>{
  const ad='20% OFF on All Fly Challenges Code: FLY20'
  assert(officialConfirms(o,ad))
  for(const text of [ad.replace('20%','10%'),'FLY20',ad+' expired','expired '+ad,'20% OFF Fly 2-step Code: FLY20'])assert(!officialConfirms(o,text))
  assert(!officialConfirms({...o,official:'https://example.org'},ad))
  const old={checkedAt:'2026-12-30',offers:[o,{...o,code:'OTHER'}]}
  const row={...o,status:'confirmed',snapshot:'2027-01-04'}
  const next=reviewOffers(old,[row],row.snapshot)
  assert.deepEqual(next.offers.map(x=>x.checkedAt),['2027-01-04','2026-12-30'])
  assert.equal(old.offers[0].checkedAt,undefined)
  for(const update of [{detail:'90% off'},{code:'MISSING'},{snapshot:'2027-01-05'},{snapshot:'2026-12-15'},{status:'maybe'}]){
    assert.throws(()=>reviewOffers(old,[{...row,...update}],row.snapshot))
  }
  assert.throws(()=>reviewOffers(old,[row,row],row.snapshot))
  const expired={...o,endsOn:'2026-12-31'}
  assert.throws(()=>reviewOffers({...old,offers:[expired]},[{...row,...expired}],row.snapshot))
})
test('missing and new coupons go to the review queue only',()=>{
  const html='1 active deals <article class="deal-card panel"><a class="deal-firm" href="/firms/sample">Sample</a><p class="deal-title">20% off</p><button data-code="TEST">copy</button></article>'
  const diff=compareDeals(parseDirectory(html),[{...o,propScorer:true}])
  assert.equal(diff.candidates.length,1)
  assert.equal(diff.disappeared.length,1)
  assert.throws(()=>parseDirectory(html.replace('1 active','2 active')))
})
test('failed sites retain earlier page evidence and scripts never count as offer evidence',async()=>{
  const pages=['https://one.test/page','https://two.test/page']
  const before=Object.fromEntries(pages.map(k=>[k,'previous']))
  const r=await inspectPages(pages,before,async p=>{
    if(p===pages[1])throw Error('HTTP 403')
    return 'text '.repeat(45)+'<script>promotional offer</script>'
  })
  assert.equal(r.hashes[pages[1]],'previous')
  assert.equal(r.failed.length,1)
  assert(!r.visible.get(pages[0]).includes('promotional'))
  assert.deepEqual(r.changed,[pages[0]])
})
const base='https://payoutjunction.com/monthly/'
const input={baseUrl:base,months:[{month:'2026-11'}]}
const firms={records:[{id:'demo',brand:'Example',profile:'https://payoutjunction.com/firms/example'}]}
const month='<link rel="canonical" href="'+base+'2026-12"><time datetime="2027-01-03T14:00:00Z" data-sync=""></time><b>1</b><span>firms paying</span><b>20</b><span>payouts</span><div title="December 2026: $1,000"></div><tbody><tr><td><a class="fname" href="/firms/example">Example</a><span class="rchip">Rise</span></td><td class="total">$1,000</td><td>20</td></tr></tbody>'
test('monthly firm tables append once across year end with verified totals and identities',async()=>{
  const next=await appendMonths(input,firms,now,async url=>{assert.equal(url,base+'2026-12');return month})
  assert.deepEqual(next.months.at(-1).values.demo,[1000,20,1])
  assert.equal(input.months.length,1)
  assert.deepEqual(await appendMonths(next,firms,now,()=>{throw Error('duplicate')}),next)
  for(const bad of [month.replace('1,000','1,010'),month.replace('>20<','>17<'),month.replace('Example','Other')])assert.throws(()=>parseFirmMonth(bad,'2026-12',firms,now))
  assert.throws(()=>parseFirmMonth(month,'2026-12',firms,Date.parse('2026-12-28')))
})
test('catalog limits apply to raw feeds even when the preferred plan source changes',()=>{
  const o={id:'demo',firmId:'demo',source:'https://firm.test/',date:'2027-01-02',size:50000,price:150}
  const base={directorySnapshot:'2027-01-02',firms:[{id:'demo'}],optionCount:10,options:Array.from({length:10},(_,i)=>({...o,id:'demo'+i})),sourceCounts:{tni:5},importAudit:{rawMint:50,rawVS:50,rawCenter:50}}
  const after=structuredClone(base)
  after.options[0].price=120
  after.options[1].drawdown='5%'
  const ok=validateCatalog(base,after,'2027-01-04')
  assert.deepEqual(ok.prices,['demo0'])
  assert.deepEqual(ok.rules,['demo1'])
  for(const change of [a=>a.importAudit.rawVS=3,a=>a.directorySnapshot='2027-01-09',a=>a.options[0].price=-1,a=>a.options.pop(),a=>a.options[0].date='2020-10-01',a=>a.options[1].id='demo0']){
    const bad=structuredClone(after)
    change(bad)
    assert.throws(()=>validateCatalog(base,bad,'2027-01-04'))
  }
})
