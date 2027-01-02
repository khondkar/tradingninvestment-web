import firmAliases from "./funded-aliases.json" with {type:"json"}
type Searchable={firm:string;firmId:string;plan:string;variant?:string;model?:string;platform?:string;size:number}
import {lookupNames} from './firmSearch.ts'
export const normalizeOffer=(s:string)=>s.toLowerCase().replace(/[^a-z0-9]/g,'')
export function matchesOffer(o:Searchable,query:string,market:string,shortSize:string){
  if(!query.trim())return true
  const fields=[o.firm,o.firmId,(firmAliases as Record<string,string>)[o.firmId],...lookupNames[o.firmId]??[],o.plan,o.variant,o.model,o.platform,market,shortSize,String(o.size)].map(v=>normalizeOffer(v||''))
  const test=(word:string)=>fields.some(v=>v.includes(word))
  return query.replace(/(\d),(?=\d{3}\b)/g,'$1').split(/\s+(?:vs\.?|versus|and)\s+|[,;&]/i).some(part=>{
    const tokens=part.trim().split(/\s+/).map(normalizeOffer).filter(Boolean)
    return tokens.length>0&&(test(tokens.join(''))||tokens.every(test))
  })
}
