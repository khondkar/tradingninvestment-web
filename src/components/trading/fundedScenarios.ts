import {root,value} from './fundedDirectory'
import {dailyOutcome,topstepOptions} from './fundedRules'

export function scenarioInput(key:string,initial:number,min:number,max:number,step=1){
  if(typeof location==='undefined')return initial
  const values=new URLSearchParams(location.search).getAll(key)
  if(values.length!==1||!/^\d{1,6}$/.test(values[0]))return initial
  const n=Number(values[0])
  return n>=min&&n<=max&&(n-min)%step===0?n:initial
}

export function monthlyFees(months:number){
  const standard=Number(topstepOptions[0][1].slice(1))*months+Number(value('topstep','activation').match(/\d+/)![0])
  const noActivation=Number(topstepOptions[0][2].slice(1))*months
  return {standard,noActivation}
}
export function guideExample(path:string):{key:string;inputs:Record<string,string>;label:string;result:string}|undefined{
  switch(path.slice(root.length)){
    case '50k-funded-trading-accounts/':
    case 'prop-firms-with-no-activation-fee/': {
      const {standard,noActivation}=monthlyFees(5)
      return {key:'fees',inputs:{months:'5'},label:'Compare five payments on Topstep’s $50K plans',result:'Standard $'+standard+' · No activation $'+noActivation}
    }
    case 'eod-drawdown-prop-firms/':{
      const gain=1500,close=0
      return {key:'floor',inputs:{gain:String(gain),close:String(close)},label:'Try a $1,500 intraday gain that closes flat',result:'The EOD trail leaves $'+(gain-close).toLocaleString('en-US')+' more room at this close.'}
    }
    case 'take-profit-trader/':
      return {key:'daily',inputs:{balance:'49999'},label:'Check a $49,999 balance when the daily limit hits',result:dailyOutcome(49999)==='hard'?'Reset required':'Done for the day'}
  }
}
