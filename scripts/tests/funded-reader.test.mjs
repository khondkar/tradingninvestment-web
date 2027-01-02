import {test,after} from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createServer} from 'vite'
import {fundedResearch,area} from '../funded-discovery.mjs'

const server=await createServer({configFile:false,appType:'custom',server:{middlewareMode:true,watch:null,ws:false,hmr:false},logLevel:'error',optimizeDeps:{noDiscovery:true}})
after(()=>server.close())
const load=name=>server.ssrLoadModule('/src/components/trading/'+name)
const {profileReading,catalogReading}=await load('fundedReader.ts')
const {registerCatalog}=await load('catalogResearch.ts')
const {guideByKey,pageData,questionGuide}=await load('fundedTopics.ts')
const {lookupNames,findFirmName}=await load('firmSearch.ts')
const {exactCatalog}=await load('CatalogGuide.tsx')
const {filterPrograms,emptyFilters}=await load('fundedDirectory.ts')
const list=name=>JSON.parse(fs.readFileSync('src/components/trading/'+name+'.json','utf8'))
const snapshot=JSON.parse(fs.readFileSync('public'+area+'account-options.json','utf8'))
registerCatalog(snapshot)
const plans=list('funded-programs')

test('all named plans have dated evidence and correct $50K examples',()=>{
  for(const p of plans){
    const a=profileReading(p)
    assert.equal(a.id,p.id)
    assert(a.answer.length>8&&a.sources.length&&a.sources.every(s=>s.url.startsWith('https://')&&s.date))
    const amount=a.limit.match(/initial floor is \$([\d,]+)/)
    if(amount){
      const loss=list('funded-metrics')[p.id].metrics.maxLoss.value.match(/^\$([\d,]+)/)
      assert.equal(Number(amount[1].replaceAll(',',''))+Number(loss[1].replaceAll(',','')),50000,p.id)
    }
  }
})
test('fee examples keep one nominal size, currency, date and billing frequency',()=>{
  const a={...snapshot.options[0],size:50000,price:100,status:'listed',currency:'USD',billing:'monthly',promotional:false,plan:'First'}
  const b={...a,price:150,plan:'Second'}
  const other=[{date:'2025-11-10'},{currency:'EUR'},{billing:'one-time'},{size:25000},{status:'conflict'},{promotional:true}].map(x=>({...a,price:5,...x}))
  const item=catalogReading([a,b,...other],a)
  assert.match(item.answer,/\$100 for First to \$150 for Second/)
  assert.equal(item.sources.length,2)
  assert.match(catalogReading([a,...other],other[4]).answer,/disagree/)
  assert(!catalogReading([a,...other],other[4]).answer.includes('$5'))
})
test('alternate spellings resolve to the intended provider and guide',()=>{
  for(const [id,names] of Object.entries(lookupNames))for(const query of names){
    assert.equal(findFirmName(query),id)
    const match=exactCatalog(query)
    if(match)assert.equal(match.id,id,query)
    else assert(filterPrograms({...emptyFilters,query}).some(p=>p.companyId===id),query)
  }
  assert.equal(questionGuide('funded futures account'),guideByKey('futures'))
})
test('scanner index includes every profile, every guide and dated default answers',()=>{
  const paths=[area,...['funded-routes','funded-topics','funded-catalog-routes'].flatMap(name=>list(name).map(r=>r.path))]
  const entries=paths.map(path=>[path,pageData(path)])
  const {pages}=fundedResearch(entries)
  assert.equal(pages.length,paths.length)
  for(const [i,p] of pages.entries()){
    assert.equal(p.answer,entries[i][1].quickAnswer.answer)
    assert.equal(p.url,'https://tradingninvestment.com'+paths[i])
    assert.equal(p.anchor,p.url+'#quick-answer')
    assert.equal(p.data,p.url+'programs.json')
  }
})
