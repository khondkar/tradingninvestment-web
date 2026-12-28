import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync, mkdtempSync, mkdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { runInNewContext } from 'node:vm'
import { installReferrals } from '../install-ai-referrals.mjs'

const js = readFileSync(new URL('../ai-referral.js',import.meta.url),'utf8')
const site = 'https://tradingninvestment.com'
function simulate(referrer,query='',origin=site,embedded=false){
  const calls=[]
  const window={gtag:(...args)=>calls.push(args)}
  window.top=embedded?{}:window
  const context={URL,URLSearchParams,window,document:{referrer},location:new URL(origin+'/page/'+query)}
  runInNewContext(js,context)
  runInNewContext(js,context)
  return calls
}
test('one provider event on production, no query or referrer path in the payload',()=>{
  for(const [host,provider] of [['chatgpt.com','chatgpt'],['www.perplexity.ai','perplexity'],['gemini.google.com','gemini'],['claude.ai','claude'],['copilot.microsoft.com','copilot']]){
    const calls=simulate('https://'+host+'/private?test=1','?amount=50000&utm_source=other')
    assert.equal(calls.length,1)
    const [event,name,fields]=calls[0]
    assert.equal(event,'event')
    assert.equal(name,'ai_referral')
    assert.equal(fields.ai_source,provider)
    assert.equal(fields.attribution_method,'referrer')
    assert.doesNotMatch(JSON.stringify(fields),/private|50000|test=|amount/)
  }
  assert.equal(simulate('','?utm_source=ChatGPT.com')[0][2].attribution_method,'utm_source')
  assert.equal(simulate('https://claude.ai/','?utm_source=chatgpt')[0][2].ai_source,'claude')
})
test('no attribution for direct, ordinary search, lookalikes, internal navigation, local or embedded views',()=>{
  for (const ref of ['','https://google.com/search?q=ai','https://chatgpt.com.example.org','https://badclaude.ai','no url'])assert.equal(simulate(ref).length,0)
  assert.equal(simulate(site+'/','?utm_source=chatgpt.com').length,0)
  assert.equal(simulate('https://chatgpt.com/','','http://localhost:1234').length,0)
  assert.equal(simulate('https://chatgpt.com/','',site,true).length,0)
})
test('generated market pages get a single production tag, existing tags are reused, embeds skipped',t=>{
  const dir=mkdtempSync(path.join(tmpdir(),'tni-referral-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const market=path.join(dir,'stock-market-today/market-sentiment')
  mkdirSync(market,{recursive:true})
  mkdirSync(path.join(dir,'embed'))
  const root=readFileSync(new URL('../../index.html',import.meta.url),'utf8')
  writeFileSync(path.join(dir,'index.html'),root)
  writeFileSync(path.join(dir,'embed/index.html'),root)
  writeFileSync(path.join(market,'index.html'),'<html><head></head><body></body></html>')
  assert.equal(installReferrals(dir),2)
  assert.equal(installReferrals(dir),0)
  for (const p of [dir,market]) {
    const html=readFileSync(path.join(p,'index.html'),'utf8')
    assert.equal(html.match(/id="tni-analytics"/g).length,1)
    assert.equal(html.match(/id="tni-ai-referral"/g).length,1)
    const window={}
    const document={createElement:()=>({}),head:{appendChild:()=>{}},referrer:'https://chatgpt.com/'}
    window.top=window
    for(const [,script] of html.matchAll(/<script id="tni-(?:analytics|ai-referral)">([\s\S]*?)<\/script>/g))
      runInNewContext(script,{document,window,location:new URL(site+'/page/?amount=50000'),URL,URLSearchParams})
    assert.equal(window.dataLayer.length,3)
    assert.equal(window.dataLayer[1][2].page_location,site+'/page/')
    assert.equal(window.dataLayer[2][1],'ai_referral')
  }
})
