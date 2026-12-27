import {useMemo, useEffect, useRef} from 'react'
import type {MarketTodaySnapshot, PreviousUpdate} from './useMarketTodaySnapshot'
import {useMarketTodaySnapshot} from './useMarketTodaySnapshot'
import saved from '../data/market-today/briefing.json'

const archived = saved as MarketTodaySnapshot

// A dated replay can only supplement the exact same snapshot. Never carry
// forward earlier intraday quotes or compare prices from different sessions.
export function briefingSnapshot(feed:MarketTodaySnapshot, previous?:MarketTodaySnapshot) {
  const same=feed.generated_at_utc===archived.generated_at_utc
  const pre=feed.premarket
  if(Date.parse(feed.generated_at_utc)<Date.parse(archived.generated_at_utc) &&
     (!pre || pre.updated_at_et <= (archived.premarket?.updated_at_et||'')))return archived
  const next={...feed,sector_horizons:{...feed.sector_horizons}}
  if(same){
    next.previous_update ??= archived.previous_update
    next.premarket ??= archived.premarket
  }
  for(const key of ['weekly','monthly','ytd'] as const){
    const group=feed.sector_horizons?.[key],prior=archived.sector_horizons[key]
    if(group && !group.returns_by_sector && group.updated_at_et===prior.updated_at_et &&
       JSON.stringify(group.sectors)===JSON.stringify(prior.sectors))next.sector_horizons[key]=prior
  }
  if(previous && !feed.previous_update && previous.generated_at_et.slice(0,10)===feed.generated_at_et.slice(0,10)
    && Date.parse(previous.generated_at_utc)<Date.parse(feed.generated_at_utc)){
    const prior:PreviousUpdate={updated_at_et:previous.generated_at_et,quotes:previous.constituents.map(r=>({
      ticker:r.ticker,price:r.price,bar:r.price_timestamp
    }))}
    next.previous_update=prior
  }
  return next
}
export function useBriefingSnapshot(){
  const live=useMarketTodaySnapshot()
  const prior=useRef<MarketTodaySnapshot|undefined>(undefined)
  const snapshot=useMemo(()=>briefingSnapshot(live,prior.current),[live])
  useEffect(()=>{prior.current=snapshot},[snapshot])
  return snapshot
}
