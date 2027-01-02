import assert from 'node:assert/strict'
import {setTimeout as delay} from 'node:timers/promises'
import {createHash} from 'node:crypto'
import {parsePayouts} from './refresh-funded-data.mjs'

export const day = (time = Date.now()) => new Date(time).toISOString().slice(0,10)
const validDay = s => /^\d{4}-\d\d-\d\d$/.test(s) && Number.isFinite(Date.parse(s)) && day(Date.parse(s)) === s
export const digest = text => createHash('sha256').update(text).digest('hex')
const safeName = x => x.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]/g,'')
const textOf = html => html.replace(/<(script|style|noscript|svg|template)\b[^>]*>[\s\S]*?<\/\1>/gi,' ')
  .replace(/<!--[\s\S]*?-->/g,'').replace(/<[^>]*>/g,' ').replace(/&(?:nbsp|#160);/gi,' ')
  .replace(/&amp;/gi,'&').replace(/\s+/g,' ').trim()

// Only request known public sources, never URLs supplied by a downloaded directory.
export async function getText(address, {max=6_000_000, timeout=15000}={}) {
  const u = new URL(address)
  assert(u.protocol==='https:' && !u.username && !u.password && !u.port && /^[a-z0-9.-]+\.[a-z]{2,}$/.test(u.hostname),'Invalid source')
  const response=await fetch(u,{redirect:'error',signal:AbortSignal.timeout(timeout),
    headers:{'User-Agent':'TradingNInvestment/1.0 (+https://tradingninvestment.com/)'}})
  if(!response.ok) throw Error('HTTP '+response.status)
  assert(Number(response.headers.get('content-length')||0)<=max,'Source too big')
  const chunks=[]
  let size=0
  for await(const buf of response.body){
    size+=buf.length
    assert(size<=max,'Source too big')
    chunks.push(buf)
  }
  assert(size>0,'Empty source')
  return Buffer.concat(chunks).toString('utf8')
}

export function scopeFor(mode, prior={}, now=Date.now()){
  const today=day(now)
  const weekday=(new Date(now).getUTCDay()+6)%7
  const monday=day(now-weekday*86400000)
  assert(['due','deals','daily','weekly','all'].includes(mode),'Invalid refresh mode')
  return {deals:['due','deals','all'].includes(mode),
    daily:mode==='all'||mode==='daily'||(mode==='due'&&(!prior.daily||prior.daily<today)),
    weekly:mode==='all'||mode==='weekly'||(mode==='due'&&(!prior.weekly||prior.weekly<monday))}
}

export function parseDirectory(html){
  const list=[]
  for(const [,card] of html.matchAll(/<article class="deal-card[^"]*"[^>]*>([\s\S]*?)<\/article>/gi)){
    const brand=textOf(card.match(/<a class="deal-firm"[^>]*>([\s\S]*?)<\/a>/)?.[1]||'')
    const code=card.match(/data-code="([^"]+)"/)?.[1]||null
    const offer=textOf(card.match(/<p class="deal-title">([\s\S]*?)<\/p>/)?.[1]||'')
    assert(brand && brand.length<=100 && offer && offer.length<=500 && (!code||/^[\w. -]{1,50}$/.test(code)),'Unexpected deal card')
    list.push({brand,code,offer})
  }
  const count=Number(textOf(html).match(/\b(\d+)\s+active deals\b/i)?.[1])
  assert(list.length && list.length===count,'Incomplete deal directory')
  return list
}
export function compareDeals(cards,offers){
  const key=x=>safeName(x.brand)+'/'+(x.code??'').toUpperCase()
  const known=new Map(offers.map(o=>[key(o),o]))
  const candidates=cards.filter(row=>{
    const old=known.get(key(row))
    return !old||!old.propScorer||row.offer.match(/\d+(?:\.\d+)?%/)?.[0]!==old.detail.match(/\d+(?:\.\d+)?%/)?.[0]
  })
  const disappeared=offers.filter(o=>o.propScorer&&!cards.some(c=>key(c)===key(o))).map(o=>({brand:o.brand,code:o.code}))
  return {listings:cards.length,candidates,disappeared}
}

// Never renew a date from HTTP 200, a directory claim, or a code alone. Only a
// plain, unqualified offer can be re-confirmed from a code/discount phrase.
// Conditional deals need the complete published text or a reviewed observation.
const campaignRules=[
  ['lucidtrading.com','VAULT','Lucid lists this checkout code. The discount varies or is unspecified.',/for the best deal use code\s*:\s*VAULT\b/i],
  ['purdia.com','DEC40','Check the selected plan for the discount on this Purdia checkout code.',/code DEC40 applied at checkout/i],
  ['goatfundedfutures.com','NEWYEAR55','55% off GOAT Funded Futures plans.',/55%\s*off on all plans code:\s*NEWYEAR55\b/i],
  ['holaprime.com','FLY20','20% off Hola Prime Fly challenges.',/20% off on all fly challenges code:\s*FLY20\b/i],
  ['blueberryfutures.com','FUTURES60','60% off Blueberry Futures.',/60% off\s*-\s*use code FUTURES60\b/i],
  ['futureify.com','WELCOME40','40% off the first Futureify challenge.',/first challenge\? take 40% off use code WELCOME40\b/i],
  ['help.blueberryfunded.com','PRIME50','New Prime users get 50% off one checkout.',/PRIME50 - 50% off Prime for new users,\s*limited to one checkout per customer/i],
  ['help.blueberryfunded.com','PRIME30','30% off Prime for existing customers.',/PRIME30 - 30% off Prime for existing (?:users|customers)/i],
  ['help.blueberryfunded.com','FLEX30','30% off Flex 1-Step.',/FLEX30 - 30% off Flex 1-Step\b/i],
  ['help.blueberryfunded.com','BERRY22','22% off across programs.',/BERRY22 - 22% off all products/i],
]
export function officialConfirms(offer,visible){
  if(!offer.official||!offer.code||!(/^[A-Za-z0-9_-]{3,40}$/.test(offer.code)))return false
  const rule=campaignRules.find(([host,c,d])=>new URL(offer.official).hostname===host&&offer.code===c&&offer.detail===d)
  if(rule&&!offer.endsOn){
    const hit=visible.match(rule[3])
    return Boolean(hit&&!/\b(expired|ended|inactive|invalid|unavailable)\b/i.test(visible.slice(Math.max(0,hit.index-65),hit.index+hit[0].length+65)))
  }
  const code=new RegExp('(?:^|[^a-z0-9_-])'+offer.code+'(?:$|[^a-z0-9_-])','i')
  return visible.split(/[!?\n]|(?<!\d)\.(?!\d)/).some(line=>{
    if(!code.test(line)||line.length>400||/\b(expired|ended|invalid|previous|unavailable|inactive|formerly|ends?|until|through|exclusions?|except)\b/i.test(line))return false
    if(offer.endsOn)return false
    return offer.detail.length>=24&&line.toLowerCase().includes(offer.detail.replace(/\.$/,'').toLowerCase())
  })
}

export function reviewOffers(old, observations, today=day()){
  assert(validDay(today)&&validDay(old.checkedAt)&&old.checkedAt<=today,'Invalid deal date')
  const next=structuredClone(old),seen=new Set()
  for(const obs of observations){
    const matches=next.offers.filter(o=>o.brand===obs.brand&&o.code===obs.code&&o.official===obs.official&&o.endsOn===obs.endsOn&&o.detail===obs.detail)
    assert(matches.length===1&&obs.official?.startsWith('https://'),'Unmatched or ambiguous official offer')
    const o=matches[0]
    assert(!seen.has(o)&&validDay(obs.snapshot)&&obs.snapshot>=(o.checkedAt??old.checkedAt)&&obs.snapshot<=today,'Repeated, stale or future deal check')
    seen.add(o)
    assert(!o.endsOn||o.endsOn>=obs.snapshot,'Expired deal cannot be renewed')
    assert(['confirmed','ended','review'].includes(obs.status),'Unknown deal status')
    assert(!o.lastAttemptAt||obs.snapshot>=o.lastAttemptAt,'Stale offer attempt')
    if(obs.status==='review'){
      // A failed check must never replace a firm's last successful confirmation.
      o.checkedAt??=old.checkedAt
      o.lastAttemptAt=obs.snapshot
      o.checkIssue=obs.reason==='Unavailable'?'unavailable':'terms'
    }else{
      delete o.lastAttemptAt
      delete o.checkIssue
      o.checkedAt=obs.snapshot
      if(obs.snapshot>next.checkedAt)next.checkedAt=obs.snapshot
    }
    o.confirmation=obs.status
  }
  if(next.checkedAt>old.checkedAt)for(const o of next.offers)o.checkedAt??=old.checkedAt
  return next
}

export async function inspectPages(sources, oldHashes={}, get=getText, limit=5){
  const hosts=new Map(),failed=[],changed=[],visible=new Map(),hashes={...oldHashes}
  for(const source of new Set(sources)){
    const host=new URL(source).hostname
    if(!hosts.has(host))hosts.set(host,[])
    hosts.get(host).push(source)
  }
  const queue=[...hosts.values()].sort((a,b)=>b.length-a.length)
  async function worker(){
    while(queue.length){
      let blocked=false
      const group=queue.shift()
      for(const [i,url] of group.entries()){
        if(blocked){failed.push({url,reason:'Host rate limit'});continue}
        if(i)await delay(650)
        try{
          const plain=textOf(await get(url,{timeout:11000,max:5_000_000}))
          assert(plain.length>=120&&!/just a moment\.\.\.|verify you are human|access denied|^404\b|^page not found/i.test(plain.slice(0,250)),'Page unavailable')
          const hash=hashes[url]=digest(plain)
          if(oldHashes[url]&&oldHashes[url]!==hash)changed.push(url)
          visible.set(url,plain)
        }catch(e){
          blocked=e.message==='HTTP 429'
          failed.push({url,reason:/^HTTP \d+$/.test(e.message)?e.message:'Unavailable or unreadable'})
        }
      }
    }
  }
  await Promise.all(Array.from({length:limit},worker))
  return {visible,hashes,failed,changed}
}

export function parseFirmMonth(html,month,directory,now=Date.now()){
  assert(/^\d{4}-(0[1-9]|1[012])$/.test(month)&&month<day(now).slice(0,7),'Incomplete month')
  const label=new Date(month+'-01T00:00:00Z').toLocaleDateString('en-US',{timeZone:'UTC',month:'long',year:'numeric'})
  assert(html.includes('rel="canonical" href="https://payoutjunction.com/monthly/'+month+'"'),'Wrong monthly URL')
  const {records,asOf}=parsePayouts(html)
  assert(Date.parse(asOf)<=now+300000&&asOf.slice(0,7)>month,'Invalid monthly source timestamp')
  const raw=html.match(new RegExp('title="'+label+': \\$([\\d,]+)"'))?.[1]
  const countText=html.match(/<b>([\d,]+)<\/b><span>payouts<\/span>/)?.[1]
  const firms=html.match(/<b>(\d+)<\/b><span>firms paying<\/span>/)?.[1]
  const usd=Number(raw?.replaceAll(',','')),count=Number(countText?.replaceAll(',',''))
  assert.equal(records.length,Number(firms),'Incomplete firm list')
  const values={}
  let dollars=0,transfers=0
  for(const [i,r] of records.entries()){
    const match=directory.records.find(b=>b.profile===r.profile&&b.brand===r.brand)
    assert(match&&!Object.hasOwn(values,match.id),'Unmapped monthly payout listing')
    assert(i===0||r.totalUSD<=records[i-1].totalUSD,'Monthly ranking changed')
    dollars+=r.totalUSD
    transfers+=r.transactions
    values[match.id]=[r.totalUSD,r.transactions,i+1]
  }
  assert.equal(transfers,count,'Monthly transfer total mismatch')
  assert(Math.abs(dollars-usd)<=(records.length+1)*0.5,'Monthly dollar total mismatch')
  return {month,usd,count,values}
}
export async function appendMonths(old,directory,now=Date.now(),get=getText){
  const next=structuredClone(old)
  assert.equal(old.baseUrl,'https://payoutjunction.com/monthly/')
  for(let i=0;i<12;i++){
    const last=next.months.at(-1).month
    const month=day(Date.parse(last+'-01T00:00:00Z')+32*86400000).slice(0,7)
    if(month>=day(now).slice(0,7))break
    const html=await get(old.baseUrl+month)
    next.months.push(parseFirmMonth(html,month,directory,now))
    next.checkedAt=day(now)
  }
  return next
}

export function validateCatalog(before,after,today=day()){
  assert(validDay(after.directorySnapshot)&&after.directorySnapshot>=before.directorySnapshot&&after.directorySnapshot<=today,'Stale or future plan source')
  assert(after.optionCount===after.options.length&&new Set(after.options.map(o=>o.id)).size===after.optionCount,'Duplicate or missing plans')
  // Deduplication can move entire brands from a supplemental source to Mint.
  // Check raw input sizes before merging, then measure actual lost plan IDs.
  for(const [p,baseline] of Object.entries({rawMint:3661,rawVS:1733,rawCenter:1200})){
    assert(after.importAudit[p]>=(before.importAudit[p]??baseline)*.85,'Incomplete plan source '+p)
  }
  assert(after.sourceCounts.tni>=before.sourceCounts.tni*.85,'Missing first-party evidence')
  const previous=new Map(before.options.map(o=>[o.id,o]))
  const oldFirms=new Set(before.firms.map(f=>f.id))
  const newFirms=after.firms.filter(f=>!oldFirms.has(f.id))
  const additions=[],prices=[],rules=[]
  for(const o of after.options){
    assert(o.size>0&&Number.isFinite(o.price)&&o.price>0&&validDay(o.date)&&o.date<=today,'Invalid price or date')
    const url=new URL(o.source)
    assert(url.protocol==='https:'&&!url.username&&!url.password,'Untrusted plan link')
    const prior=previous.get(o.id)
    if(!prior){additions.push(o.id);continue}
    previous.delete(o.id)
    assert.equal(o.firmId,prior.firmId,'Plan changed firm')
    assert(o.date>=prior.date,'Plan date regressed for '+o.id)
    if(['price','billing','activation','reset','currency'].some(k=>prior[k]!==o[k]))prices.push(o.id)
    if(['target','drawdown','method','daily','days','consistency','split','payout','markets','funding'].some(k=>prior[k]!==o[k]))rules.push(o.id)
  }
  assert(previous.size<=before.optionCount*0.05&&prices.length<=before.optionCount*.2&&rules.length<=before.optionCount*.3,'Unusual catalog changes need review')
  return {total:after.optionCount,newFirms,additions,removed:[...previous.keys()],prices,rules}
}
