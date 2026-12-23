import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,readFileSync,rmSync,mkdirSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {generateEmbeds} from '../generate-chart-embeds.mjs'

test('Micron stays on the embed list and each article offers three to five original charts', t=>{
  const out=mkdtempSync(join(tmpdir(),'tni-embeds-'))
  t.after(()=>rmSync(out,{recursive:true,force:true}))
  mkdirSync(join(out,'.vite'))
  writeFileSync(join(out,'.vite/manifest.json'),JSON.stringify({
    'src/chart-embed.tsx':{file:'chart.js',imports:['common']},
    common:{css:['styles.css']}
  }))
  generateEmbeds(out)
  const catalog=JSON.parse(readFileSync('src/research/embedCatalog.json','utf8'))
  assert.equal(catalog.pages['mu-stock-price-returns-risk-backtests'],'mu')
  assert.deepEqual(catalog.stock,['price','study','annual','growth','drawdown'])
  for(const key of ['ko','cvx','hd','wmt','unh','csco','avgo','v']) assert.ok(catalog[key].includes('dividends'),key)
  for(const key of ['ba','dis']) assert.ok(catalog[key].includes('real'),key)
  for(const [slug,key] of Object.entries(catalog.pages)){
    const charts=catalog[key]??catalog.stock
    assert.equal(charts[0],'price')
    assert.ok(charts.length>=3 && charts.length<=5)
    assert.equal(new Set(charts).size,charts.length)
    assert.equal(charts.filter(id=>['annual','dividends','real'].includes(id)).length,1)
    if(!['sp500','nasdaq'].includes(key)) assert.ok(charts.includes('study'))
    for(const id of charts){
      if(id==='study'){
        assert.ok(readFileSync('public'+catalog.graphics[key]).length>0)
        continue
      }
      const html=readFileSync(join(out,'embed',slug,id,'index.html'),'utf8')
      assert.ok(html.includes('href="https://tradingninvestment.com/'+slug+'/"'))
      assert.ok(html.includes('data-chart="'+id+'"'))
      assert.ok(html.includes(readFileSync('public/favicon.svg','utf8').trim()))
      assert.match(html,/content="noindex"/)
      assert.match(html,/src="\/chart.js"/)
      assert.match(html,/href="\/styles.css"/)
      assert.doesNotMatch(html,/<iframe|NaN|Infinity|undefined/)
    }
  }
})
