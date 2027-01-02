import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import {sectorPublications,dowStocks,indexFunds} from '../sector-catalog.mjs'
import {annualReturns,investorYears,inflationAdjusted} from '../../src/pages/sectors/investment.mjs'

export const origin='https://tradingninvestment.com'
export const base='/data/calculators/'
export const read=file=>JSON.parse(fs.readFileSync(file,'utf8'))
const asJson=obj=>JSON.stringify(obj,(_,v)=>{
 if(typeof v==='number'&&!Number.isFinite(v)) throw Error('Non-finite research value')
 return v
})+'\n'
const csv=rows=>rows.map(row=>row.join(',')).join('\n')+'\n'
const optional=(name,value)=>Number.isFinite(value)?{[name]:value}:{}

// A new quote must never silently change the endpoint of a historical study.
// Use completed calendar years in every growth calculation. Partial or
// undated observations cannot participate in these products.
export function annualRows({dataset,returnMethodsData=[]}){
 const methods=new Map(returnMethodsData.filter(m=>!m.is_ytd).map(m=>[m.year,m]))
 return dataset.data.filter(d=>(dataset.current_year===null||d.year<dataset.current_year.year)&&!/YTD/i.test(d.label)).map(({year,value})=>{
  const m=methods.get(year)
  return {year,price:value,...optional('total',m?.total_return)}
 })
}

function boardRows(history){
 return history.filter(h=>!h.partial).map(({year,rates})=>({
  year,price:rates[0],...optional('total',rates[1]),...optional('real',rates[2])
 }))
}

export function validateYears(symbol,rows){
 assert.ok(rows.length,symbol+' has no complete annual observations')
 rows.forEach((r,i)=>{
  assert.ok(Number.isInteger(r.year)&&(!i||r.year===rows[i-1].year+1),symbol+' invalid calendar at '+r.year)
  for(const n of [r.price,...Object.values(r)])assert.ok(Number.isFinite(n)&&n>=-100,symbol+' invalid value in '+r.year)
 })
}

export function factors(rows){
 const output=[['first_year','last_year','price_factor','total_factor','real_total_factor']]
 for(let i=0;i<rows.length;i++){
  const product=[1,1,1]
  for(let j=i;j<rows.length;j++){
   const row=rows[j]
   for(const [k,m] of ['price','total','real'].entries()){
    product[k]=product[k]===null||row[m]==null?null:product[k]*(1+row[m]/100)
   }
   output.push([rows[i].year,row.year,...product.map(x=>x===null?'':Number(x.toPrecision(15)))])
  }
 }
 return csv(output)
}

export function writeCalculatorData(pages,dist,root,articles){
 const get=rel=>read(path.join(root,rel))
 const dest=path.join(dist,base)
 fs.mkdirSync(dest,{recursive:true})
 const catalog=[]
 const add=(symbol,slug,rows,source,raw)=>{
  const id=symbol.replace(/^\^/,'').toLowerCase()
  assert.ok(/^[a-z][a-z0-9.-]*$/.test(id)&&!catalog.some(x=>x.id===id||x.slug===slug),'Duplicate or invalid '+id)
  validateYears(symbol,rows)
  const measures=['price','total','real'].filter(key=>rows.every(r=>Number.isFinite(r[key])))
  const url=origin+base+id+'/'
  const entry={id,symbol,slug,article:origin+'/'+slug+'/',guide:url,observations:url+'annual.json',periods:url+'periods.csv',
   first_year:rows[0].year,last_year:rows.at(-1).year,measures,source,...(raw?{article_csv:origin+raw}:{})}
  const dir=path.join(dest,id)
  fs.mkdirSync(dir,{recursive:true})
  fs.writeFileSync(path.join(dir,'annual.json'),asJson({...entry,unit:'annual return in percent',period:'completed calendar years',rows}))
  fs.writeFileSync(path.join(dir,'periods.csv'),factors(rows))
  catalog.push(entry)
 }
 const board=new Set(indexFunds.map(x=>x.slug))
 for(const page of pages){
  const {config:c,dataset}=page
  if(board.has(c.slug))continue
  const rows=annualRows(page)
  assert.match(c.csvPath,/^\/data\/[\w.-]+\.csv$/)
  const out=path.join(dist,c.csvPath)
  if(!fs.existsSync(out)){
   // Some old cards have an undated YTD value. Only publish the last
   // completed years in that case. Never manufacture a cutoff for them.
   const curr=dataset.current_year
   const dated=Number.isFinite(curr?.return_pct)&&/^\d{4}-\d{2}-\d{2}$/.test(curr.through_date??'')
   fs.writeFileSync(out,csv([['year','price_return_pct','period','through'],
    ...rows.map(r=>[r.year,r.price,'full year','']),
    ...(dated?[[curr.year,curr.return_pct,'YTD',curr.through_date]]:[])]))
  }
  add(c.symbol,c.slug,rows,c.sourceLabel||'TNI annual return history',c.csvPath)
 }
 for(const {symbol,slug} of [...indexFunds,...dowStocks]){
  const folder=board.has(slug)?'indexdata':'dow'
  const {history}=get('src/pages/sectors/'+folder+'/years/'+symbol.toLowerCase()+'.json')
  add(symbol,slug,boardRows(history),'TNI historical annual return series and CPI-U')
 }
 const cpi=get('src/data/market/stock-cpi.json')
 for(const {symbol,slug} of [...sectorPublications,{symbol:'XLF',...get('src/pages/xlf/publication.json')}]){
  const prices=get(symbol==='XLF'?'src/pages/xlf/history.json':'src/pages/sectors/'+symbol.toLowerCase()+'.json')[symbol]
  const methods=annualReturns(prices).filter(m=>!m.is_ytd)
  add(symbol,slug,boardRows(investorYears(methods,inflationAdjusted(methods,prices,cpi),prices)),'TNI historical closing prices, adjusted prices and CPI-U')
 }
 const file='/data/sp500-historical-return-methods.csv'
 const us=get('public/data/sp500-historical-return-methods.json').data.filter(r=>!r.is_ytd)
 add('US','average-stock-market-return',us.map(r=>({year:r.year,price:r.price_return,total:r.total_return,real:r.real_total_return})),
  'TNI US equity series. Early history is reconstructed, including the years before the S&P 500 launched in 1957.',file)
 fs.writeFileSync(path.join(dest,'series.json'),asJson(catalog.sort((a,b)=>a.id.localeCompare(b.id))))
 const registry=articles.map(({path:route,title})=>{
  const url=origin+route
  const calculator=catalog.find(c=>c.article===url)
  return {url,title,annual_growth:calculator?.guide??null}
 })
 fs.writeFileSync(path.join(dest,'articles.json'),asJson(registry))
 return catalog
}
