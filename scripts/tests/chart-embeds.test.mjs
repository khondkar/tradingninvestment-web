import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {generateEmbeds} from '../generate-chart-embeds.mjs'

test('standalone research charts use the article data and link to the right source', t=>{
  const out=mkdtempSync(join(tmpdir(),'tni-embeds-'))
  t.after(()=>rmSync(out,{recursive:true,force:true}))
  generateEmbeds(out)
  const catalog=JSON.parse(readFileSync('src/research/embedCatalog.json','utf8'))
  let count=0
  for(const [slug,key] of Object.entries(catalog.pages)){
    for(const id of catalog[key]??catalog.stock){
      const html=readFileSync(join(out,'embed',slug,id,'index.html'),'utf8')
      assert.ok(html.includes('href="https://tradingninvestment.com/'+slug+'/"'))
      assert.ok(html.includes(readFileSync('public/favicon.svg','utf8').trim()))
      assert.match(html,/content="noindex"/)
      assert.doesNotMatch(html,/<script|<iframe|NaN|Infinity|undefined/)
      const bars=(html.match(/class="bar"/g)??[]).length
      if(id==='annual'){
        const prices=JSON.parse(readFileSync('src/data/charts/'+key+'AnnualReturns.json','utf8'))
        assert.equal(bars,prices.data.length+1)
        assert.ok(html.includes(prices.current_year.through_date))
      }
      if(id==='peers') assert.equal(bars,7)
      if(id==='drawdown') assert.match(html,/<polyline/)
      count++
    }
  }
  assert.equal(count,66)
})
