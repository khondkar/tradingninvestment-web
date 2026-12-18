// Preserve closed instruments as dated observations. Never extend an archived
// series beyond its final close or substitute a fund with a reused ticker.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
const root=new URL('../../src/pages/',import.meta.url)
const read=name=>JSON.parse(fs.readFileSync(new URL(name,root),'utf8'))
export const archive=read('../../scripts/research/scanner-archive.json')
const universe=read('leveraged-etf-candidates.json').map(f=>f.ticker)
function monthBefore(date){
  const d=new Date(date+'T12:00Z')
  const day=d.getUTCDate()
  d.setUTCMonth(d.getUTCMonth()-1)
  if(d.getUTCDate()!==day)d.setUTCDate(0)
  return d.toISOString().slice(0,10)
}
export function finalizeCharts(traces,performance){
  const {dates,funds}=traces
  assert.equal(dates.at(-1),performance.latest)
  const index=new Map(dates.map((d,i)=>[d,i]))
  const meta={}
  for(const [ticker,{source,notice,kind,rows}] of Object.entries(archive)){
    assert.ok(universe.includes(ticker))
    const offset=index.get(rows[0][0]),end=index.get(rows.at(-1)[0])
    assert.ok(offset>=0 && end>offset,ticker+' has no matching market calendar')
    const closes=Array(end-offset+1).fill(null)
    let previous=-1
    for(const [date,price] of rows){
      const i=index.get(date)
      assert.ok(i>previous && Number.isFinite(price) && price>0,ticker+' '+date)
      closes[i-offset]=price
      previous=i
    }
    funds[ticker]={offset,closes}
    const endpoints=new Set([...performance.endDates,...Object.values(performance.periods),performance.latest,rows.at(-1)[0]])
    performance.funds[ticker]=Object.fromEntries(rows.filter(([d])=>endpoints.has(d)))
    meta[ticker]={source,notice,kind}
  }
  const preview={}
  for(const ticker of universe){
    const series=funds[ticker]
    assert.ok(series,ticker+' has no chart history')
    const {offset,closes}=series
    const end=offset+closes.length-1
    const to=dates[end]
    const boundary=monthBefore(to)
    let begin=dates.findLastIndex(d=>d<=boundary)
    while(begin>offset && closes[begin-offset]==null)begin--
    begin=Math.max(offset,begin)
    const values=closes.slice(begin-offset)
    assert.ok(values.filter(v=>v>0).length>=2 && values[0]>0 && values.at(-1)>0,ticker+' missing chart')
    preview[ticker]={from:dates[begin],to,values}
  }
  return {'leveraged-etf-traces.json':traces,'leveraged-etf-performance.json':performance,
    'leveraged-etf-previews.json':{preview,archive:meta}}
}
export function saveCharts(outputs,check=false){
  for(const [name,content] of Object.entries(outputs)){
    const url=new URL(name,root)
    const json=JSON.stringify(content)
    if(check)assert.ok(fs.readFileSync(url,'utf8').trim()===json,'Rebuild '+name)
    else fs.writeFileSync(url,json+'\n')
  }
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  const built=finalizeCharts(read('leveraged-etf-traces.json'),read('leveraged-etf-performance.json'))
  saveCharts(built,process.argv.includes('--check'))
  console.log('Listings with charts',Object.keys(built['leveraged-etf-previews.json'].preview).length)
}
