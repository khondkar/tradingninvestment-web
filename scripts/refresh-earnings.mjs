// Nasdaq consensus and reported EPS must come from the same observation.
// The provider's calendar is separate from the TNI market quote feed.
import { readFileSync, writeFileSync, renameSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { setTimeout as wait } from 'node:timers/promises'

const data = new URL('../src/data/market-today/', import.meta.url)
const output = new URL('earnings-calendar.json', data)
const read = file => JSON.parse(readFileSync(file, 'utf8'))
const iso = date => date.toISOString().slice(0, 10)
const round = n => Number(n.toFixed(4))
const key = e => e.report_date + '/' + e.ticker
const ahead = 35
const backfill = 35
const maxHistory = 365
const et = new Intl.DateTimeFormat('en-CA', {timeZone:'America/New_York', year:'numeric', month:'2-digit', day:'2-digit', hour:'2-digit', hourCycle:'h23'})
const add = (date,n) => iso(new Date(Date.parse(date+'T12:00:00Z') + n*86400000))

export function clock(now) {
  const parts = Object.fromEntries(et.formatToParts(now).map(p=>[p.type, p.value]))
  const today = [parts.year,parts.month,parts.day].join('-')
  // Allow late quotes to settle. The morning run never includes today's bar.
  return { today, through: Number(parts.hour)>=18 ? today : add(today,-1) }
}

export function amount(v) {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null
  if (typeof v !== 'string') return null
  const s = v.trim().replace(/[$,\s]/g, '').replace(/^\((.+)\)$/,'-$1')
  return /^-?(?:\d+(?:\.\d+)?|\.\d+)$/.test(s) ? Number(s) : null
}

export function surprise(actual, estimate) {
  if (actual === null || estimate === null || estimate === 0) return null
  return round((actual-estimate) / Math.abs(estimate) * 100)
}

function universe() {
  const items = read(new URL('constituents.json', data)).constituents
  if (items.length < 490) throw Error('Incomplete TNI constituent list')
  return new Map(items.flatMap(c=>[c.ticker,c.yahoo_symbol,c.ticker.replace('.', '/')].map(t=>[t,c])))
}

export function parseDay(payload, date, companies, today) {
  const day = payload?.data
  if (payload?.status?.rCode !== 200 || !day?.asOf ||
      Date.parse(day.asOf+' 12:00:00 GMT') !== Date.parse(date+'T12:00:00Z') ||
      !(day.rows===null || Array.isArray(day.rows))) throw Error('Invalid Nasdaq calendar for '+date)
  const found = new Map()
  for (const item of day.rows ?? []) {
    const c = companies.get(item.symbol)
    if (!c) continue
    const actual = date > today ? null : amount(item.eps)
    const estimate = amount(item.epsForecast)
    const timing = item.time==='time-pre-market' ? 'pre-market' :
      item.time==='time-after-hours' ? 'post-market' : 'unspecified'
    const row = {
      ticker:c.ticker, company:c.company, sector:c.sector, report_date:date,
      period:item.fiscalQuarterEnding || null, timing, eps_estimate:estimate,
      actual_eps:actual, surprise:surprise(actual,estimate), analysts:amount(item.noOfEsts),
    }
    if (found.has(c.ticker)) throw Error('Duplicate earnings event: '+key(row))
    found.set(c.ticker,row)
  }
  return [...found.values()]
}

async function request(url) {
  const result = await fetch(url, {headers:{'User-Agent':'Mozilla/5.0 (compatible; TNI earnings research)',Accept:'application/json'},signal:AbortSignal.timeout(16000)})
  if (!result.ok) throw Error(result.status+' from '+url)
  return result.json()
}

async function calendarDay(date,companies,today) {
  const url='https://api.nasdaq.com/api/calendar/earnings?date='+date
  for(let attempt=0; ; attempt++){
    try { return parseDay(await request(url),date,companies,today) }
    catch (e) {
      if (attempt>=2 || e.message.startsWith('429')) throw e
      await wait(1200*(attempt+1))
    }
  }
}

async function quotes(ticker,from,through) {
  const url=new URL('https://query1.finance.yahoo.com/v8/finance/chart/'+encodeURIComponent(ticker))
  const seconds = d => Date.parse(d+'T00:00:00Z')/1000
  url.search=new URLSearchParams({interval:'1d', period1:String(seconds(from)), period2:String(seconds(add(through,1)))})
  const result=(await request(url)).chart?.result?.[0]
  if(result?.meta?.symbol!==ticker || result.meta.currency!=='USD' || result.meta.dataGranularity!=='1d') throw Error('Invalid daily prices for '+ticker)
  const bars=new Map()
  result.timestamp.forEach((time,i)=>{
    const d=iso(new Date(time*1000))
    const price=result.indicators.quote[0].close[i]
    if(d>=from && d<=through && Number.isFinite(price) && price>0) bars.set(d,round(price))
  })
  return bars
}

// SPY supplies the session dates. Never substitute a later close for a missing one.
export function priceMoves(date, sessions, prices) {
  const i=sessions.indexOf(date)
  const base=prices.get(date)
  if(i<0 || !base) return null
  const point = n => {
    const day=sessions[i+n]
    const close=prices.get(day)
    return day && close ? {date:day, close, change:round(100*(close/base-1))} : null
  }
  return {base, day1:point(1), day5:point(5)}
}

async function fillMoves(events,companies,through) {
  const missing=events.filter(e=>e.actual_eps!==null && e.report_date<through && !e.prices?.day5)
  if(!missing.length)return
  let sessions
  try {
    sessions=[...(await quotes('SPY',missing[0].report_date,through)).keys()].sort()
  } catch (e) {
    console.warn('Price refresh unavailable. Preserving existing observations.',e.message)
    return
  }
  for(const e of missing){
    const index=sessions.indexOf(e.report_date)
    if(index<0 || !sessions[index+1] || (e.prices?.day1 && !sessions[index+5]))continue
    try{
      await wait(350)
      const prices=await quotes(companies.get(e.ticker)?.yahoo_symbol ?? e.ticker,e.report_date,sessions[index+5] ?? through)
      const moves=priceMoves(e.report_date,sessions,prices)
      if(moves?.day1)e.prices=moves
    }catch(err){
      console.warn('No new price for '+key(e),err.message)
      if(err.message.startsWith('429')) break
    }
  }
}

export function combine(previous, fresh, first, today) {
  const old = new Map(previous.map(e=>[key(e),e]))
  const byKey = new Map()
  for(const e of previous){
    if (e.report_date >= add(today, -maxHistory) && e.report_date <= today &&
        (e.actual_eps !== null || e.report_date < first)) byKey.set(key(e), e)
  }
  for(const e of fresh){
    const cached=old.get(key(e))
    if(e.actual_eps===null && cached?.actual_eps!=null) continue
    if(cached && e.timing==='unspecified') e.timing=cached.timing
    if(cached?.prices && e.actual_eps!==null)e.prices=cached.prices
    byKey.set(key(e),e)
  }
  const rows=[...byKey.values()].sort((a,b)=>key(a).localeCompare(key(b)))
  if(!rows.some(e=>e.report_date>=today && e.actual_eps===null) ||
     !rows.some(e=>e.actual_eps!==null && e.report_date>=add(today,-backfill)) ||
     !rows.some(e=>e.report_date>=today && e.actual_eps===null && e.eps_estimate!==null)) throw Error('Calendar incomplete. Keeping the previous snapshot.')
  return rows
}

async function refresh() {
  const now=new Date()
  const {today,through}=clock(now)
  const companies=universe()
  const last=read(output)
  const previous=last.schema_version===2 ? last.earnings : []
  const oldest = add(today, -maxHistory)
  const first = previous.length ? [oldest, add(today, -10), last.as_of].sort()[1] : add(today, -backfill)
  const end=add(today,ahead)
  const days=[]
  for(let date=first;date<=end;date=add(date,1)){
    const day=new Date(date+'T12:00:00Z').getUTCDay()
    if(day>0 && day<6)days.push(date)
  }
  const fresh=[]
  // Preserve the three TNI bank reports that predate the first history window.
  if(!previous.length){
    for(const date of ['2026-10-13','2026-10-14']){
      if(date<first && date>=add(today,-maxHistory)){
        const archive=await calendarDay(date,companies,today)
        fresh.push(...archive.filter(e=>['JPM','BAC','MS'].includes(e.ticker)))
      }
    }
  }
  for(const day of days){
    await wait(275)
    fresh.push(...await calendarDay(day,companies,today))
  }
  const earnings=combine(previous,fresh,first,today)
  await fillMoves(earnings,companies,through)
  const snapshot = {
    schema_version:2, source:'Nasdaq', generated_at_utc:now.toISOString(), as_of:today,
    history_start:previous.length ? [last.history_start, oldest].sort().at(-1) : first,
    through:end, earnings,
  }
  const tmp=new URL('earnings-calendar.json.tmp',data)
  writeFileSync(tmp,JSON.stringify(snapshot,null,2)+'\n')
  renameSync(tmp,output)
  console.log('Saved '+earnings.length+' events through '+end+', '+earnings.filter(e=>e.actual_eps!==null).length+' reported, '+earnings.filter(e=>e.prices?.day1).length+' with next-session returns.')
}

if(process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url)await refresh()
