import { type Program, routeType, sizes } from './fundedDirectory'
import { matchesSize, research } from './fundedMetrics'
import { baseUSD, quoteFor } from './fundedRules'
import { noActivation, costOptions, type OptionCost } from './fundedDecisions'

export const sortNames={entry:'Entry',activation:'Activation',total:'Total'}
export type PriceSort=keyof typeof sortNames
export type PriceFilters={size:string;market:string;attempts:number;sort:PriceSort;zero:boolean}
export const priceDefaults:PriceFilters={size:'$50K',market:'Futures',attempts:1,sort:'total',zero:false}
export const priceMarkets=['Futures','Forex/CFD','Crypto','All']
export function readPriceFilters(params:URLSearchParams):PriceFilters{
  const size='$'+(params.get('size')||'').replace(/^\$/,'').toUpperCase()
  const market=priceMarkets.find(m=>m.toLowerCase()===params.get('market')?.toLowerCase())
  const sort=params.get('by')
  const attempts=Number(params.get('tries'))
  return {size:sizes.includes(size)?size:priceDefaults.size,market:market??'Futures',
    sort:sort==='entry'||sort==='activation'?sort:'total',attempts:[2,3].includes(attempts)?attempts:1,zero:params.get('zero')==='1'}
}
export function updatePriceUrl(params:URLSearchParams,f?:PriceFilters,q=''){
  for(const k of ['size','market','tries','zero','by','firms'])params.delete(k)
  if(!f)return
  if(f.size!==priceDefaults.size)params.set('size',f.size.slice(1))
  if(f.market!==priceDefaults.market)params.set('market',f.market)
  if(f.attempts!==1)params.set('tries',String(f.attempts))
  if(f.zero)params.set('zero','1')
  if(f.sort!=='total')params.set('by',f.sort)
  if(q)params.set('firms',q)
}
export type PriceRow={p:Program;label:string;entry:number;activation:number|null;total:number|null;quote:string;cost?:OptionCost}
const norm=(s:string)=>s.toLowerCase().replace(/[^a-z0-9]/g,'')
export function priceList(programs:Program[],f:PriceFilters,query=''){
  const words=query.split(/[,;&+]|\b(?:vs\.?|versus|and)\b/i).map(s=>s.trim()).filter(s=>norm(s))
  const found=new Set<string>()
  const rows:PriceRow[]=[],missing:Program[]=[]
  const size=f.size
  for(const p of programs){
    if(research[p.id].legacy||!matchesSize(p.id,size)||!/^[1-4]$/.test(routeType(p.id))||(f.market!=='All'&&f.market!==p.market))continue
    const label=p.id==='topstep'?'Standard':research[p.id].plan.replace(/\s*·\s*\$[\d.]+[KM]\b/g,'')
    const terms=[p.name,p.companyId,label].map(norm)
    const matches=words.filter(w=>terms.some(t=>t.includes(norm(w))))
    if(words.length&&!matches.length)continue
    matches.forEach(w=>found.add(w))
    const quote=quoteFor(p.id,size)
    const options=costOptions(p,size)
    if(!options.length){
      if(!f.zero&&/^\$\d/.test(quote)&&Number.isFinite(baseUSD(quote)))rows.push({p,label,quote,entry:baseUSD(quote),activation:null,total:null})
      else missing.push(p)
      continue
    }
    for(const {cost} of options){
      if(f.zero&&!noActivation(cost))continue
      rows.push({p,label:cost.alternate?'No Activation Fee':label+(cost.activationChoice?' · One-time activation':cost.deferred?' · LiveSim fee at payout':''),quote:cost.alternate?`${cost.fee}/month · ${size} No Activation Fee`:quote,cost,entry:cost.fee,activation:cost.activation,total:cost.totals[f.attempts-1]})
    }
  }
  const totals=rows.filter(x=>x.total!==null)
  const min=(k:'entry'|'total')=>totals.reduce<PriceRow|undefined>((a,b)=>!a||Number(b[k])<Number(a[k])?b:a,undefined)
  const compare=(a:PriceRow,b:PriceRow,k:PriceSort)=>(a[k]??Infinity)-(b[k]??Infinity)
  rows.sort((a,b)=>compare(a,b,f.sort)||compare(a,b,'total')||compare(a,b,'entry')||a.p.name.localeCompare(b.p.name))
  return {rows,missing,unmatched:words.filter(w=>!found.has(w)),complete:totals.length,lowest:min('total'),cheapestEntry:min('entry')}
}
