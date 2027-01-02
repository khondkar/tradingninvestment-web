import assert from 'node:assert/strict'
import {purchasePath} from '../src/pages/sectors/spy/episodes.mjs'

const initial = 10000
const stamp = d => Date.parse(d + 'T00:00:00Z')
const days = (a,b) => (stamp(b) - stamp(a)) / 86400000
const round = (n,d=2) => Number(n.toFixed(d))
const weights = [0,10,20,50]
const history = ticker => 'https://finance.yahoo.com/quote/' + ticker + '/history/'

// Only complete calendar years before the 2018 benchmark transition.
// These are the published percentage returns of the old telecom ETF, never XLC inputs.
const vox = [2.01,36.69,5.11,-38.57,29.49,19.54,-2.16,16.56,24.28,4.03,2.70,22.78,-5.50]
const voxSource = 'https://totalrealreturns.com/n/VOX'
const voxMandate = 'https://fund-docs.vanguard.com/F0959.pdf'

function verify(rows) {
  for (const [i,[date,,level]] of rows.entries()) {
    assert(Number.isFinite(level) && level>0 && Number.isFinite(stamp(date)), 'Invalid adjusted close '+date)
    if(i) assert(date>rows[i-1][0] && days(rows[i-1][0],date)<=8,'Unordered or missing sessions at '+date)
  }
}

function calendar(rows, first, last) {
  const close = new Map(rows.map(([day,,adj]) => [Number(day.slice(0,4)),[day,adj]]))
  const result = []
  for(let y=first-1;y<=last;y++){
    const [date,value] = close.get(y) ?? []
    assert(date >= y+'-12-28' && date <= y+'-12-31','Missing December close for '+y)
    if(y>=first)result.push({year:y,return_pct:round(100*(value/close.get(y-1)[1]-1),8)})
  }
  return result
}

// Paired bootstrap. Keep every draw except 2008 identical. A replacement is
// uniform over the remaining years. The two marginal samples are each uniform.
export function sensitivity(annual) {
  const seed=20080102, count=20000
  let state=seed
  const draw=n=>{
    state=(Math.imul(1664525,state)+1013904223)>>>0
    return Math.floor(n*state/4294967296)
  }
  const other=annual.filter(r=>r.year!==2008)
  assert(annual.length===other.length+1 && other.length>=10)
  const with2008=[],without2008=[]
  for(let i=0;i<count;i++){
    let full=initial,removed=initial
    for(let t=0;t<10;t++){
      const row=annual[draw(annual.length)]
      const alternate=row.year===2008 ? other[draw(other.length)] : row
      full*=1+row.return_pct/100
      removed*=1+alternate.return_pct/100
    }
    with2008.push(full)
    without2008.push(removed)
  }
  function range(values){
    values.sort((a,b)=>a-b)
    const [p10,median,p90]=[.1,.5,.9].map(p=>round(values[Math.ceil(count*p)-1]))
    return {p10,median,p90,below_start:values.filter(v=>v<initial).length}
  }
  return {seed,count,full:range(with2008),excluded:range(without2008)}
}

function stressTest(symbol,spy,xlu) {
  const peer=symbol==='XLC'
  const fund=peer?'VOX':symbol
  const annual=peer ? vox.map((return_pct,i)=>({year:2005+i,return_pct}))
    : symbol==='SPY' ? calendar(spy,1994,2025) : calendar(xlu.XLU,1999,2025)
  const baseline=calendar(spy,2008,2017)
  let balance=initial,reference=initial
  const decade=annual.filter(r=>r.year>=2008 && r.year<=2017).map(({year,return_pct},i)=>{
    balance*=1+return_pct/100
    reference*=1+baseline[i].return_pct/100
    return {year,return_pct,end_usd:round(balance),spy_usd:round(reference),spy_pct:baseline[i].return_pct}
  })
  assert.equal(decade.length,10)
  return {fund,source:peer?voxSource:history(fund),...(peer?{mandate:voxMandate}:{}),annual,decade,...sensitivity(annual)}
}

function cashBasis(fund,symbol) {
  const price=fund[symbol].find(([date])=>date==='2025-12-31')?.[1]
  const payments=fund.dist.filter(([date])=>date.startsWith('2026-'))
  assert(price>0 && payments.length===4 && payments.every(([,n])=>Number.isFinite(n)&&n>=0),symbol+' income data incomplete')
  return {start_price:price,distributions:payments,cash_per_share:round(payments.reduce((s,[,n])=>s+n,0),8)}
}

// End-of-day values. Set next year's weights at the last close of the prior
// year. That close still earns the prior allocation's return.
export function backtest(rows,weight,income) {
  const w=weight/100
  let core=initial*(1-w),sector=initial*w,peak=initial,peakDate=rows[0][0],worst=0
  let worstPeak=peakDate,trough=peakDate,recovery=null,threshold=initial
  let value=initial,sum=0,squares=0,monthlyLow=0
  const series=[]
  for(let i=0;i<rows.length;i++){
    const [date,a,b]=rows[i],next=rows[i+1]?.[0]
    if(i){
      core*=a/rows[i-1][1]
      sector*=b/rows[i-1][2]
      const r=(core+sector)/value-1
      value=core+sector
      sum+=r
      squares+=r*r
    }
    if(value>=peak){peak=value;peakDate=date}
    const dd=value/peak-1
    monthlyLow=Math.min(monthlyLow,dd)
    if(dd<worst){
      worst=dd;worstPeak=peakDate;threshold=peak;trough=date;recovery=null
    }else if(worst<0&&!recovery&&value>=threshold)recovery=date
    if(!next||date.slice(0,7)!==next.slice(0,7)){
      series.push([Math.round(value),Math.round(10000*monthlyLow)])
      monthlyLow=0
    }
    if(next && date.slice(0,4)!==next.slice(0,4)){
      core=value*(1-w);sector=value*w
    }
  }
  const n=rows.length-1
  const span=days(rows[0][0],rows.at(-1)[0])
  const yields=income.map(r=>r.cash_per_share/r.start_price)
  return {weight,ending_usd:round(value),annualized_pct:round(100*((value/initial)**(365.2425/span)-1),4),
    volatility_pct:round(100*Math.sqrt(252*(squares-sum*sum/n)/(n-1)),4),
    drawdown_pct:round(100*worst,4),peak:worstPeak,trough,recovery,
    recovery_days:recovery?days(worstPeak,recovery):null,
    income_2026_usd:round(initial*((1-w)*yields[0]+w*yields[1])),series}
}

function allocation(spy,sector,common) {
  const ticker=sector.profile.symbol
  const from=common||ticker==='XLC'?'2018-12-31':'1998-12-31'
  const through=common?'2026-12-29':sector.profile.through
  const within=([d])=>d>=from&&d<=through
  const fund=sector[ticker].filter(within)
  const benchmark=(common?spy.SPY:sector.SPY).filter(within)
  verify(fund);verify(benchmark)
  assert.equal(fund.length,benchmark.length)
  assert.equal(fund[0][0],from)
  assert.equal(fund.at(-1)[0],through)
  const rows=fund.map(([date,,level],i)=>{
    assert.equal(benchmark[i][0],date,'Unmatched '+ticker+' session '+date)
    return [date,benchmark[i][2],level]
  })
  const income=[cashBasis(spy,'SPY'),cashBasis(sector,ticker)]
  const portfolios=weights.map(w=>backtest(rows,w,income))
  const monthEnds=rows.filter(([d],i)=>d.slice(0,7)!==rows[i+1]?.[0].slice(0,7)).map(r=>r[0])
  return {ticker,from,through,sessions:rows.length,portfolios,monthEnds,rows,income}
}

export function resilienceStudy(symbol,spy,xlu,xlc) {
  const allSpy=spy.early.concat(spy.SPY)
  verify(allSpy)
  const crisis=stressTest(symbol,allSpy,xlu)
  const choices=symbol==='SPY'?[xlu,xlc]:symbol==='XLU'?[xlu]:[xlc]
  const cases=choices.map(s=>allocation(spy,s,symbol==='SPY'))
  if(symbol==='XLU')cases.push(allocation(spy,xlu,true))
  const key=symbol.toLowerCase(),first=cases[0]
  const example=first.portfolios.find(p=>p.weight===20)
  const examples={
    tilt:{inputs:{sector:first.ticker,since:first.from,weight:'20',metric:'drawdown'},
      result:'80% SPY and 20% '+first.ticker+' had a maximum drawdown of '+example.drawdown_pct.toFixed(2)+'%.'},
    stress:{inputs:{replay:'2008'},result:'$10,000 in '+crisis.fund+' ended 2008 at $'+crisis.decade[0].end_usd.toFixed(2)+'.'}
  }
  if(symbol==='SPY'){
    const buy='2008-09-15'
    const [example]=purchasePath(allSpy,buy,initial).results
    const checkpoints=spy.charts.checkpoints
    examples.purchase={inputs:{amount:String(initial),buy},
      result:'The reinvested $10,000 fell to $'+example.balance.toFixed(2)+' on '+example.low.date+'.'}
    examples.simulation={inputs:{mcStart:String(initial),deposit:'0',years:'10',block:'6',seed:'43210',mix:'100,0,0',every:'1'},
      result:'The six-month block model finished below $10,000 in '+checkpoints.below+' of '+checkpoints.count+' paths.'}
  }
  const as_of=first.through
  const file='/data/'+key+'-portfolio-stress.json'
  const sources=[...new Set(['SPY',...choices.map(s=>s.profile.symbol)].map(history).concat(crisis.source,crisis.mandate??[]))]
  const view={symbol,as_of,file,sources,examples,crisis,cases:cases.map(({rows,income,...rest})=>rest)}
  const download={symbol,as_of,sources,examples,initial_usd:initial,crisis,
    simulation:'Ten independent annual returns per path with replacement. LCG 1664525 × state + 1013904223 mod 2^32, draw index floor(n × state / 2^32). For each 2008 draw use one extra draw from the other years in the exclusion case. Nearest-rank percentiles. Annual returns in percent.',
    portfolio:'Fractional shares, distributions reinvested. Rebalance at each year-end. Annualized growth uses actual days / 365.2425. Sample daily volatility uses 252 sessions. Recovery runs from peak to first regained close. Separate income illustration uses fixed shares at 2025-12-31 prices and distributions going ex-dividend in 2026, even if paid later.',
    cases:cases.map(({portfolios,monthEnds,rows,...c})=>({...c,portfolios:portfolios.map(({series,...stats})=>stats),
      columns:['date','SPY_adjusted_close',c.ticker+'_adjusted_close'],rows}))}
  return {view,download}
}
