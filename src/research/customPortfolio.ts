import {checkPlan,replay} from './leveraged-etf/tqqqStrategies.ts'

export type HistorySeries={symbol:string,levels:[string,number][]}
export type Library={library:Record<string,{from:string,to:string,count:number}>,ends:string[],through:string}
export type Position={ticker:string,weight:string}
export type CustomPlan={positions:Position[],start:string,deposit:string,every:number,benchmark:string}
export type Interval={from:string,to:string}
export const maxPositions=10
const day=86400000
const validDate=(date:string)=>/^\d{4}-\d{2}-\d{2}$/.test(date)&&Number.isFinite(Date.parse(date))
  &&new Date(date).toISOString().slice(0,10)===date
const validName=(symbol:string)=>/^[A-Z0-9][A-Z0-9.-]{0,14}$/.test(symbol)
const numeric=(s:string)=>s.trim()===''?NaN:Number(s)

export function equalWeights(positions:Position[]){
  const base=Math.floor(10000/positions.length)
  return positions.map((p,i)=>({...p,weight:String((base+(i<10000%positions.length?1:0))/100)}))
}
export function inputIssue(plan:CustomPlan) {
  const {positions,benchmark}=plan
  if(!positions.length||positions.length>maxPositions)return 'Choose 1 to '+maxPositions+' holdings.'
  if(!positions.every(p=>validName(p.ticker)) || (benchmark&&!validName(benchmark)))return 'Select a ticker for each holding.'
  if(new Set(positions.map(p=>p.ticker)).size!==positions.length)return 'Use each ticker only once.'
  const mix=positions.map(p=>numeric(p.weight))
  if(mix.some(w=>!(w>0&&w<=100)))return 'Choose Equal weights or enter a positive percentage for each holding.'
  if(Math.abs(mix.reduce((sum,w)=>sum+w,0)-100)>1e-8)return 'Weights must add up to 100%. Choose Equal weights to split the portfolio evenly.'
  return checkPlan({mix,start:numeric(plan.start),deposit:numeric(plan.deposit),every:plan.every})
}

export function verifySeries(series:HistorySeries){
  if(!validName(series.symbol)||!Array.isArray(series.levels)||series.levels.length<2)throw Error('Expected at least two trading dates.')
  let last=''
  for(const [date,price] of series.levels){
    if(!validDate(date)||date<=last||!Number.isFinite(price)||price<=0)
      throw Error('Check '+series.symbol+' on '+date+'. Use unique dates and positive adjusted closes.')
    last=date
  }
  return series
}

// Local, rectangular USD adjusted-close CSV. Reject partial rows rather than
// treating a missing price as zero or filling it with a future observation.
export function importSeries(text:string,reserved:string[]){
  const [header,...lines]=text.trim().split(/\r?\n/)
  const split=(s:string)=>s.split(',').map(x=>x.trim().replace(/^"([^"]*)"$/,'$1').trim())
  const [first,...symbols]=split(header).map(v=>v.toUpperCase())
  if(first!=='DATE'||!symbols.length||symbols.length>maxPositions||symbols.some(s=>!validName(s))||new Set(symbols).size!==symbols.length)
    throw Error('Use Date followed by 1–10 unique ticker symbols, for example Date,XYZ,ABC.')
  const conflict=symbols.find(s=>reserved.includes(s))
  if(conflict)throw Error(conflict+' already exists. Use a different name for your data.')
  if(lines.length<2||lines.length>30000)throw Error('Use 2 to 30,000 daily observations.')
  const output:HistorySeries[]=symbols.map(symbol=>({symbol,levels:[]}))
  lines.forEach((line,i)=>{
    const [date,...cells]=split(line)
    if(!validDate(date)||cells.length!==symbols.length||cells.some(s=>!/^(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(s)||!(+s>0&&Number.isFinite(+s))))
      throw Error('Check row '+(i+2)+'. Enter YYYY-MM-DD and a positive adjusted close for every ticker.')
    cells.forEach((s,k)=>output[k].levels.push([date,+s]))
  })
  for(const s of output){
    if(s.levels[0][0]>s.levels.at(-1)![0]) s.levels.reverse()
    verifySeries(s)
  }
  return output
}

export function matchCloses(series:HistorySeries[],calendar:Pick<Library,'ends'|'through'>) {
  if(!series.length)throw Error('Choose a security.')
  const prices=series.map(s=>new Map(s.levels))
  const dates=series[0].levels.map(([d])=>d).filter(d=>prices.every(m=>m.has(d)))
  if(dates.length<2)throw Error('No shared trading period. Change a holding or choose another benchmark.')
  const ends=new Set(calendar.ends)
  // Use the complete calendar, before applying the user's date filter.
  return dates.map((date,i)=>{
    const prev=dates[i-1]??date
    const monthEnd=date<=calendar.through && date>=(calendar.ends[0]??'')
      ?ends.has(date)
      :!!dates[i+1]&&dates[i+1].slice(0,7)!==date.slice(0,7)
    return {date,monthEnd,gross:prices.map(m=>m.get(date)!/m.get(prev)!)}
  })
}

export function runCustom(rows:ReturnType<typeof matchCloses>,plan:CustomPlan,range:Interval){
  const issue=inputIssue(plan)
  if(issue)throw Error(issue)
  if(!validDate(range.from)||!validDate(range.to)||range.from>=range.to)throw Error('Choose a start date before the end date.')
  const selected=rows.filter(r=>r.date>=range.from&&r.date<=range.to)
  if(selected.length<2)throw Error('Select at least two shared trading closes. Try All dates.')
  const gap=selected.find((r,i)=>i>0&&Date.parse(r.date)-Date.parse(selected[i-1].date)>7*day)
  if(gap)throw Error('Daily history has a gap of more than a week before '+gap.date+'. Check the data or choose a shorter period.')
  const start=+plan.start,deposit=+plan.deposit,every=plan.every
  const mix=plan.positions.map(p=>+p.weight)
  const symbols=plan.positions.map(p=>p.ticker)
  if(plan.benchmark&&!symbols.includes(plan.benchmark)){symbols.push(plan.benchmark);mix.push(0)}
  const test=(weights:number[])=>replay(selected,{start,deposit,every,mix:weights})
  const results=[test(mix)]
  if(plan.benchmark)results.push(test(symbols.map(t=>t===plan.benchmark?100:0)))
  const points=selected.map((r,i)=>({label:r.date,values:results.map(x=>x.values[i])}))
  return {points,results,first:selected[0].date,last:selected.at(-1)!.date}
}
