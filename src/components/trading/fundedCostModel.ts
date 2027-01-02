import { type OptionCost, usd } from './fundedDecisions'

export type Scenario={purchases:number;renewals:number;resets:number}
export type Adjustments=Partial<Record<'discount'|'extras'|'renewal'|'reset',string>>
const cents=(n:number)=>Math.round(n*100)
const parse=(s:string|undefined,fallback:number|null)=>{
  if(!s?.trim())return fallback===null?null:cents(fallback)
  return /^(?:\d{1,7}(?:\.\d{0,2})?|\.\d{1,2})$/.test(s.trim())?cents(Number(s)):NaN
}
export const simulationNote='Assumes the final purchase passes. Each earlier purchase is a failed evaluation. Add only extra bills and paid evaluation resets, across all purchases combined. Monthly plans use the listed monthly rate unless the renewal is unknown. A one-time plan never renews automatically. Check expiry dates and reset eligibility separately.'

// Cash through activation in integer cents. Withholdings on a later payout
// never change the cost to activate, and a blank price is never a free reset.
export function simulateCost(cost:OptionCost|null,scenario:Scenario,edit:Adjustments={}){
  const unavailable=(message:string)=>({total:null,message,breakdown:null})
  if(!cost)return unavailable('Entry, billing or activation needs confirmation.')
  const {purchases,renewals,resets}=scenario
  if(![purchases,renewals,resets].every(n=>Number.isInteger(n)&&n>=0&&n<=99)||!purchases)
    return unavailable('Use whole counts and at least one purchase.')
  const fee=cents(cost.fee)
  const discount=parse(edit.discount,0)!
  const extras=parse(edit.extras,0)!
  const renewal=cost.monthly&&renewals?parse(edit.renewal,cost.renewal):0
  if(resets&&cost.resetAvailable===false)return unavailable('No paid reset. Choose another purchase instead.')
  // A first-order discount can affect the linked reset fee. With multiple
  // purchases the user must say which evaluation was reset.
  const linked=cost.resetTracksPurchase&&discount>0
  const reset=resets?parse(edit.reset,linked?(purchases===1&&fee-discount>=500?(fee-discount-500)/100:null):cost.resetFee):0
  if([discount,extras,renewal,reset].some(v=>Number.isNaN(v)))return unavailable('Use positive USD amounts or zero, with up to two decimals.')
  if(discount>fee)return unavailable('Discount cannot exceed '+usd(cost.fee)+'.')
  if(renewal===null)return unavailable('Enter your renewal quote below.')
  if(reset===null)return unavailable('Enter your evaluation reset quote below.')
  const purchasesCost=fee*purchases-discount
  const renewalCost=renewal*renewals
  const resetCost=reset*resets
  const paid=purchasesCost+renewalCost+resetCost+extras
  return {
    total:(paid+cents(cost.activation))/100,message:'',
    breakdown:{entries:purchasesCost/100,renewals:renewalCost/100,resets:resetCost/100,discount:discount/100,
      extras:extras/100,beforeActivation:paid/100,activation:cost.activation}
  }
}
