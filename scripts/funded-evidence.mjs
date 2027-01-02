// Editorial corrections to the 30 December import. A field check is independent
// of the directory's entry price. Never count a rule check as a second quote.
import assert from 'node:assert/strict'
export const checked='2026-12-31'
const uc='https://help.upcomers.com/en/articles/'
const e8='https://e8futures.com/e8-signature-futures'
const vanguard=uc+'12959391-vanguard-cfd-instant-funding-program'
const futures=uc+'15729207-futures-how-to-choose-your-program'
const vf=uc+'15729214-futures-vanguard-instant-funding-complete-rules-overview'
const compare=uc+'12657643-what-are-the-differences-between-upcomers-programs'
const upFee='https://upcomers.com/how-it-works'
const upList='https://upcomers.com/index.md'
const raw='https://fundedfamilyone.com/plans/'
const rawRules='https://intercom.help/funded-futures-family/en/articles/19011284-raw-evaluation'
const pit='https://www.thetradingpit.com/futures'
const steady='https://steady.fundedfuturesnetwork.com/'
const steadyRules='https://fundedfuturesnetwork.com/faq'
const nitro='https://futureselite.com/faq/nitro-rules-at-a-glance'
const iq='https://support.iqcapital.io/en/articles/14964304-core-futures-challenge'
const steadyPrices=[[25,149,2000,1200],[50,229,3000,2000],[100,308,6000,3200],[150,585,9000,4700],[250,750,15000,5500]]
const ft='https://futureify.com/faqs/direct-plan/direct-plan-overview/'
const five='https://the5ers.com/faqs/are-there-any-hidden-fees-or-recurring-fees/'
const rapid='https://helpfutures.fundednext.com/en/articles/18568699-fundednext-futures-rapid-pro'
const sig='https://helpfutures.e8markets.com/en/articles/11755943-e8-signature'
const aq='https://www.aquafunded.com/help/cfds/models/pay-after-pass'
const goat='https://help.goatfundedtrader.com/pay-later.html'
const alpha='https://alpha-futures.com/resources/prop-firms-with-no-activation-fee-2026'
const dollar=n=>'$'+n.toLocaleString('en-US')
const marketSources={
  tradeiators:['forex|crypto|stocks','https://www.tradeiators.com/funded-account-terms'],
  'ofp-funding':['forex|crypto','https://ofpfunding.com/'],
  'funded-trader-markets':['forex','https://www.fundedtradermarkets.com/how-it-works'],
  'crypto-fund-trader':['crypto','https://cryptofundtrader.com/faq/'],
  'get-leveraged':['forex|crypto|stocks','https://getleveraged.com/faq/what-is-the-turbo-program/'],
  'olbios-markets-technologies':['forex|crypto','https://www.olbiosmarketstechnologies.com/flex-trader/'],
  fxify:['forex|stocks','https://fxify.com/faqs/all-faqs/lightning-plan/lightning-plan-whats-the-account-leverage-offered-in-the-lightning-plan/'],
  monevis:['forex','https://monevis.com/trading-instruments'],
  'funding-traders':['forex|crypto','https://fundingtraders.com/help/en/articles/17459915-instant-funded'],
  ifunds:['forex','https://ifunds.io/terms-and-conditions/']
}
const simulation={
  upcomers:upFee,
  pipfarm:'https://pipfarm.com/',
  fundedhero:'https://fundedhero.com/learn/funded-trading-account/',
  aquafunded:'https://help.aquafunded.com/en/articles/9251050-am-i-trading-real-money',
  'nys-markets':'https://nysmarkets.com/trading-objectives',
  'moneta-funded':'https://www.monetafunded.com/pdf/MONETA_FUNDED_LTD_Terms_And_Conditions_September_2026.pdf#page=2',
  'e8-markets':'https://helpfutures.e8markets.com/en/articles/5514957-is-my-account-live-or-demo',
  'sure-leverage-funding':'https://help.sureleveragefunding.com/en/articles/12141636-general-rules',
  'sfx-funded':'https://sfxfunded.com/',
  tradeiators:marketSources.tradeiators[1],
  'funded-trader-markets':marketSources['funded-trader-markets'][1],
  fundingpips:'https://help.fundingpips.com/hc/en-us/articles/48368490585105-Compare-Account-Models',
  'alpha-futures':alpha,
  'ofp-funding':'https://ofpfunding.com/terms-and-conditions'
}
// Each changed term links to the evidence for that term, including on exports.
function set(o,url,terms){
  // A later directory snapshot can fill its own rules. Keep dated first-party
  // evidence for missing fields, without replacing newer explicit observations.
  if(o.date>checked)terms=Object.fromEntries(Object.entries(terms).filter(([k])=>o[k]==null||o[k]===''||o[k]==='Target listed'))
  const changed=Object.keys(terms).filter(k=>terms[k]!==o[k])
  if(!changed.length)return
  o.termSources??=[]
  const record=o.termSources.find(e=>e.url===url&&e.date===checked)
  if(!record)o.termSources.push({url,date:checked,fields:changed})
  else record.fields=[...new Set([...record.fields,...changed])]
  Object.assign(o,terms)
}
function noFee(o,url){
  if(o.activation!==null||o.checks.some(q=>q.activation>0))return
  set(o,url,{activation:0})
}
function upcomers(o){
  const p=o.plan
  if(!p.includes('Turbo')&&/^(Classic Markets: |24\/7 Markets |Futures )/.test(p))noFee(o,upFee)
  if(p==='Classic Markets: Instant Vanguard')set(o,vanguard,{
    days:'5 profitable days per payout, each at least 0.5%. Purchases before Oct 26, 2026 require 6.',
    drawdown:'8% (7% for purchases before Nov 2, 2026)',daily:'4%',
    method:'Equity trailing, locked at starting balance',consistency:'20% best day for payouts',
    payout:'1% profit per cycle plus qualifying days and the best-day limit. On demand when eligible.',
    split:'Up to 100%, selected at checkout'
  })
  if(/Odyssey/.test(p))set(o,compare,{model:'2-step',target:'Help center lists 6% per phase. The CFD schedule lists 7%. Check the selected terms.',days:'Help center lists 2 days per phase and 4 days in phase 2 from $100K. Confirm at checkout.',payout:'Every 14 days after 3% profit and qualifying days.',ruleSource:upList})
  if(p==='Classic Markets: 2 Step Phoenix (Standard)')set(o,compare,{target:'Help center lists 5% per phase. The CFD schedule lists 4%. Check the selected terms.',daily:'4%',drawdown:'6%',method:'Static',ruleSource:upList})
  if(p==='24/7 Markets Phoenix Classic')set(o,o.source,{model:'2-step'})
  if(p==='24/7 Markets Thunderbolt Classic')set(o,o.source,{model:'1-step'})
  if(p==='24/7 Markets Apex Classic')set(o,o.source,{model:'Direct / instant'})
  if(p==='24/7 Markets Horizon')set(o,compare,{model:'1-step'})
  if(p.startsWith('24/7 Markets ')&&/None \(instant funding\)/i.test(o.target))set(o,o.source,{model:'Direct / instant'})
  if(o.markets!=='futures')return
  const terms={
    'Futures Thunderbolt Classic':['1-step','6%','1 evaluation day. 3 qualifying days once funded.','35% best day once funded for purchases from Oct 29, 2026','1% profit per payout segment'],
    'Futures Horizon':['1-step','5%','2 qualifying days to pass and 5 once funded.','No best-day rule','3% profit per payout segment'],
    'Futures Apex':['Direct / instant','No evaluation','5 qualifying days per payout.','No best-day rule','6% profit per payout segment']
  }[p]
  if(terms){
    const [model,target,days,consistency,profit]=terms
    set(o,futures,{model,target,days,consistency,payout:profit+'. Qualifying days require at least 0.5%. Check caps before requesting.'})
  }
  if(p!=='Futures Vanguard')return
  const caps={25:[500,750,750,750,1000],50:[750,1000,1000,1500,1500],100:[1200,2000,2000,2000,3000],150:[1500,2500,2500,2500,3500],
    200:[3000,3000,3000,3500,3500],300:[3000,3000,3000,3500,3500],400:[3000,3000,3000,3500,3500],500:[3000,3000,3000,3500,3500]}[o.size/1000]
  if(!caps)return
  set(o,vf,{model:'Direct / instant',target:'No evaluation. 6% profit per payout segment.',days:'No minimum',consistency:'20% best day for payouts',
    daily:o.size===25000?'None':o.size<=100000?'2.5%':'2%',drawdown:o.size<=100000?'4%':o.size===150000?'3.5%':'3%',method:'EOD trailing, capped at initial balance',
    split:'90% default. 80% and 100% available at checkout.',
    payout:'On demand with positions closed. $50 minimum before split. Caps for payouts 1, 2, 3, 4 and 5+ are '+caps.map(dollar).join(' / ')+'.'})
}
function correct(o){
  const {firmId:id,plan:p}=o
  if(id==='futureselite'&&p==='Nitro')set(o,nitro,{model:'1-step',funding:'simulated',method:'EOD trailing evaluation, intraday trailing once funded',split:'90% in Sim Funded',days:o.size===25000?'2 evaluation days':'No minimum evaluation days'})
  if(id==='iq-capital'&&p==='Core (Challenge)'&&o.provider==='mint'&&[50000,100000].includes(o.size)){
    set(o,iq,{model:'1-step',activation:null,note:'Confirm the checkout variant. Standard activation is '+dollar(o.size===50000?129:149)+'. A separate option waives activation. The directory price does not identify which applies.'})
  }
  if(id==='the-trading-pit'&&p==='Futures Prime'&&o.currency==='USD'&&o.activation===129){
    set(o,pit,{model:'1-step',note:'USD list fee. The firm also displays a $0 activation offer. Check the currency and eligibility before purchase.'})
  }
  if(id==='funded-futures-network'&&p==='STEADY'&&o.currency==='USD'){
    const schedule=steadyPrices.find(t=>t[0]*1000===o.size)
    if(schedule&&o.provider==='mint'&&o.price===schedule[1]&&o.billing==='one-time'&&o.activation===0&&!o.checks.length){
      o.checks.push({provider:'tni',source:steady,price:schedule[1],date:checked,currency:'USD',billing:'one-time',activation:0,match:true})
      o.status='matched'
    }else if(schedule&&o.provider==='mint'&&o.price===schedule[1]+5&&!o.checks.length&&o.date<=checked){
      o.checks.push({provider:o.provider,source:o.source,price:o.price,date:o.date,currency:o.currency,billing:o.billing,activation:o.activation,match:false})
      Object.assign(o,{price:schedule[1],source:steady,provider:'tni',date:checked,billing:'one-time',activation:0,status:'conflict',
        note:'Firm list price before discounts. The directory shows $5 more. Check the platform at checkout.'})
      set(o,steady,{target:dollar(schedule[2]),drawdown:dollar(schedule[3]),method:'EOD trailing, locks at initial balance plus $100',model:'1-step'})
    }
  }
  if(!o.markets){
    const [markets,source]=marketSources[id]||[]
    if(markets)set(o,source,{markets})
    if(id==='hybrid-funding'){
      const m={Crypto:'crypto',Equities:'stocks',Predictive:'prediction',Futures:'futures'}[p.split(' ')[0]]
      if(m)set(o,'https://www.hybridfunding.co/get-funded',{markets:m})
    }
  }
  if(!o.model&&/none \((?:no evaluation|instant fund|no challenge)/i.test(o.target))set(o,o.source,{model:'Direct / instant'})
  if(id==='upcomers')upcomers(o)
  if(id==='tradeify'&&p==='Miami')noFee(o,'https://help.tradeify.co/en/articles/10468246-are-there-activation-fees')
  if(id==='fundednext'){
    if(/^Stellar (Lite|1-Step|2-Step)$/.test(p))noFee(o,'https://help.fundednext.com/en/articles/8020261-are-there-any-hidden-fees-or-recurring-fees')
    if(o.markets==='futures'&&/^(Rapid Daily|Rapid Pro \+ daily loss limit|Direct Instant)$/.test(p))noFee(o,'https://helpfutures.fundednext.com/en/articles/17225788-fundednext-futures-most-frequently-asked-questions')
    if(p.startsWith('Rapid Pro')&&[25000,50000,100000].includes(o.size))set(o,rapid,{
      daily:p.includes('+')?dollar({25000:500,50000:1000,100000:1250}[o.size])+' with add-on':'No daily limit by default',
      method:'EOD trailing',payout:'Every 3 days once eligible.',days:'Can pass in one day'})
  }
  if(id==='alpha-futures'){
    if(p==='Direct'||p==='Static (OPS 003)')noFee(o,alpha)
    if(p==='Alpha Daily (OPS 002)')noFee(o,'https://help.alpha-futures.com/en/articles/18783028-alpha-daily-account-overview')
  }
  if(id==='the5ers'){
    if(/^Futures (DayTrade|Swing)$/.test(p))noFee(o,'https://the5ers.com/faqs/monthly-fees/')
    if(/^High Stakes|^Hyper Growth$|^Winter Plan$/.test(p))noFee(o,five)
    if(p==='Hyper Growth')set(o,'https://the5ers.com/hyper-growth/',{model:'1-step'})
    if(p==='Bootcamp'){
      const pair={20000:[22,50],100000:[95,205],250000:[225,350]}[o.size]
      if(!pair||o.price!==pair[0]||o.activation!==pair[1])return
      const total=o.price+o.activation
      // The directory quotes total cost. Retain that observation separately
      // instead of counting it as a match or disagreement on entry price.
      const alt=o.checks.find(c=>c.provider==='center'&&c.currency==='USD'&&c.price===total&&c.activation==null)
      if(alt){
        o.totalQuote=alt
        delete o.totalQuote.match
        o.checks=o.checks.filter(c=>c!==alt)
        if(!o.checks.length)o.status='listed'
      }
      set(o,five,{note:dollar(o.price)+' upfront and '+dollar(o.activation)+' after passing. Combined fee '+dollar(total)+'.'})
      set(o,'https://the5ers.com/bootcamp/',{model:'3-step'})
    }
  }
  if(id==='e8-markets'&&o.markets==='futures'){
    if(/^E8 Zero (MAX|Starter) \(Futures\)$/.test(p)){
      const url='https://e8futures.com/e8-zero'
      noFee(o,url)
      set(o,url,{model:'1-step'})
    }
    if(p==='E8 Signature (Futures)'){
      set(o,sig,{model:'1-step',daily:'None in evaluation. 2% funded daily pause (initially '+dollar(o.size*.02)+').',
        days:'5 profitable days between withdrawals, first request exempt.',payout:'Minimum $100 net. Keep a buffer equal to the EOD drawdown. Maximum 4 payouts.'})
    }
  }
  if(id==='olbios-markets-technologies'&&p==='Futures Evaluation')noFee(o,'https://www.olbiosmarketstechnologies.com/futures-evaluation/')
  if(o.status!=='conflict'&&!o.funding){
    const proof=simulation[id]||(id==='ftmo'&&o.markets==='forex'?'https://ftmo.com/en/how-it-works/':null)
    if(proof)set(o,proof,{funding:'simulated'})
    if(id==='olbios-markets-technologies'&&/Futures Evaluation|Flex Trader/.test(p))set(o,o.source,{funding:'simulated'})
  }
}

const directTiers=[[25,395,'None',1000,1000,1500],[50,579,'$1,000',1750,2000,3000],[100,779,'$2,000',3250,3000,6000],[150,959,'$2,500',4500,3500,9000]]
function addTiers(options){
  function add(firmId,plan,k,price,activation,source,terms){
    const brand=options.find(o=>o.firmId===firmId)
    assert(brand)
    const size=k*1000
    const old=options.find(o=>o.firmId===firmId&&o.plan===plan&&o.size===size)
    if(old){
      if(old.date<=checked&&old.provider==='tni'&&old.price===price&&old.source===source)
        Object.assign(old,{activation,date:checked},terms)
      return
    }
    options.push({firmId,firm:brand.firm,profile:brand.profile,id:'tni-'+firmId+'-'+plan.toLowerCase().replaceAll(' ','-')+'-'+size,
      plan,size,price,activation,currency:'USD',billing:'one-time',markets:'forex',date:checked,source,
      reset:null,provider:'tni',status:'profile',checks:[],model:'1-step',funding:'simulated',...terms})
  }
  add('funded-family-one','RAW',50,149,0,raw,{markets:'futures',platform:'TruTik',reset:149,ruleSource:rawRules,
    target:'$4,000',drawdown:'$2,000',method:'Static',daily:'$1,000 soft pause',days:'2 minimum',consistency:'50% best day',
    note:'TruTik regular price before promotions. Other platforms may differ.'})
  for(const [k,entry,daily,max,cap,goal] of directTiers){
    add('fxify','Futureify Direct',k,entry,0,ft,{markets:'futures',model:'Direct / instant',daily,
      drawdown:dollar(max),method:'EOD trailing',target:'No evaluation. '+dollar(goal)+' payout profit goal.',
      consistency:'25% best day',payout:'On demand when eligible. Up to '+dollar(cap)+' per request.',split:'90%',
      funding:'simulated',note:'No reset. A hard breach requires a new purchase.'})
  }
  for(const [k,fee] of [[2.5,21],[5,35],[10,57],[25,125],[50,200],[100,358],[200,597],[300,1025],[400,1367]]){
    add('aquafunded','Pay After Pass',k,5,fee,aq,{target:'3%',method:'Trailing',drawdown:'5%',days:'No minimum in evaluation',
      daily:'None in evaluation. 3% once funded.',consistency:'None in evaluation. 15% once funded.',split:'90% before add-ons',
      payout:'Every 14 days by default. On demand with add-on.',note:'Activation is due after passing. Base fees total '+dollar(5+fee)+'.',
      stageSource:simulation.aquafunded})
  }
  for(const [k,fee] of [[5,78],[10,118],[15,168],[25,238],[50,368],[100,598],[200,998]]){
    add('goat-funded-trader','Pay Later',k,5,fee,goat,{target:'3%',method:'Trailing',drawdown:'8% in evaluation. 6% once funded.',
      daily:'None in evaluation. 3% once funded.',days:'1 qualifying day to pass. 5 per payout.',
      consistency:'None in evaluation. 30% once funded.',payout:'5 profitable days of at least 0.5% per request.',
      note:'Pay activation within 30 days of approval and the activation button appearing. Combined fee '+dollar(5+fee)+'.'})
  }
}
export function updateOptions(options){
  const retired=['Classic Markets: Ash (Half Step)','24/7 Markets Ash']
  for(let i=options.length-1;i>=0;i--){
    const o=options[i]
    if(o.firmId==='upcomers'&&retired.includes(o.plan)){options.splice(i,1);continue}
    correct(o)
  }
  addTiers(options)
}
export const methods=' TradingNInvestment checked selected fields separately on 2026-12-31. See termSources for field names, dates and official sources. A fee check does not confirm the entry price. A totalQuote covers entry and activation together. Retired Upcomers Ash Classic tiers were removed per '+compare+'.'

export function updateProfiles(data){
  function edit(key,source,fields){
    const profile=data[key]
    for(const [k,value] of Object.entries(fields)){
      if((profile.metrics[k]?.checkedAt||profile.checkedAt)>checked)continue
      profile.metrics[k]={value,source,checkedAt:checked}
    }
  }
  function schedule(id,rows){
    const profile=data[id]
    if([profile.checkedAt,profile.metrics.fee?.checkedAt,profile.metrics.activation?.checkedAt].some(d=>d>checked))return
    profile.additionalPrices??={}
    for(const [k,entry,activation] of rows)profile.additionalPrices['$'+k+'K']={billing:'one-time',entry,activation}
  }
  edit('funded-family-one',raw,{fee:'$149 one-time · $50K RAW on TruTik before discounts'})
  edit('funded-family-one',rawRules,{activation:'$0',reset:'$149 per evaluation reset',contracts:'5 minis or 50 micros'})
  edit('the-trading-pit',pit,{fee:'$99 one-time · $50K Prime, USD list price',activation:'$129 list fee. A $0 promotion may apply at checkout.',reset:'$79 · $50K. Remaining challenge days carry over.'})
  schedule('the-trading-pit',[[100,189,129],[150,289,129]])
  if(data['funded-futures-network'].plan==='STEADY')data['funded-futures-network'].plan='STEADY · $50K'
  edit('funded-futures-network',steady,{sizes:'$25K / $50K / $100K / $150K / $250K',fee:'$229 one-time · $50K STEADY before discounts',
    activation:'$0',target:'$3,000 · $50K',maxLoss:'$2,000 · $50K',days:'2 winning days. On $50K each must earn at least $150.',
    consistency:'52% best-day limit during evaluation only',drawdown:'End-of-day trailing. Locks at the starting balance plus $100.'})
  schedule('funded-futures-network',steadyPrices.filter(([k])=>k!==50).map(([k,price])=>[k,price,0]))
  edit('funded-futures-network',steadyRules,{capacity:'Up to 5 active simulated funded accounts',copying:'At most 5 accounts at once across all phases.',data:'No market data fee in Sim Funded. Trading commissions apply.',news:'Evaluation allowed. Funded accounts must be flat with no resting orders from one minute before to one minute after Tier 1 news.'})
  edit('iq-capital',iq,{activation:'Depends on variant. $129 for $50K or $149 for $100K on standard Core. A separate no-activation choice is available.'})
  edit('futureselite',nitro,{account:'Simulated funded stage',days:'No minimum evaluation days on $50K',contracts:'5 contracts in the $50K evaluation',split:'90% to the trader in Nitro Sim Funded',payoutLimits:'$50K purchased from Dec 29, 2026 · $500 minimum, $1,000 cap and $2,100 protected buffer. Earlier accounts retain their original caps.'})
  edit('upcomers',upList,{fee:'$2,499 one-time · $100K at the 80% split. Other splits may change the price.',sizes:'$2K / $5K / $10K / $25K / $50K / $100K / $200K / $300K / $500K / $1M / $1.5M / $2M'})
  edit('ftmo','https://ftmo.com/en/faq/how-does-your-consistency-rule-work/',{consistency:'No consistency rule on the 2-Step Challenge. Minimum trading days still apply.'})
  edit('fxify','https://fxify.com/faqs/all-faqs/two-phase-pro/2-phase-pro-whats-the-max-and-minimum-trading-days-is-there-a-specific-time-window-to-complete-the-profit-targets/',{days:'3 profitable days per phase. Balance and equity must each gain at least 0.5% of the initial balance on the qualifying day by 5 pm EST.'})
  edit('fundednext','https://fundednext.com/blog/fundednext-cfds-stellar-2-step-explained',{consistency:'None for Standard rewards. The on-demand option has a 40% best-day limit.'})
  edit('fundednext','https://help.fundednext.com/en/articles/15586820-does-fundednext-cfds-offer-on-demand-performance-rewards',{payoutLimits:'On-demand only · at least 2% growth. The best day must account for at most 40% of total profit at the request.'})
  edit('fundingpips','https://help.fundingpips.com/hc/en-us/articles/47835196271249-2-Step-Flex',{news:'Deliberate news trading is prohibited. On Master, gains on affected instruments may be removed within 5 minutes of a high-impact event or around a speech. An exception applies to positions opened at least 5 hours earlier.'})
  edit('tradeify','https://help.tradeify.co/en/articles/10468257-what-is-a-simulated-funded-account',{account:'Simulated funded stage. A live transition is subject to review.'})
  edit('blue-guardian-futures','https://blueguardian.com/blogs/what-happens-after-you-pass-a-prop-firm-challenge',{account:'Simulated funded stage. A live transition is subject to review.'})
  for(const id of ['apex-trader-funding','apex-eod','alpha-futures','fundednext','fundednext-one','fundednext-futures']){
    const m=data[id].metrics
    if(!m.account&&m.simStage?.value.includes('simulated'))m.account={...m.simStage}
  }
  for(const id of ['upcomers','upcomers-futures'])edit(id,upFee,{activation:'$0 · Vanguard. Turbo has a separate fee.',account:'Simulated trading with virtual funds'})
  edit('upcomers',vanguard,{maxLoss:'8% trailing. Purchases before Nov 2, 2026 retain the 7% limit.',
    days:'5 profitable days of at least 0.5% per cycle. Purchases before Oct 26, 2026 require 6 days.',
    split:'Up to 100% depending on checkout selection',leverage:'Up to 1:125 on forex',
    payout:'On demand after 1% profit, qualifying days and the 20% best-day condition.'})
  edit('upcomers-futures',vf,{maxLoss:'4% on $25K–$100K, 3.5% on $150K and 3% on $200K–$500K.',
    dailyLoss:'None on $25K, 2.5% on $50K and $100K, 2% on $150K and larger.',
    payout:'6% segment profit, 20% best-day limit and all positions closed. $50 minimum before split.'})
  edit('upcomers-futures',futures,{news:'Allowed',holding:'No overnight or weekend positions. Daily close at 4:50 pm ET.'})
  edit('e8-futures',e8,{activation:'$0',fee:'$170 one-time · $50K Signature list price before coupons'})
  schedule('e8-futures',[[25,120,0],[100,280,0],[150,450,0]])
  edit('e8-futures',sig,{payout:'At least 5 profitable days of 0.3% between payouts. The first request is exempt from the day count.'})
  edit('fxify-direct',ft,{activation:'$0 · no separate activation fee',reset:'No reset. A hard breach requires a new purchase.'})
  for(const id of ['pipfarm','aquafunded','aquafunded-futures','sfx-funded','sfx-flex','ofp-funding','moneta-funded','funded-trader-markets']){
    const source=simulation[{'aquafunded-futures':'aquafunded','sfx-flex':'sfx-funded'}[id]||id]
    if(!data[id].metrics.account)edit(id,source,{account:'Simulated trading with virtual funds'})
  }
}
