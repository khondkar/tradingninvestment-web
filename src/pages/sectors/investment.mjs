// A year denotes that year's return, measured from the last close of the preceding year.
// The inflation series may end earlier than the nominal series for a partial year.
export const bases=[
 {id:'price-return',name:'Price',detail:'Without dividends'},
 {id:'dividend-adjusted-return',name:'Total',detail:'Dividends reinvested'},
 {id:'inflation-adjusted-return',name:'Real',detail:'After inflation'}
]

const validClose=value=>Number.isFinite(value)&&value>0
// Nulls and blank quotes must never become zero through arithmetic coercion.
function annualChange(start,end,factor=1){
 return validClose(start)&&validClose(end)&&validClose(factor)?100*(end/start/factor-1):null
}
export function completeRates(rates){
 return Array.isArray(rates)&&bases.every((_,i)=>Number.isFinite(rates[i]))
}

// Both the research page and the lightweight iframe use the same closing prices and CPI dates.
export function annualReturns(rows,first=Number(rows[0][0].slice(0,4))+1){
 const ends=new Map(rows.map(r=>[Number(r[0].slice(0,4)),r]))
 const last=Number(rows.at(-1)[0].slice(0,4))
 return Array.from({length:last-first+1},(_,i)=>{
  const year=first+i,end=ends.get(year),start=ends.get(year-1)
  return {year,price_return:annualChange(start?.[1],end?.[1]),total_return:annualChange(start?.[2],end?.[2]),is_ytd:year===last,data_through:end?.[0]}
 })
}
export function inflationAdjusted(methods,rows,cpi){
 const closes=new Map(rows.map(r=>[r[0].slice(0,7),r]))
 const months=Object.keys(cpi).filter(m=>closes.has(m)).sort()
 return methods.map(({year, is_ytd:partial, data_through})=>{
  const key=months.findLast(m=>m<=data_through.slice(0,7))
  if(!key?.startsWith(year+'-'))throw Error('Missing CPI for '+year)
  const prior=(year-1)+'-12',end=closes.get(key),base=closes.get(prior),factor=cpi[key]/cpi[prior]
  return {year,partial,date:end[0],real:annualChange(base?.[2],end?.[2],factor),realPrice:annualChange(base?.[1],end?.[1],factor),inflation:100*(factor-1)}
 })
}

export function initialInvestment(history,query){
 const first=history[0].year,last=history.findLast(r=>!r.partial).year
 const defaults={raw:'10000',start:Math.max(first,last-9),end:last,basis:1}
 if(!query)return defaults
 const params=new URLSearchParams(query)
 const start=Number(params.get('start')),end=Number(params.get('end')),raw=params.get('amount')
 const basis=bases.findIndex(b=>b.id===params.get('basis'))
 if(basis<0||!/^\d+(?:\.\d{1,2})?$/.test(raw)||!Number.isInteger(start)||!Number.isInteger(end)||
    !investmentOutcome(history,Number(raw),start,end))return defaults
 return {raw,start,end,basis}
}
export function investorYears(methods,real,rows){
 const yearEnds=new Map(rows.map(([d])=>[+d.slice(0,4),d]))
 const buyingPower=new Map(real.map(r=>[r.year,r]))
 return methods.map(r=>{
  const row=buyingPower.get(r.year)
  return {year:r.year,partial:r.is_ytd,from:yearEnds.get(r.year-1),
    through:[r.data_through,r.data_through,row.date],rates:[r.price_return,r.total_return,row.real]}
 })
}
export function investmentOutcome(history,amount,start,end){
 const period=history.filter(r=>r.year>=start&&r.year<=end)
 if(!Number.isFinite(amount)||amount<=0||!period.length||period.length!==end-start+1)return null
 if(period.some((row,i)=>row.year!==start+i||!completeRates(row.rates)))return null
 const begin=period[0].from,last=period.at(-1)
 const results=bases.map(({id},index)=>{
  const growth=period.reduce((v,r)=>v*(1+r.rates[index]/100),1)
  const through=last.through[index]
  const years=last.partial?end-start+(Date.parse(through)-Date.parse(last.from))/(Date.parse(end+'-12-31')-Date.parse(last.from)):period.length
  const balance=amount*growth
  return {id,begin,through,years,balance,gain:balance-amount,change:100*(growth-1),
    annual:years>=1?100*(Math.pow(growth,1/years)-1):null}
 })
 return results.every(r=>Number.isFinite(r.balance)&&Number.isFinite(r.change))?results:null
}

// Each metric has its own scale. Both funds share zero, including in mixed-sign years.
export function comparisonMetrics(symbol,result,spy,basis,money,percent,peer='SPY'){
 const funds=[{ticker:symbol,color:'#00715b',result},{ticker:peer,color:'#3769a5',result:spy}]
 return [
  ['balance',basis===2?'Real ending value':'Ending value',money],
  ['gain',result.gain<0||spy.gain<0?'Gain / loss':'Gain',money],
  ['change','Return',percent],
  ['annual','Annualized',percent]
 ].map(([key,label,format])=>{
  const values=funds.map(f=>f.result[key])
  if(values.includes(null))return {key,label,rows:[]}
  const min=Math.min(0,...values),max=Math.max(0,...values)
  const position=n=>100*((n-min)/(max-min||1))
  const zero=position(0)
  return {key,label,zero,rows:funds.map(({ticker,color},i)=>{
   const value=values[i],end=position(value)
   return {ticker,color,value,text:format(value),left:Math.min(zero,end),width:Math.abs(end-zero)}
  })}
 })
}
