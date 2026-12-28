import {useEffect, useState} from 'react'
import type {MarketTodaySnapshot, PreviousUpdate} from './useMarketTodaySnapshot'
import {useMarketTodaySnapshot} from './useMarketTodaySnapshot'
import saved from '../data/market-today/briefing.json'

const archived = saved as unknown as MarketTodaySnapshot
type References = {regular?:PreviousUpdate[];early?:PreviousUpdate[]}
const sessionKey='tni.market.prices.v1'

// Keep at most two observations per session in this tab. Never persist a
// portfolio, model state or a chain of prior responses.
export function references(snapshot:MarketTodaySnapshot):References{
  const pm=snapshot.premarket
  const regular:PreviousUpdate[]=[]
  const early:PreviousUpdate[]=[]
  if(snapshot.market_status!=='closed')regular.push({updated_at_et:snapshot.generated_at_et,
    quotes:snapshot.constituents.map(r=>({ticker:r.ticker,price:r.price,bar:r.price_timestamp}))})
  if(snapshot.previous_update)regular.push(snapshot.previous_update)
  if(pm?.constituents?.length)early.push({updated_at_et:pm.updated_at_et,
    quotes:pm.constituents.map(r=>({ticker:r.ticker,price:r.price,bar:r.bar_start_et}))})
  if(pm?.previous_update)early.push(pm.previous_update)
  return {regular,early}
}

function readReferences():References{
  try{
    const saved=JSON.parse(sessionStorage.getItem(sessionKey)??'{}')
    return {regular:Array.isArray(saved.regular)?saved.regular.slice(0,2):[],
      early:Array.isArray(saved.early)?saved.early.slice(0,2):[]}
  }catch{return {}}
}

function earlier(end:string,refs:(PreviousUpdate|undefined)[],bars:Map<string,string|null>){
  return refs.filter((ref):ref is PreviousUpdate=>!!ref &&
    typeof ref.updated_at_et==='string' && ref.updated_at_et.slice(0,10)===end.slice(0,10)
    && Date.parse(ref.updated_at_et)<Date.parse(end) && Array.isArray(ref.quotes)
    && ref.quotes.length>0 && ref.quotes.every(r=>r && typeof r.ticker==='string' &&
      (r.bar==null||typeof r.bar==='string') && Number.isFinite(r.price))
    && ref.quotes.some(r=>{
      const bar=bars.get(r.ticker)
      return bar && r.bar && (bar.includes('00:00:00') || Date.parse(bar.replace(' ','T'))>Date.parse(r.bar.replace(' ','T')))
    }))
    .sort((a,b)=>Date.parse(b.updated_at_et)-Date.parse(a.updated_at_et))[0]
}

// A dated replay can only supplement the exact same snapshot. Never carry
// forward earlier intraday quotes or compare prices from different sessions.
export function briefingSnapshot(feed:MarketTodaySnapshot, previous?:MarketTodaySnapshot, cache:References={}) {
  // A new server timestamp can precede the first complete batch of today's bars.
  const day=feed.generated_at_et.slice(0,10)
  const last=previous ?? archived
  if(!feed.constituents?.length || feed.constituents.some(s=>s.price_timestamp?.slice(0,10)!==day)
    || !(Date.parse(feed.generated_at_utc)>=Date.parse(last.generated_at_utc))){
    const pm=feed.premarket
    feed=pm && pm.updated_at_et>(last.premarket?.updated_at_et||'')?{...last,premarket:pm}:last
  }
  const same=feed.generated_at_utc===archived.generated_at_utc
  const next={...feed,sector_horizons:{...feed.sector_horizons}}
  if(!next.premarket && last.premarket?.updated_at_et.startsWith(day)) next.premarket=last.premarket
  if(same){
    next.previous_update ??= archived.previous_update
    next.premarket ??= archived.premarket
  }
  for(const key of ['weekly','monthly','ytd'] as const){
    const group=feed.sector_horizons?.[key],prior=archived.sector_horizons[key]
    if(group && !group.returns_by_sector && group.updated_at_et===prior.updated_at_et &&
       JSON.stringify(group.sectors)===JSON.stringify(prior.sectors))next.sector_horizons[key]=prior
    else if(group && !group.returns_by_sector && !group.listing_snapshot){
      const old=last.sector_horizons[key]
      const listing=old.returns_by_sector?{updated_at_et:old.updated_at_et,returns_by_sector:old.returns_by_sector}:old.listing_snapshot
      if(listing && listing.updated_at_et.slice(0,10)>=(feed.constituents[0]?.previous_close_date?.slice(0,10)??day))
        next.sector_horizons[key]={...group,listing_snapshot:listing}
    }
  }
  const prior=references(last)
  next.previous_update=earlier(next.generated_at_et,[next.previous_update,...prior.regular??[],...cache.regular??[]],
    new Map(next.constituents.map(s=>[s.ticker,s.price_timestamp])))
  if(next.premarket){
    const pm=next.premarket
    next.premarket={...pm,previous_update:earlier(pm.updated_at_et,[pm.previous_update,...prior.early??[],...cache.early??[]],
      new Map(pm.constituents?.map(s=>[s.ticker,s.bar_start_et])))}
  }
  return next
}
export function useBriefingSnapshot(){
  const live=useMarketTodaySnapshot()
  const [snapshot,setSnapshot]=useState(archived)
  useEffect(()=>{
    const cache=readReferences()
    setSnapshot(previous=>briefingSnapshot(live,previous,cache))
  },[live])
  useEffect(()=>{
    if(snapshot===archived)return
    try{
      const stored=readReferences()
      const next=references(snapshot)
      // A cached HTML response can predate the two quotes already seen by this tab.
      for(const k of ['regular','early'] as const){
        if(Date.parse(stored[k]?.[0]?.updated_at_et??'')>Date.parse(next[k]?.[0]?.updated_at_et??''))next[k]=stored[k]
      }
      sessionStorage.setItem(sessionKey,JSON.stringify(next))
    }catch{/* Storage is optional. */}
  },[snapshot])
  return snapshot
}
