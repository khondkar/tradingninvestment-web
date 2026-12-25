// Indices are trading sessions in the article's full, chronological close archive.
// Signal detection only reads observations through the signal close. Outcomes
// are evaluated separately so a recent match never disappears from the chart.
export type Cup = { left:number, bottom:number, right:number, handle:number }
export type Signal = { at:number, cup?:Cup }

export function sma(prices:number[], period:number) {
  if(!Number.isInteger(period) || period<1) throw new RangeError('Invalid SMA period')
  let sum=0
  return prices.map((close,i)=>{
    sum+=close
    if(i>=period) sum-=prices[i-period]
    return i+1>=period ? sum/period : NaN
  })
}

export function crossovers(prices:number[], fast:number, slow:number, above:boolean) {
  if(fast>=slow) throw new RangeError('Fast period must be shorter than slow period')
  const short=sma(prices,fast), long=sma(prices,slow)
  const signals:Signal[]=[]
  const side=(i:number)=>Math.abs(short[i]-long[i])<=long[i]*1e-10 ? 0 : Math.sign(short[i]-long[i])
  for(let at=slow;at<prices.length;at++){
    if(above ? side(at-1)<=0 && side(at)>0 : side(at-1)>=0 && side(at)<0)
      signals.push({at})
  }
  return {signals,short,long,eligible:slow}
}

// TNI price-only screen. Each possible left rim expires at the first higher
// close. If several rims break together, keep just the most recent valid one.
export function cupBreakouts(prices:number[], minCup=35) {
  const matches=new Map<number,Signal>()
  const prior=30, maxCup=126, minHandle=5, maxHandle=20
  for(let left=prior;left+minCup+minHandle<prices.length;left++){
    const rim=prices[left]
    if(rim/prices[left-prior]<1.10 || prices.slice(left-10,left).some(p=>p>rim)) continue
    let bottom=left
    for(let at=left+1;at<=left+maxCup+maxHandle && at<prices.length;at++){
      if(prices[at]<=rim){
        if(prices[at]<prices[bottom]) bottom=at
        continue
      }
      const depth=(rim-prices[bottom])/rim
      if(at-left<minCup+minHandle || depth<0.12 || depth>0.45) break
      let right=bottom
      // Leave room for the handle. Its rebound may clear the right rim
      // ahead of the first close above the higher left rim.
      for(let j=bottom+1;j<=at-minHandle;j++) if(prices[j]>prices[right]) right=j
      const width=right-left
      if(width<minCup || width>maxCup || at-right<minHandle || at-right>maxHandle ||
         prices[right]<rim*0.95 || bottom-left<width*0.25 || bottom-left>width*0.75) break
      const base=prices.slice(left,right).filter(p=>p<=prices[bottom]+rim*depth/4)
      if(base.length<5) break
      let handle=right
      for(let j=right+1;j<at;j++) if(prices[j]<prices[handle]) handle=j
      if(prices.slice(right+1,handle).some(p=>p>prices[right])) break
      const pullback=(prices[right]-prices[handle])/prices[right]
      if(pullback>=0.02 && pullback<=0.15 && prices[handle]>=(rim+prices[bottom])/2)
        matches.set(at,{at,cup:{left,bottom,right,handle}})
      break
    }
  }
  return {signals:[...matches.values()].sort((a,b)=>a.at-b.at),eligible:prior+minCup+minHandle}
}

type Range = {open:number, high:number, low:number, atr:number}
export type Stop = {type:'percent'|'atr', value:number, ranges:Range[]}
export type Target = {type:'percent'|'atr'|'price', value:number, ranges:Range[]}

// Wilder's 14-session average true range, initialized with the arithmetic
// mean of the first 14 ranges. We know the signal day's ATR before entry.
export function tradingRanges(rows:[string,number][],csv:string):Range[] {
  const [header,...lines]=csv.trim().split(/\r?\n/)
  if(header!=='Date,Open,High,Low,Close'||lines.length!==rows.length)
    throw new Error('Incomplete daily trading ranges')
  let smooth=0
  return lines.map((line,i)=>{
    const [date,...values]=line.split(',')
    const [open,high,low,close]=values.map(Number)
    if(date!==rows[i][0]||close!==rows[i][1]||values.length!==4||
       ![open,high,low,close].every(n=>Number.isFinite(n)&&n>0)||
       low>Math.min(open,close)||high<Math.max(open,close))
      throw new Error('Inconsistent trading range on '+date)
    const previous=i?rows[i-1][1]:close
    const tr=Math.max(high,previous)-Math.min(low,previous)
    if(i<14) smooth+=tr/14
    else smooth=(13*smooth+tr)/14
    return {open,high,low,atr:i<13?NaN:smooth}
  })
}

export function outcomes(prices:number[], signals:Signal[], eligible:number, sessions:number, stop?:Stop, target?:Target, slippageBps=0) {
  if(!Number.isFinite(slippageBps)||slippageBps<0||slippageBps>=10000)throw new RangeError('Invalid slippage per side')
  // Keep signals and exit triggers on the observed prices. Apply adverse execution
  // to both fills, including gap exits and the buy-and-hold comparison.
  const impact=slippageBps/10000
  const net=(buy:number,sell:number)=>100*(sell*(1-impact)/(buy*(1+impact))-1)
  if(!Number.isInteger(sessions) || sessions<1) throw new RangeError('Invalid horizon')
  for(const rule of [stop,target]){
    if(rule && (rule.ranges.length!==prices.length || !Number.isFinite(rule.value) || rule.value<=0 ||
      (rule===stop && rule.type==='percent' && rule.value>=100) || (rule.type==='atr' && eligible<13)))
      throw new RangeError('Invalid exit settings or incomplete data')
  }
  const ranges=stop?.ranges??target?.ranges
  function result(i:number){
    const entry=i+1, end=entry+sessions, price=prices[entry]
    const unprotected=end<prices.length ? net(price,prices[end]) : null
    const level=stop && entry<prices.length ? price-(stop.type==='percent'?
      price*stop.value/100 : stop.ranges[i].atr*stop.value) : null
    const goal=!target||entry>=prices.length ? null : target.type==='price'?target.value :
      price+(target.type==='percent'?price*target.value/100:target.ranges[i].atr*target.value)
    const skipped=goal!==null && goal<=price
    const base={unprotected,level,goal,skipped,stopped:false,reached:false,gap:false,ambiguous:false}
    if(skipped) return {...base,exit:null,fill:null,change:null}
    // No fill can precede the next-close entry. Resolve the open before
    // inspecting the daily range, which cannot order two intraday touches.
    if(ranges){
      for(let j=entry+1;j<=end && j<prices.length;j++){
        const {open,low,high}=ranges[j]
        const down=level!==null && low<=level
        const up=goal!==null && high>=goal
        if(!down&&!up)continue
        const stopped=down&&!(up&&open>=goal!)
        const ambiguous=down&&up&&open>level!&&open<goal!
        const threshold=stopped?level!:goal!
        const fill=stopped?Math.min(open,threshold):Math.max(open,threshold)
        return {...base,exit:j,fill,stopped,reached:!stopped,ambiguous,gap:fill!==threshold,change:net(price,fill)}
      }
    }
    return {...base,exit:unprotected===null?null:end,fill:prices[end]??null,change:unprotected}
  }
  const events=signals.map(signal=>({...signal,...result(signal.at)})).reverse()
  // Compare identical windows, even if a recent signal has already stopped.
  // Counting only early losses from unfinished windows biases the hit rate.
  const complete=events.filter(e=>!e.skipped&&e.unprotected!==null)
  const returns=complete.map(e=>e.change!).sort((a,b)=>a-b)
  const n=returns.length
  let positive=0, total=0
  for(let i=eligible;i+1+sessions<prices.length;i++){
    const sample=result(i)
    if(sample.skipped)continue
    if(sample.change!>0) positive++
    total++
  }
  return {
    events, returns, n, wins:returns.filter(r=>r>0).length,
    skipped:events.filter(e=>e.skipped).length,
    targets:complete.filter(e=>e.reached).length,
    ambiguous:complete.filter(e=>e.ambiguous).length,
    mean:n?returns.reduce((a,b)=>a+b,0)/n:null,
    holdWins:complete.filter(e=>e.unprotected!>0).length,
    noStopMean:n?complete.reduce((sum,e)=>sum+e.unprotected!,0)/n:null,
    hits:complete.filter(e=>e.stopped).length,
    median:n ? (returns[Math.floor((n-1)/2)]+returns[Math.floor(n/2)])/2 : null,
    worst:returns[0]??null, baseline:total ? 100*positive/total : null, total,
  }
}

// Bootstrap complete signal returns, after both exits. A path is a series of
// hypothetical sequential trades, independent of the calendar and position size.
export function simulateTrades(returns:number[], trades:number) {
  if(!Number.isInteger(trades)||trades<1||trades>20)throw new RangeError('Invalid trade count')
  if(returns.some(r=>!Number.isFinite(r)||r< -100))throw new RangeError('Invalid trade return')
  if(returns.length<2)return null
  const runs=10_000
  let seed=43210
  function draw(){
    seed=(seed+0x6d2b79f5)>>>0
    let t=Math.imul(seed^(seed>>>15),1|seed)
    t^=t+Math.imul(t^(t>>>7),61|t)
    return ((t^(t>>>14))>>>0)/4294967296
  }
  const balances=new Float64Array(runs).fill(1)
  const bands=[{low:0,median:0,high:0}]
  for(let j=0;j<trades;j++){
    for(let i=0;i<runs;i++){
      const change=returns[Math.floor(draw()*returns.length)]
      balances[i]*=1+change/100
    }
    // Sort a copy so comparing horizons preserves the same simulated paths.
    const sorted=balances.slice().sort()
    const percentile=(q:number)=>{
      const k=q*(runs-1), a=Math.floor(k), b=Math.ceil(k)
      return 100*(sorted[a]+(sorted[b]-sorted[a])*(k-a)-1)
    }
    bands.push({low:percentile(.1),median:percentile(.5),high:percentile(.9)})
  }
  let wins=0,losses=0
  for(const balance of balances){
    if(balance>1+1e-10)wins++
    if(balance<1-1e-10)losses++
  }
  return {runs,wins,losses,flat:runs-wins-losses,bands}
}
