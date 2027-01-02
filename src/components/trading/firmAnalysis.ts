// Dated editorial examples. These are independent of both customer star ratings
// and the per-field collector, and do not change any program's verification date.
export type ReviewCase = {
  input:string; answer:string; label:string; explanation?:string
  rows:[string,number][]; calculation:string
}
export type FirmAnalysis = {
  name:string; plan:string; date:string; question:string; takeaway:string
  scope:string; note:string; control:string; cases:ReviewCase[]
  sources:[string,string][]; related:string; relatedText:string
}
const cash=(n:number)=>'$'+n.toLocaleString('en-US',{maximumFractionDigits:2})
const date='2027-01-01'
export const analyses:Record<string,FirmAnalysis>={
  ftuk:{
    name:'FTUK',plan:'ftuk-futures',date,
    question:'Are five profitable days enough for a payout?',
    takeaway:'Five days at $250 each meet the day count on the $50K FLEX Futures account. That leaves you halfway to the profit needed for a first $500 request.',
    scope:'FLEX Futures · $50K funded account',control:'Profit per day over five days',
    cases:[250,400,500].map(day=>{
      const earned=day*5, threshold=2000+500
      return {input:cash(day),answer:cash(threshold-earned),label:'still needed for the profit threshold',
        explanation:'Five days at '+cash(day)+' each meet the day count on the $50K FLEX Futures account. '+(earned===threshold?'At $2,500, you have reached the profit threshold for a first $500 request.':cash(earned)+' covers '+(100*earned/threshold)+'% of the profit needed for a first $500 request.'),
        rows:[['Five equal days',earned],['Buffer + minimum request',threshold]],
        calculation:'5 × '+cash(day)+' = '+cash(earned)+'. The $2,000 buffer stays in the account. A $500 request brings the threshold to $2,500.'}
    }),
    note:'This example starts at zero profit with no other trades. The best day must stay within 40% of total profit. Later requests also require fresh profit of at least half the amount requested. Two-Step Forex closed to new buyers on September 14, 2026.',
    sources:[['Payout rules','https://faq.ftuk.com/en/articles/17589503-flex-futures-payout-requirements'],['Required profit','https://faq.ftuk.com/en/articles/17589496-flex-futures-payout-buffer-required-profit'],['Qualifying days','https://faq.ftuk.com/en/articles/17563548-flex-futures-account-rules-overview'],['Legacy plans','https://faq.ftuk.com/en/articles/12333477-program-rules']],
    related:'e8-markets',relatedText:'Compare E8’s best-day rule'
  },
  'e8-markets':{
    name:'E8 Markets',plan:'e8-markets',date,
    question:'How much profit does one big day require?',
    takeaway:'On E8 One, a $1,200 best day needs $1,800 in net profit from the rest of the payout period. A single strong session can delay a request even when the account is profitable.',
    scope:'E8 One · Performance account',control:'Largest winning day',
    cases:[1200,1600,2000].map(best=>{
      const total=best/0.4
      return {input:cash(best),answer:cash(total),label:'minimum cycle profit for the 40% test',
        explanation:'On E8 One, a '+cash(best)+' best day needs '+cash(total-best)+' in net profit from the rest of the payout period. A single strong session can delay a request even when the account is profitable.',
        rows:[['Best day',best],['Other days combined',total-best]],
        calculation:cash(best)+' ÷ 40% = '+cash(total)+'. Other days must add at least '+cash(total-best)+' net, assuming no larger winning day.'}
    }),
    note:'This test applies after qualification. With a $4,000 daily drawdown, the payout must also exceed $2,000. E8 Signature Futures uses a 35% best-day rule and a payout buffer.',
    sources:[['E8 One requirements','https://help.e8markets.com/en/articles/11775980-e8-one'],['Best-day formula','https://help.e8markets.com/en/articles/10450125-40-best-day-rule'],['Signature Futures','https://helpfutures.e8markets.com/en/articles/11755943-e8-signature']],
    related:'ftuk',relatedText:'Compare FTUK’s payout buffer'
  },
  'for-traders':{
    name:'For Traders',plan:'for-traders',date,
    question:'Can the same trade fit after you pass?',
    takeaway:'Classic Forex leverage drops from 1:125 in the challenge to 1:30 on Master. Keeping the same position takes about 4.17 times as much margin.',
    scope:'Classic Forex · Challenge vs. Master',control:'Position value in US dollars',
    cases:[30000,15000,60000].map(position=>{
      const challenge=position/125,master=position/30
      return {input:cash(position),answer:cash(master-challenge),label:'extra margin on the Master account',
        rows:[['Challenge · 1:125',challenge],['Master · 1:30',master]],
        calculation:cash(position)+' ÷ 125 = '+cash(challenge)+'. Divide the same position by 30 for Master and the margin is '+cash(master)+'.'}
    }),
    note:'These are simplified margin estimates before instrument and currency adjustments. Margin is collateral. The amount a trade can lose depends on price movement. Master also restricts new trades around high-impact news.',
    sources:[['Classic Forex terms','https://help.fortraders.com/en/articles/15378600-classic-account-forex']],
    related:'funderpro',relatedText:'Compare FunderPro’s two phases'
  },
  'lux-trading-firm':{
    name:'Lux Trading Firm',plan:'lux-trading-firm',date,
    question:'Does a larger account make passing easier?',
    takeaway:'The loss allowance stays at 6% across three 1-Step sizes. The profit target rises from 10% to 15%, so the largest account asks for more profit per dollar of risk.',
    scope:'1-Step Evaluation · Fixed loss floor',control:'Evaluation size',
    cases:[[100000,10],[400000,12],[1000000,15]].map(([size,pct])=>{
      const target=size*pct/100,loss=size*6/100
      return {input:size===1000000?'$1M':cash(size/1000)+'K',answer:(target/loss).toFixed(2)+'×',label:'target relative to the loss allowance',
        rows:[['Fixed loss allowance · 6%',loss],['Profit target · '+pct+'%',target]],
        calculation:cash(target)+' target ÷ '+cash(loss)+' loss allowance = '+(target/loss).toFixed(2)+'×.'}
    }),
    note:'The ratio measures the evaluation hurdle. It cannot estimate the chance of passing. The firm also reviews risk management before confirming a pass and refunding the fee.',
    sources:[['Lux 1-Step terms','https://luxtradingfirm.com/1-step-evaluation-prop-firm/']],
    related:'for-traders',relatedText:'See how For Traders changes leverage'
  },
  funderpro:{
    name:'FunderPro',plan:'funderpro',date,
    question:'What changes in the second phase?',
    takeaway:'On the $5K Classic challenge, the profit target halves in phase two. The daily loss limit stays at $250, and each phase still takes at least four trading days.',
    scope:'Classic · $5K challenge',control:'Evaluation phase',
    cases:[1,2].map(phase=>{
      const target=phase===1?500:250
      return {input:'Phase '+phase,answer:cash(target),label:'profit required in phase '+phase,
        rows:[['Daily drawdown limit',250],['Phase '+phase+' profit target',target]],
        calculation:'$5,000 × '+(phase===1?'10%':'5%')+' = '+cash(target)+'. The daily drawdown limit is 5% and the overall limit is 10%.'}
    }),
    note:'The target is cumulative for each phase. The daily loss rule applies on each trading day. A fast win cannot bypass the four-day minimum in either phase.',
    sources:[['Classic challenge terms','https://funderpro.com/the-challenge/']],
    related:'lux-trading-firm',relatedText:'Compare Lux’s one-step targets'
  }
}
export const reviewIds=Object.keys(analyses)
export const analysisFor=(firmId:string):FirmAnalysis|undefined=>Object.hasOwn(analyses,firmId)?analyses[firmId]:undefined
