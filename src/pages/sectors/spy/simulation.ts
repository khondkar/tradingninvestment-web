import type { Mix } from '../../../research/leveraged-etf/tqqqStrategies.ts'

type Close = [string,number,number]
export type SpyHistory = {
  sample:string
  base:string
  rows:{through:string,factor:number}[]
}
export const fullLimit='The sample includes the dot-com crash and the 2008 financial crisis. SPY has no 1970s history. Resampling short blocks can break up long declines and understate losses.'
export const sharedLimit='This shorter sample excludes the dot-com crash and the 2008 financial crisis. Short blocks can also break up long declines.'
const monthName=new Intl.DateTimeFormat('en-US',{year:'numeric',month:'short',timeZone:'UTC'})
export const monthLabel=(date:string)=>monthName.format(new Date(date+'T12:00:00Z'))
export const onlySpy=(mix:number[])=>mix.length===4 && mix[0]===100 && mix.slice(1).every(v=>v===0)

// The first actual month-end is a baseline, never an invented launch return.
// Use the next exchange session to decide whether the last month has ended.
export function spyHistory(early:Close[],recent:Close[],nextSession:string):SpyHistory{
  const days=early.concat(recent)
  const ends:Close[]=[]
  if(!early.length||!recent.length||!nextSession)throw Error('Incomplete SPY history')
  for(let i=0;i<days.length;i++){
    const [date,,adj]=days[i]
    const next=days[i+1]?.[0]??nextSession
    if(date>=next || !Number.isFinite(adj) || adj<=0)throw Error('Invalid SPY observation at '+date)
    if(date.slice(0,7)!==next.slice(0,7)){
      const expected=new Date(Date.UTC(+date.slice(0,4),+date.slice(5,7),1)).toISOString().slice(0,7)
      if(next.slice(0,7)!==expected)throw Error('Missing SPY month after '+date)
      ends.push(days[i])
    }
  }
  if(ends[0]?.[0]!=='1993-02-26'||ends.length<121)throw Error('Missing SPY history from February 1993')
  const rows=ends.slice(1).map(([through,,adj],i)=>({through,factor:adj/ends[i][2]}))
  return {base:ends[0][0],rows,sample:monthLabel(rows[0].through)+' – '+monthLabel(rows.at(-1)!.through)}
}

// Only SPY is held. Identity multipliers for the three zero-weight slots
// are internal to the common simulator and are never quoted as asset data.
export function spyFactors(history:SpyHistory,mix:number[]):Mix[]{
  if(!onlySpy(mix))throw Error('Use matched monthly returns for a mixed portfolio')
  return history.rows.map(({factor})=>[factor,1,1,1])
}

// Replay each uninterrupted historical window with the same month-end deposits.
export function observedWindows(history:SpyHistory,start:number,deposit:number,years:number){
  const {rows,base}=history, length=12*years
  const count=rows.length-length+1,paid=start+deposit*length
  if(!Number.isInteger(years)||years<1||count<1)throw Error('Insufficient SPY history')
  let below=0,low=Infinity,first=0
  for(let i=0;i<count;i++){
    let value=start
    for(let k=i;k<i+length;k++)value=value*rows[k].factor+deposit
    if(value<paid)below++
    if(value<low){first=i;low=value}
  }
  return {count,below,paid,worst_usd:low,from:first?rows[first-1].through:base,through:rows[first+length-1].through}
}
