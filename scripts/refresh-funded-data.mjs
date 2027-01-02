// Run from the project root. No direct publication. See scripts/funded-refresh.md.
import {readFile,writeFile,rename,rm} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {setTimeout as delay} from 'node:timers/promises'
import assert from 'node:assert/strict'

const data='src/components/trading/funded-'
const windows=['7d','30d']
const base='https://payoutjunction.com'
const providers=['trustpilot','match','myfxbook']
const DAY=86400000
const isoDay=ms=>new Date(ms).toISOString().slice(0,10)
const positive=n=>Number.isSafeInteger(n)&&n>0
const json=async path=>JSON.parse(await readFile(path,'utf8'))
const encode=value=>JSON.stringify(value,null,2)+'\n'
const visibleInt=text=>Number(text.replaceAll(',',''))

const archive=base+'/statistics/archive'
const money=n=>Number.isFinite(n)&&n>0
const monthIndex=s=>{
  assert(/^\d{4}-(0[1-9]|1[012])$/.test(s),'Invalid payout month')
  return Number(s.slice(0,4))*12+Number(s.slice(-2))
}
// Use the index for file discovery only. Its headline numbers may be from a
// different vintage. Always use one release for the entire chart and CSV.
export function payoutHistoryUpdate(old,release,period,now=Date.now()){
  const {generated_at,frozen,attribution,licence,licence_url,history_to_date:series,month}=release
  assert.equal(release.period,period)
  assert.equal(frozen,true,'Expected a frozen monthly release')
  assert.equal(licence,'CC-BY-4.0')
  assert.equal(licence_url,'https://creativecommons.org/licenses/by/4.0/')
  assert(typeof attribution==='string'&&attribution.startsWith('Payout Junction,')&&!/[\r\n]/.test(attribution),'Missing release credit')
  const end=monthIndex(period)
  assert(end>=monthIndex(old.period)&&end<monthIndex(isoDay(now).slice(0,7)),'Stale or incomplete month')
  const cut=Date.parse(generated_at)
  assert(cut<=now&&monthIndex(isoDay(cut).slice(0,7))>end,'Invalid release date')
  assert(series.length>=old.history_to_date.length&&series[0].month===old.history_to_date[0].month,'History shortened')
  const history_to_date=series.map(({month,usd,count,median},i)=>{
    assert.equal(monthIndex(month),end-series.length+1+i,'Missing or repeated month')
    assert(money(usd)&&positive(count)&&money(median)&&median<=usd,'Invalid month metrics')
    return {month,usd,count,median}
  })
  const {usd,count,median,firms,average}=month
  assert.deepEqual(history_to_date.at(-1),{month:period,usd,count,median},'Headline and history disagree')
  assert(positive(firms)&&Math.abs(usd/count-average)<0.01,'Invalid monthly summary')
  const size_buckets=release.size_buckets.map(({lo,hi,count,usd})=>{
    assert(Number.isSafeInteger(count)&&count>=0&&Number.isFinite(usd)&&usd>=lo*count&&
      (hi===null||usd<=hi*count)&&(count||usd===0),'Invalid size band')
    return {lo,hi,count,usd}
  })
  assert.deepEqual(size_buckets.map(({lo,hi})=>[lo,hi]),old.size_buckets.map(({lo,hi})=>[lo,hi]),'Size thresholds changed')
  const sum=(rows,key)=>rows.reduce((v,row)=>v+row[key],0)
  assert.equal(sum(size_buckets,'count'),count,'Incomplete transfer counts')
  assert(Math.abs(sum(size_buckets,'usd')-usd)<=0.05,'Incomplete transfer totals')
  const top5=release.top5.map(({firm,usd,count},i)=>{
    assert(typeof firm==='string'&&firm.trim()&&positive(count)&&money(usd)&&
      (!i||usd<=release.top5[i-1].usd),'Invalid leading firm')
    return {firm,usd,count}
  })
  assert(top5.length===5&&new Set(top5.map(f=>f.firm)).size===5&&
    sum(top5,'count')<=count&&sum(top5,'usd')<=usd,'Invalid leading firms')
  const next={period,generated_at,frozen,source:archive+'/'+period+'.json',attribution,licence,licence_url,
    month:{usd,count,firms,average,median},history_to_date,size_buckets,top5}
  if(period===old.period)assert.deepEqual(next,old,'Frozen release changed')
  return next
}
export async function refreshPayoutHistory(old,get=request,now=Date.now()){
  const index=await (await get(archive)).text()
  const periods=Array.from(index.matchAll(/href=["'][^"']*?(\d{4}-\d\d)\.json["']/g),m=>m[1])
  const period=periods.sort().at(-1)
  assert(period&&period>=old.period,'Archive missing latest release')
  if(period===old.period)return old
  const release=await (await get(archive+'/'+period+'.json')).json()
  return payoutHistoryUpdate(old,release,period,now)
}

export function parsePayouts(html){
  const asOf=html.match(/<time\b[^>]*datetime="([^"]+)"[^>]*data-sync=/i)?.[1]
  assert(Number.isFinite(Date.parse(asOf)),'Missing payout update time')
  const table=html.match(/<tbody\b[^>]*>([\s\S]*?)<\/tbody>/i)?.[1]??''
  const records=[]
  for(const [,row] of table.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)){
    const listing=row.match(/<a class="fname" href="(\/firms\/[a-z0-9-]+)">([^<]+)<\/a>/)
    // Use displayed dollars. The site's sorting attribute is in a different unit.
    const cells=row.match(/<td class="total"[^>]*>\$([\d,]+)<\/td>\s*<td[^>]*>([\d,]+)<\/td>/)
    assert(listing&&cells,'Unrecognized payout table row')
    const profile=base+listing[1],brand=listing[2].replaceAll('&amp;','&').trim()
    const [totalUSD,transactions]=cells.slice(1).map(visibleInt)
    const methods=Array.from(row.matchAll(/<span class="rchip"[^>]*>([^<]+)<\/span>/g),m=>m[1])
    assert(positive(totalUSD)&&positive(transactions)&&brand&&methods.length,'Incomplete payout record')
    assert(!records.some(r=>r.profile===profile||r.brand===brand),'Duplicate payout listing')
    records.push({profile,brand,totalUSD,transactions,methods})
  }
  assert(records.length&&records.length===(html.match(/class="fname"/g)??[]).length,'Incomplete payout table')
  return {asOf,records}
}

class SnapshotMismatch extends Error {}
export function payoutUpdate(old,periods,pages,now=Date.now()){
  const parsed={}
  for(const key of ['alltime',...windows]){
    const prior=key==='alltime'?old:periods[key]
    assert.equal(prior.source,base+'/'+key)
    const page=parsed[key]=parsePayouts(pages[key])
    const time=Date.parse(page.asOf)
    assert(time>=Date.parse(prior.asOf)&&time<=now+300000&&now-time<=2*DAY,'Stale or future payout timestamp')
    if(page.asOf!==parsed.alltime.asOf)throw new SnapshotMismatch('Mismatched payout snapshots')
    assert(page.records.length>=Object.keys(prior.records).length*0.90,'Missing too many payout records')
  }
  // Reviewed Jan 2, 2027. The source profile links to iqcapital.io. This
  // measures the brand across all markets, never a single challenge.
  const approvedListing={id:'iq-capital',brand:'IQ Capital',profile:base+'/firms/iq-capital',programIds:['iq-capital']}
  const seen=new Set()
  const records=parsed.alltime.records.map(item=>{
    const saved=old.records.find(r=>r.profile===item.profile)
    if(!saved&&item.profile===approvedListing.profile&&item.brand===approvedListing.brand){
      assert(!old.records.some(r=>r.id===approvedListing.id||r.brand===item.brand||r.programIds.includes('iq-capital')),'Conflicting IQ Capital mapping')
      return {...approvedListing,...item}
    }
    assert(saved&&saved.brand===item.brand,'New or renamed firm needs manual mapping')
    seen.add(saved.profile)
    assert(item.totalUSD>=saved.totalUSD&&item.transactions>=saved.transactions,'All-time totals decreased')
    assert(item.totalUSD<=saved.totalUSD*1.5+1000000,'Unexpected all-time payout increase')
    return {...saved,...item}
  })
  assert.equal(seen.size,old.records.length,'A mapped firm disappeared')
  const recent={}
  for(const key of ['30d','7d']){
    const {asOf,records:items}=parsed[key]
    const entries=items.map(({profile,brand,totalUSD,transactions})=>{
      const current=records.find(r=>r.profile===profile)
      const parent=key==='30d'?current:recent['30d'].records[brand]
      assert(current?.brand===brand&&parent&&totalUSD<=parent.totalUSD&&transactions<=parent.transactions,'Inconsistent payout windows')
      return [brand,{totalUSD,transactions}]
    })
    recent[key]={...periods[key],asOf,records:Object.fromEntries(entries)}
  }
  return [{...old,asOf:parsed.alltime.asOf,records},{...periods,...recent}]
}

// Input contains only already mapped profiles. Never infer the firm from a name
// or apply a brand's rating to a similarly named product.
export function reviewUpdate(old,updates,now=Date.now()){
  assert(Array.isArray(updates)&&updates.length,'No review observations')
  const result=structuredClone(old),seen=new Set()
  for(const row of updates){
    const {provider,id,url,snapshot,status,score,count}=row
    assert(providers.includes(provider)&&Object.hasOwn(old[provider],id),'Unknown review profile')
    const key=provider+':'+id
    assert(!seen.has(key),'Duplicate review profile')
    seen.add(key)
    const before=old[provider][id]
    assert(url===before.url,'Mismatched review URL')
    assert(/^\d{4}-\d\d-\d\d$/.test(snapshot)&&Number.isFinite(Date.parse(snapshot))&&isoDay(snapshot)===snapshot&&
      snapshot>=(before.snapshot??old.checkedAt)&&snapshot<=isoDay(now)&&Date.parse(snapshot)>=now-7*DAY,'Stale or invalid review date')
    const entry={url,snapshot}
    if(status==='closed'||status==='withheld'){
      assert(score==null&&count==null,'Restricted review contains a score')
      entry.status=status
    }else{
      assert(!before.status,'Reopening a restricted listing requires manual review')
      assert((status===undefined||status==='published')&&positive(count)&&Number.isInteger(score*10)&&typeof score==='number'&&score>=1&&score<=5,'Invalid score or count')
      assert(!before.count||count>=before.count*.8,'Unusual review count drop')
      Object.assign(entry,{score,count})
    }
    result[provider][id]=entry
    if(snapshot>result.checkedAt)result.checkedAt=snapshot
  }
  if(result.checkedAt!==old.checkedAt){
    for(const site of providers)for(const item of Object.values(result[site]))item.snapshot??=old.checkedAt
  }
  return result
}

async function request(url,headers={}){
  const response=await fetch(url,{headers,redirect:'error',signal:AbortSignal.timeout(20000)})
  if(!response.ok)throw Error('HTTP '+response.status)
  return response
}
const normalize=s=>s?.toLowerCase().replace(/^www\./,'')
export async function trustpilotObservation(id,profile,apiKey,get=request){
  const domain=normalize(new URL(profile.url).pathname.split('/review/')[1])
  assert(domain&&!profile.status,'Restricted or incomplete profile')
  const url='https://datasolutions.trustpilot.com/v1/business-units'
  const headers={apikey:apiKey}
  const {businessUnits}=await (await get(url+'?domain='+encodeURIComponent(domain),headers)).json()
  assert(businessUnits?.length===1&&/^[a-f0-9]{24}$/i.test(businessUnits[0].id),'Ambiguous domain match')
  const unit=await (await get(url+'/'+businessUnits[0].id,headers)).json()
  assert(unit.id===businessUnits[0].id&&normalize(unit.name?.identifying)===domain,'Wrong domain returned by provider')
  assert(unit.status==='active','Inactive Trustpilot profile needs review')
  return {provider:'trustpilot',id,url:profile.url,snapshot:isoDay(Date.now()),score:unit.score?.trustScore,count:unit.numberOfReviews?.total}
}

async function save(files,dry){
  const pending=[]
  for(const [name,value] of Object.entries(files)){
    const path=data+name+'.json'
    const previous=await readFile(path,'utf8'),content=encode(value)
    if(content!==previous)pending.push({path,tmp:path+'.'+process.pid+'.tmp',content,previous})
  }
  console.log(dry?'Would update':'Updating',pending.map(x=>x.path).join(', ')||'nothing')
  if(dry)return
  const committed=[]
  try{
    for(const f of pending)await writeFile(f.tmp,f.content,'utf8')
    for(const f of pending){await rename(f.tmp,f.path);committed.push(f)}
  }catch(e){
    for(const f of committed)await writeFile(f.path,f.previous,'utf8')
    throw e
  }finally{
    for(const f of pending)await rm(f.tmp,{force:true})
  }
}

// The leaderboard and its two rolling windows can roll over mid-read.
// Retry a mixed batch as a unit. Never relax the timestamp check.
export async function synchronizedPayouts(old,periods,get=request,wait=delay){
  for(let attempt=0; ;attempt++){
    const entries=await Promise.all(['alltime',...windows].map(async key=>[key,await (await get(base+'/'+key)).text()]))
    try{return payoutUpdate(old,periods,Object.fromEntries(entries))}
    catch(error){
      if(!(error instanceof SnapshotMismatch)||attempt>=2)throw error
      await wait((attempt+1)*2500)
    }
  }
}

async function main(){
  const dry=process.argv.includes('--dry-run')
  const env=process.env
  let errors=0
  async function guarded(label,fn){
    try{await fn()}catch(e){
      errors++
      console.warn(label+' skipped. Previous data retained. '+(e.name==='AssertionError'?e.message.split('\n')[0]:/^HTTP \d+$/.test(e.message)?e.message:'Request, validation or write failed.'))
    }
  }
  if(!process.argv.includes('--reviews-only'))await guarded('Payout Junction',async()=>{
    const [all,recent]=await synchronizedPayouts(await json(data+'payouts.json'),await json(data+'payout-periods.json'))
    console.log('Payout Junction',all.asOf,all.records.length,'listings')
    await save({payouts:all,'payout-periods':recent},dry)
  })
  if(!process.argv.includes('--reviews-only'))await guarded('Monthly payout history',async()=>{
    const previous=await json(data+'payout-history.json')
    const monthly=await refreshPayoutHistory(previous)
    console.log('Payout Junction release',monthly.period,monthly.history_to_date.length,'months')
    if(previous!==monthly)await save({'payout-history':monthly},dry)
  })
  if(process.argv.includes('--payouts-only')){
    if(errors)process.exitCode=1
    return
  }
  const path=data+'reviews.json'
  let profiles=await json(path)
  const originals=profiles
  if(env.TRUSTPILOT_API_KEY){
    let failures=0,checked=0
    for(const [id,profile] of Object.entries(profiles.trustpilot)){
      if(profile.status||!profile.score)continue
      try{
        const observation=await trustpilotObservation(id,profile,env.TRUSTPILOT_API_KEY)
        profiles=reviewUpdate(profiles,[observation])
        checked++
      }catch(e){
        console.warn('Trustpilot retained previous snapshot for',id)
        failures++
        if(['HTTP 401','HTTP 403','HTTP 429'].includes(e.message)||failures>=5)break
      }
      await delay(500)
    }
    if(failures)errors++
    console.log('Trustpilot profiles checked:',checked)
  }else console.log('No Trustpilot API key. Keeping existing ratings and dates.')
  if(env.FUNDED_REVIEW_FILE||env.FUNDED_REVIEW_FEED_URL)await guarded('Review export',async()=>{
    let rows
    if(env.FUNDED_REVIEW_FILE)rows=await json(env.FUNDED_REVIEW_FILE)
    else{
      const feed=new URL(env.FUNDED_REVIEW_FEED_URL)
      assert(feed.protocol==='https:'&&!feed.username&&!feed.password,'Expected HTTPS review feed')
      rows=await (await request(feed)).json()
    }
    profiles=reviewUpdate(profiles,rows)
    console.log('Review export observations:',rows.length)
  })
  else console.log('No partner feed supplied. Keeping prior source observations.')
  if(profiles!==originals)await save({reviews:profiles},dry)
  if(errors)process.exitCode=1
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)await main()
