// A year denotes that year's return, measured from the last close of the preceding year.
// The inflation series may end earlier than the nominal series for a partial year.
export const bases=[
 {id:'price-return',name:'Price',detail:'Without dividends'},
 {id:'dividend-adjusted-return',name:'Total',detail:'Dividends reinvested'},
 {id:'inflation-adjusted-return',name:'Real',detail:'After inflation'}
]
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
