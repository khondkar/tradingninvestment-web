import {test} from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {applyArticleImage} from '../publication-html.mjs'
import {searchAnswers} from '../../src/pages/sectors/study/answerSearch.mjs'
import {sensitivity} from '../etf-resilience.mjs'

const item = {path:'/study/',description:'Historical returns < 0% & controls'}
const image = 'https://tradingninvestment.com/images/chart.png'
const html = '<html><head><title>Study</title><link rel="canonical" href="https://tradingninvestment.com/study/"></head>' +
  '<body><h1>WMT &amp; XRT<span>Two years</span></h1><p>By <a href="/about/#research" rel="author">Test Author</a></p></body></html>'
const apply = page=>applyArticleImage(page,image,'Chart',{},item)
const objects = page=>[...page.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>(.*?)<\/script>/gs)].map(m=>JSON.parse(m[1]))

test('a published page without article metadata uses the existing headline and byline exactly once',()=>{
  const result=apply(apply(html))
  const [article]=objects(result)
  assert.equal(objects(result).length,1)
  assert.equal(article.headline,'WMT & XRT Two years')
  assert.equal(article.author.name,'Test Author')
  assert.equal(article.author.url,'https://tradingninvestment.com/about/#research')
  assert.equal(article.description,item.description)
  assert.equal(article.image,image)
  assert.equal(result.split('<body>')[1],html.split('<body>')[1])
  assert.equal(article.datePublished,undefined)
})
test('preserves existing Article or BlogPosting data in a graph and does not create a duplicate',()=>{
  const page=html.replace('</head>','<script type="application/ld+json">{"@graph":[{"@type":"BlogPosting","headline":"Existing headline"},{"@type":"Dataset"}]}</script></head>')
  const schemas=objects(apply(page))
  assert.equal(schemas.length,1)
  assert.equal(schemas[0]['@graph'][0].headline,'Existing headline')
  assert.equal(schemas[0]['@graph'][0].image,image)
  assert.deepEqual(schemas[0]['@graph'][1],{'@type':'Dataset'})
})
test('does not invent an author or use a different page’s canonical URL',()=>{
  assert.throws(()=>apply(html.replace('rel="author"','')),/author/)
  assert.throws(()=>apply(html.replace('/study/','/other/')),/canonical/)
})

// Postbuild reads the actual JSON-LD. An ImageObject license cannot cover a sibling Dataset.
const dist = new URL('../../dist/', import.meta.url)
for (const [ticker, slug] of [
  ['xlu','xlu-stock-price-return-holdings-and-backtests'],
  ['xlc','xlc-stock-price-return-holdings-and-backtests'],
  ['spy','spy-return-drawdown-recovery'],
]) {
  test(`${ticker.toUpperCase()} annual Dataset links to the TNI research license`, {
    skip: existsSync(dist) ? false : 'Requires the static site generated before postbuild',
  }, () => {
    const page = readFileSync(new URL(slug + '/index.html', dist), 'utf8')
    const id = `https://tradingninvestment.com/${slug}/#${ticker}-annual-data`
    const datasets = objects(page).flatMap(schema => schema.hasPart ?? [])
      .filter(part => part['@type'] === 'Dataset' && part['@id'] === id)
    assert.equal(datasets.length, 1, `Expected one Dataset at ${id}`)
    assert.equal(datasets[0].license, 'https://tradingninvestment.com/research-license/', id)
  })
  test(ticker+' crisis, allocations, disclosures and answer destinations', {skip:!existsSync(dist)},()=>{
    const page=readFileSync(new URL(slug+'/index.html',dist),'utf8')
    const parts=objects(page).flatMap(o=>o.hasPart??[])
    const url='/data/'+ticker+'-portfolio-stress.json'
    const data=JSON.parse(readFileSync(new URL(url.slice(1),dist),'utf8'))
    const meta=parts.filter(o=>o['@type']==='Dataset'&&o['@id'].endsWith('#'+ticker+'-portfolio-data'))
    assert.equal(meta.length,1)
    assert.equal(meta[0].license,'https://tradingninvestment.com/research-license/')
    assert.ok(meta[0].distribution[0].contentUrl.endsWith(url)&&page.includes('href="'+url+'"'))
    const {crisis,cases,answers}=data
    assert.equal(crisis.fund,ticker==='xlc'?'VOX':ticker.toUpperCase())
    assert.equal(crisis.annual.at(-1).year,ticker==='xlc'?2017:2025)
    assert.equal(crisis.decade[0].end_usd,({xlc:6143,xlu:7108.98,spy:6320.50})[ticker])
    assert.equal(crisis.count,20000)
    let amount=10000
    assert.equal(crisis.decade.length,10)
    for(const [i,r] of crisis.decade.entries()){
      assert.equal(r.year,2008+i)
      amount*=1+r.return_pct/100
      assert.ok(Math.abs(amount-r.end_usd)<.0051)
    }
    const repeated=sensitivity(crisis.annual)
    for(const k of ['full','excluded'])assert.deepEqual(crisis[k],repeated[k])
    assert.ok(crisis.full.p10<crisis.excluded.p10)
    assert.equal(cases.length,ticker==='xlc'?1:2)
    for(const sample of cases){
      const {rows,from,through,portfolios,income}=sample
      assert.equal(rows[0][0],from)
      assert.equal(rows.at(-1)[0],through)
      if(sample.ticker==='XLC')assert.equal(from,'2018-12-31')
      assert.deepEqual(portfolios.map(p=>p.weight),[0,10,20,50])
      for(const p of portfolios){
        // Independently value fixed units between calendar-year resets.
        const w=p.weight/100
        let shares,previous=10000,peak=10000,peakDate=from,loss=0
        let high,low,recovered,threshold
        const returns=[]
        for(const [i,[date,a,b]] of rows.entries()){
          if(i===0||date.slice(0,4)!==rows[i-1][0].slice(0,4)){
            const [,pa,pb]=rows[Math.max(0,i-1)]
            shares=[previous*(1-w)/pa,previous*w/pb]
          }
          const value=a*shares[0]+b*shares[1]
          if(i)returns.push(value/previous-1)
          if(value>=peak){peak=value;peakDate=date}
          if(value/peak-1<loss){
            loss=value/peak-1;low=date;high=peakDate;threshold=peak;recovered=null
          }else if(value>=threshold&&!recovered)recovered=date
          previous=value
        }
        const mean=returns.reduce((s,x)=>s+x,0)/returns.length
        const vol=Math.sqrt(252*returns.reduce((s,x)=>s+(x-mean)**2,0)/(returns.length-1))
        const years=(Date.parse(through)-Date.parse(from))/(86400000*365.2425)
        const cash=income.reduce((s,r,i)=>s+10000*(i?w:1-w)*r.distributions.reduce((n,d)=>n+d[1],0)/r.start_price,0)
        assert.equal(+previous.toFixed(2),p.ending_usd)
        assert.equal(+cash.toFixed(2),p.income_2026_usd)
        assert.equal(+(100*vol).toFixed(4),p.volatility_pct)
        assert.equal(+(100*((previous/10000)**(1/years)-1)).toFixed(4),p.annualized_pct)
        assert.equal(+(100*loss).toFixed(4),p.drawdown_pct)
        assert.deepEqual([high,low,recovered],[p.peak,p.trough,p.recovery])
        assert.equal((Date.parse(recovered)-Date.parse(high))/86400000,p.recovery_days)
      }
    }
    if(!answers){assert.equal(ticker,'xlu');return}
    const phrases=JSON.parse(readFileSync(new URL('../../src/pages/sectors/study/answerSearch.json',import.meta.url),'utf8'))[ticker]
    const tested=new Set()
    for(const [topic,queries] of Object.entries(phrases)){
      for(const q of queries){
        assert.ok(!tested.has(q),q)
        tested.add(q)
        assert.equal(searchAnswers(q,answers,phrases)[0]?.topic,topic,q)
      }
    }
    assert.ok(tested.size>=(ticker==='spy'?150:51))
    for(const answer of answers){
      const target=parts.find(o=>o['@id']?.endsWith('#'+answer.id))
      assert.equal(target?.description,answer.description)
      assert.ok(page.includes('id="'+answer.id+'"'))
      for(const {url} of answer.links)if(url.startsWith('#'))assert.ok(page.includes('id="'+url.slice(1)+'"'),url)
    }
  })
}
