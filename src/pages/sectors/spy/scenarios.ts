export const modelLimit='This sample excludes the 2000–09 crashes and 1970s inflation. Short blocks can miss long slumps and understate loss risk.'

// Independent from the article's growth calculator. Normalize before rendering
// and when copying a view so invalid inputs cannot enter the simulation.
export function readSimulation(search:string){
 const p=new URLSearchParams(search)
 function number(key:string,fallback:number,min:number,max:number,choices?:number[]){
  const raw=p.get(key)
  const n=Number(raw)
  return raw!==null&&/^\d+(?:\.\d+)?$/.test(raw)&&n>=min&&n<=max&&
   (!choices||choices.includes(n))?n:fallback
 }
 const mix=(p.get('mix')??'').split(',')
 const valid=mix.length===3&&mix.every(w=>/^\d+(?:\.\d+)?$/.test(w))&&mix.reduce((a,b)=>a+Number(b),0)<=100
 const seed=number('seed',43210,1,4294967295)
 return {
  fields:{start:String(number('mcStart',10000,1,1e8)),deposit:String(number('deposit',0,0,1e6)),
   funds:valid?mix:['100','0','0'],every:number('every',1,0,12,[0,1,3,12])},
  years:number('years',10,1,20,[1,3,5,10,20]),block:number('block',6,1,12,[1,3,6,12]),
  seed:Number.isInteger(seed)?seed:43210
 }
}

export function simulationUrl(href:string,plan:{start:number,deposit:number,mix:number[],every:number},years:number,block:number,seed:number){
 const url=new URL(href)
 const settings={mcStart:plan.start,deposit:plan.deposit,mix:plan.mix.slice(0,3).join(','),every:plan.every,years,block,seed}
 for(const [name,value] of Object.entries(settings))url.searchParams.set(name,String(value))
 url.hash='#spy-monte-carlo'
 return url.href
}
