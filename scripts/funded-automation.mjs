import fs from 'node:fs'
import path from 'node:path'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {appendMonths,day,digest,getText,inspectPages,parseDirectory,compareDeals,
  officialConfirms,reviewOffers,scopeFor,validateCatalog} from './funded-sources.mjs'

const root=fileURLToPath(new URL('../',import.meta.url))
const runtime=path.join(root,'.funded-refresh')
const data='src/components/trading/funded-'
const catalog='public/trading/brokerage/funded-accounts/account-options.json'
const allowed=['deals','payouts','payout-periods','payout-history','firm-months','reviews','option-index','metrics'].map(n=>data+n+'.json').concat(catalog)
const read=p=>fs.readFileSync(p,'utf8')
const json=p=>JSON.parse(read(p))
const write=(p,v)=>fs.writeFileSync(p,JSON.stringify(v,null,2)+'\n')
const hash=p=>fs.existsSync(p)?digest(fs.readFileSync(p)):null
const inSite=file=>path.join(root,file)
const onDisk=(location,name)=>path.join(location,data+name+'.json')
const moneySources={
  'mint.json':'https://propfirmmint.com/data/prop-firm-plans.json',
  'pvs.csv':'https://propfirmvs.com/data/prop-firm-rules.csv',
  'pfc.json':'https://propfirmcenter.com/data/plans.json'
}
const stateFile=path.join(runtime,'last-success.json')
const reviewInbox=path.join(runtime,'review-observations.json')
const pathOf=arg=>arg&&path.resolve(arg)
const start=Date.now(),today=day(start)
const flags=process.argv.slice(2)
const mode=flags.find(s=>s.startsWith('--mode='))?.slice(7)??'due'
const dry=flags.includes('--dry-run'),local=flags.includes('--preview')
const home=local&&pathOf(process.env.TNI_NAV_HOME)
const out=home&&path.join(home,'outputs','Funded-Account-Review')
const report={started:new Date(start).toISOString(),mode,dry,topics:{},errors:[],warnings:[]}
function run(stage,args,options={}){
  const {input,env,...rest}=options
  const result=spawnSync(process.execPath,args,{cwd:stage,encoding:'utf8',windowsHide:true,timeout:240000,
    maxBuffer:5_000_000,input,env:{...process.env,...env},...rest})
  if(result.error)throw result.error
  const output=[result.stdout,result.stderr].join('\n').trim()
  if(result.status!==0){
    const e=new Error('Step failed: '+args.slice(0,2).join(' '))
    e.output=output
    throw e
  }
  return output
}
async function guarded(name,fn){
  try{
    const value=await fn()
    report.topics[name]=value
    console.log('Checked',name)
    return true
  }catch(e){
    report.errors.push(name+': '+e.message.split('\n')[0].slice(0,250))
    if(e.output)report.topics[name]={log:e.output.slice(-2000)}
    console.error(report.errors.at(-1))
    return false
  }
}

async function buildCatalog(stage){
  const before=json(path.join(stage,catalog))
  const files=await Promise.all(Object.entries(moneySources).map(async ([key,url])=>[key,await getText(url,{max:12_000_000,timeout:35000})]))
  for(const [name,body] of files)fs.writeFileSync(path.join(stage,name),body)
  const center=json(path.join(stage,'pfc.json')), mint=json(path.join(stage,'mint.json'))
  assert(center.licence===before.providers.center.license&&center.updated<=today&&mint.generatedOn<=today,'License or directory date changed')
  assert(read(path.join(stage,'pvs.csv')).startsWith('firm,market,program,account_size_usd,eval_price_usd,'),'Unexpected fee CSV')
  const server=await createServer({root:stage,configFile:false,appType:'custom',logLevel:'error',
    server:{middlewareMode:true,hmr:false,watch:null,ws:false},optimizeDeps:{noDiscovery:true}})
  try{
    const {pageData}=await server.ssrLoadModule('/src/components/trading/fundedTopics.ts')
    write(path.join(stage,'profiles.json'),pageData('/trading/brokerage/funded-accounts/'))
  }finally{await server.close()}
  try{
    run(stage,['scripts/build-funded-options.mjs','.','profiles.json'])
    const next=json(path.join(stage,catalog))
    const diff=validateCatalog(before,next,today)
    diff.newerConflicts=next.options.filter(o=>o.provider==='tni'&&o.checks.some(c=>!c.match&&c.date>o.date)).map(o=>o.id)
    assert(next.sourceCounts.vs>0&&next.sourceCounts.center>0&&next.sourceCounts.mint>0)
    return {snapshot:next.directorySnapshot,...diff}
  }catch(e){
    for(const name of [catalog,data+'option-index.json'])fs.copyFileSync(inSite(name),path.join(stage,name))
    throw e
  }
}

async function monitor(stage,prior,scope,next){
  const targets=new Map()
  if(scope.daily){
    const metrics=json(onDisk(stage,'metrics'))
    const selected=new Set(['fee','activation','reset','billing','sizes','refund','target','drawdown','dailyLoss','maxLoss','evaluation','payout','payoutLimits','days','consistency','split','contracts','news','copying','holding','restrictions','capacity'])
    for(const [id,r] of Object.entries(metrics))for(const [key,m] of Object.entries(r.metrics)){
      if(!selected.has(key)||!m?.source||!m.source.startsWith('https://'))continue
      if(!targets.has(m.source))targets.set(m.source,[])
      targets.get(m.source).push(id+'/'+key)
    }
  }
  const file=onDisk(stage,'deals'),old=json(file)
  const active=scope.deals?old.offers.filter(o=>o.official&&o.confirmation!=='ended'&&(!o.endsOn||o.endsOn>=today)):[]
  const urls=new Set([...active.map(o=>o.official),...targets.keys()])
  if(!urls.size)return
  const result=await inspectPages(urls,prior.hashes)
  next.hashes=result.hashes
  const checked=Array.from(targets.keys()).filter(u=>result.visible.has(u))
  if(scope.daily){
    report.topics.profileSources={pages:targets.size,readable:checked.length,
      changed:result.changed.filter(u=>targets.has(u)).map(url=>({url,fields:targets.get(url)})),
      initial:checked.filter(u=>!prior.hashes?.[u]).length}
    if(!checked.length)report.errors.push('No official pricing and rule pages responded')
  }
  report.unavailable=result.failed
  if(result.failed.length)report.warnings.push(result.failed.length+' official URLs unavailable. No dates advanced for those pages.')
  if(scope.deals){
    const observations=[],pending=[],unconfirmed=[]
    for(const o of active){
      const text=result.visible.get(o.official)
      if(text&&officialConfirms(o,text))observations.push({...o,status:'confirmed',snapshot:today})
      else{
        const reason=!text?'Unavailable':'Exact terms need review'
        pending.push({brand:o.brand,code:o.code,official:o.official,reason})
        unconfirmed.push({...o,status:'review',reason,snapshot:today})
      }
    }
    const updated=reviewOffers(old,[...observations,...unconfirmed],today)
    if(active.length)write(file,updated)
    report.topics.deals={total:old.offers.length,expired:old.offers.filter(o=>o.confirmation==='ended'||(o.endsOn&&o.endsOn<today)).length,
      confirmed:observations.map(o=>[o.brand,o.code]),pending}
    if(active.length&&!active.some(o=>result.visible.has(o.official)))report.errors.push('All official deal pages unavailable')
  }
}

function refreshReviews(stage){
  const inbox=fs.existsSync(reviewInbox)&&!process.env.FUNDED_REVIEW_FILE&&!process.env.FUNDED_REVIEW_FEED_URL
  const configured=Boolean(process.env.TRUSTPILOT_API_KEY||process.env.FUNDED_REVIEW_FILE||process.env.FUNDED_REVIEW_FEED_URL||inbox)
  const before=json(onDisk(stage,'reviews'))
  const log=run(stage,['scripts/refresh-funded-data.mjs','--reviews-only'],{env:{FUNDED_REVIEW_FILE:inbox?reviewInbox:pathOf(process.env.FUNDED_REVIEW_FILE)||''}})
  const after=json(onDisk(stage,'reviews'))
  const sources=['trustpilot','match','myfxbook'].map(provider=>({
    provider,profiles:Object.keys(after[provider]).length,
    updated:Object.keys(after[provider]).filter(id=>JSON.stringify(before[provider][id])!==JSON.stringify(after[provider][id])).length,
    missingOrStale:Object.entries(after[provider]).filter(([,r])=>!r.status&&Date.parse(r.snapshot??after.checkedAt)<start-7*86400000).map(([id])=>id)
  }))
  if(!configured)report.warnings.push('Review API and partner export are unconfigured. Ratings and source dates retained.')
  return {configured,sources,log,inbox}
}

function verify(stage){
  const tests=fs.readdirSync(path.join(stage,'scripts/tests')).filter(s=>/^funded-.*\.test\.mjs$/.test(s)).map(s=>'scripts/tests/'+s)
  assert(tests.length>=3,'Missing validation suite')
  const output=run(stage,['--test','--test-reporter=spec',...tests])
  const passed=Number(output.match(/pass (\d+)/)?.[1])
  assert(passed>0,'No scanner tests ran')
  return {passed}
}
function stageFiles(stage){
  for(const name of ['package.json','public/sitemap.xml','public/favicon.svg','src','scripts/tests',...(local?['scripts/search-sitemap.mjs']:[]),catalog]){
    fs.cpSync(inSite(name),path.join(stage,name),{recursive:true,filter:p=>!fs.lstatSync(p).isSymbolicLink()})
  }
  for(const file of fs.readdirSync(inSite('scripts')).filter(f=>/funded.*\.mjs$/.test(f)))fs.copyFileSync(inSite('scripts/'+file),path.join(stage,'scripts',file))
}
function buildPreview(stage,preview){
  const js=read(path.join(home,'work','funded-navigation','build.mjs'))
  assert(js.includes('TNI_SCANNER_STAGING'),'Missing safe preview output switch')
  const log=run(stage,['--input-type=module','-','--scanner'],{input:js,env:{TNI_SCANNER_STAGING:preview}})
  const files=fs.readdirSync(preview,{recursive:true}).filter(n=>fs.statSync(path.join(preview,n)).isFile())
  const main='Funded-Account-Scanner.html'
  const base='trading/brokerage/funded-accounts/'
  const allowed=new Set([main,'sitemap-funded-accounts.xml',...['sitemap.xml','scanner.js','scanner.css','account-options.json','research-index.json'].map(f=>base+f)])
  assert.equal(read(path.join(preview,'sitemap-funded-accounts.xml')),read(path.join(preview,base,'sitemap.xml')),'Scanner sitemaps disagree')
  for(const route of [base,...['funded-routes','funded-topics','funded-catalog-routes'].flatMap(source=>
      json(path.join(stage,'src/components/trading/'+source+'.json')).map(r=>r.path.slice(1)))]){
    assert(route.startsWith(base)&&/^(?:[a-z0-9-]+\/)?$/.test(route.slice(base.length)),'Invalid preview route')
    allowed.add(route+'index.html')
    allowed.add(route+'programs.json')
  }
  assert(files.length===allowed.size&&files.every(f=>allowed.has(f.split(path.sep).join('/'))),'Preview files incomplete')
  const primary=json(path.join(preview,'trading/brokerage/funded-accounts/programs.json'))
  assert.equal(primary.programCount,json(onDisk(stage,'programs')).length)
  assert.equal(primary.deals.offers.length,json(onDisk(stage,'deals')).offers.length)
  assert.equal(primary.accountCatalog.optionCount,json(path.join(stage,catalog)).optionCount)
  const html=read(path.join(preview,main))
  assert(html.includes('tni-preview-options')&&html.includes('noindex')&&html.includes('nx-launch'),'Incomplete scanner')
  report.preview=log
  return files.filter(f=>f!==main).concat(main)
}

function commit(changes,backup){
  const done=[]
  try{
    for(const {from,to,previous,rel} of changes){
      assert.equal(hash(to),previous,'Concurrent edit detected in '+rel)
      fs.mkdirSync(path.dirname(to),{recursive:true})
      const undo=path.join(backup,rel)
      fs.mkdirSync(path.dirname(undo),{recursive:true})
      if(previous)fs.copyFileSync(to,undo)
      const tmp=to+'.pending-'+process.pid
      try{fs.copyFileSync(from,tmp);fs.renameSync(tmp,to)}
      finally{fs.rmSync(tmp,{force:true})}
      done.push({to,undo,previous})
    }
  }catch(e){
    for(const {to,undo,previous} of done.reverse())if(previous)fs.copyFileSync(undo,to);else fs.rmSync(to,{force:true})
    throw e
  }
}

async function main(){
  assert(!local||home&&fs.existsSync(path.join(out,'Funded-Account-Scanner.html')),'Set TNI_NAV_HOME to the scanner review project')
  fs.mkdirSync(runtime,{recursive:true})
  const lock=path.join(runtime,'running')
  if(fs.existsSync(lock)&&start-fs.statSync(lock).mtimeMs>3600000)fs.unlinkSync(lock)
  fs.writeFileSync(lock,String(process.pid),{flag:'wx'})
  let stage
  try{
    const prior=fs.existsSync(stateFile)?json(stateFile):{}
    const next=structuredClone(prior)
    const scope=report.scope=scopeFor(mode,prior,start)
    const inputHash=hash(reviewInbox)
    const pending=inputHash&&inputHash!==prior.processedReviewFile&&!process.env.FUNDED_REVIEW_FILE&&!process.env.FUNDED_REVIEW_FEED_URL
    const original=new Map(allowed.map(n=>[n,hash(inSite(n))]))
    const oldPreview=local&&hash(path.join(out,'Funded-Account-Scanner.html'))
    stage=fs.mkdtempSync(path.join(runtime,'job-'))
    stageFiles(stage)
    const preview=path.join(stage,'preview')
    if(scope.deals)await guarded('directory',async()=>compareDeals(parseDirectory(await getText('https://www.propscorer.com/deals')),json(onDisk(stage,'deals')).offers))
    const inspection=guarded('sourceCheck',()=>monitor(stage,prior,scope,next).then(()=>({finished:true})))
    if(scope.daily){
      await guarded('payouts',async()=>{
        const log=run(stage,['scripts/refresh-funded-data.mjs','--payouts-only'])
        const data=json(onDisk(stage,'payouts'))
        return {asOf:data.asOf,listings:data.records.length,log}
      })
      await guarded('firmMonths',async()=>{
        const file=onDisk(stage,'firm-months'),old=json(file)
        const updated=await appendMonths(old,json(onDisk(stage,'payouts')))
        if(updated.months.length>old.months.length)write(file,updated)
        return {latest:updated.months.at(-1).month,added:updated.months.length-old.months.length}
      })
      await guarded('catalog',()=>buildCatalog(stage))
    }
    if(scope.weekly||(mode==='due'&&pending)){
      await guarded('reviews',()=>{
        const result=refreshReviews(stage)
        if(result.inbox)next.processedReviewFile=inputHash
        return result
      })
    }
    if(scope.weekly){
      await guarded('discovery',async()=>{
        const rows=json(path.join(stage,catalog)).options
        if(scope.daily&&!report.topics.catalog?.snapshot)throw Error('Catalog unavailable for discovery')
        const previous=new Set(prior.options||json(inSite(catalog)).options.map(o=>o.id))
        const ids=new Set(prior.firms||json(inSite(catalog)).firms.map(f=>f.id))
        next.options=rows.map(o=>o.id)
        next.firms=[...new Set(rows.map(o=>o.firmId))]
        return {newFirms:next.firms.filter(id=>!ids.has(id)),newPlans:rows.filter(o=>!previous.has(o.id)).map(o=>o.id),
          withoutGuide:next.firms.filter(id=>!rows.some(o=>o.firmId===id&&o.profile))}
      })
    }
    await inspection
    report.tests=verify(stage)
    console.log('Passed',report.tests.passed,'checks')
    const updates=[]
    function update(from,to,previous,rel){
      if(hash(from)!==previous)updates.push({from,to,previous,rel})
    }
    for(const n of allowed)update(path.join(stage,n),inSite(n),original.get(n),'site/'+n)
    report.changed=updates.map(x=>x.rel)
    if(local){
      assert.equal(hash(path.join(out,'Funded-Account-Scanner.html')),oldPreview,'Scanner was edited during refresh')
      const files=buildPreview(stage,preview)
      for(const name of files){
        const to=path.join(out,name)
        update(path.join(preview,name),to,name==='Funded-Account-Scanner.html'?oldPreview:hash(to),'preview/'+name)
      }
    }
    for(const [n,h] of original)assert.equal(hash(inSite(n)),h,'Scanner source changed during refresh')
    if(!dry){
      if(scope.daily&&report.topics.catalog?.snapshot&&report.topics.payouts?.asOf&&report.topics.firmMonths?.latest&&report.topics.profileSources?.readable)next.daily=today
      if(scope.weekly&&report.topics.reviews?.sources&&report.topics.discovery&&(!scope.daily||next.daily===today))next.weekly=today
      if(!next.options&&scope.daily){
        next.options=json(inSite(catalog)).options.map(o=>o.id)
        next.firms=json(inSite(catalog)).firms.map(o=>o.id)
      }
      write(path.join(stage,'state.json'),next)
      update(path.join(stage,'state.json'),stateFile,hash(stateFile),'state.json')
      const backup=path.join(runtime,'backup-'+start)
      commit(updates,backup)
      if(report.topics.reviews?.inbox&&inputHash===hash(reviewInbox)){
        fs.renameSync(reviewInbox,path.join(runtime,'reviews-accepted-'+start+'.json'))
      }
      const backups=fs.readdirSync(runtime).filter(n=>/^backup-\d{13}$/.test(n)).sort()
      for(const n of backups.slice(0,-5))fs.rmSync(path.join(runtime,n),{recursive:true,force:true})
    }
    report.applied=!dry
  }catch(e){
    report.errors.push(e.message.split('\n')[0].slice(0,400))
    if(e.output)fs.writeFileSync(path.join(runtime,'failure.log'),e.output)
    console.error(e.stack?.slice(0,850))
  }finally{
    if(stage)fs.rmSync(stage,{recursive:true,force:true,maxRetries:3})
    report.finished=new Date().toISOString()
    const name=dry?'dry-run.json':'latest.json'
    write(path.join(runtime,name),report)
    if(!dry&&report.scope?.weekly)write(path.join(runtime,'weekly.json'),report)
    if(!dry&&report.scope?.daily)write(path.join(runtime,'daily.json'),report)
    fs.rmSync(lock,{force:true})
    console.log('Report:',path.join(runtime,name))
    for(const warning of report.warnings)console.warn(warning)
    if(report.errors.length)process.exitCode=1
  }
}
await main()
