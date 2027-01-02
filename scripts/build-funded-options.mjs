// Offline import. Arguments are a folder with the 3 credited bulk downloads and
// the current scanner's programs.json. Regenerate the demo after this step.
import fs from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
import {optionCoverage} from './funded-option-coverage.mjs'
import {updateOptions,checked as evidenceDate,methods} from './funded-evidence.mjs'
const base = fileURLToPath(new URL('../', import.meta.url))
const [input, profiles] = process.argv.slice(2)
assert(input && profiles, 'Pass the download folder and the scanner programs.json')
const read = file => fs.readFileSync(file,'utf8').replace(/^\uFEFF/,'')
const mint = JSON.parse(read(join(input,'mint.json')))
const center = JSON.parse(read(join(input,'pfc.json')))
const tni = JSON.parse(read(profiles)).programs
assert.equal(mint.license.name,'CC BY 4.0')
assert.equal(center.count,center.plans.length)
assert.equal(tni.length,JSON.parse(read(join(base,'src/components/trading/funded-programs.json'))).length)
const inputDate = mint.generatedOn
const download = '/trading/brokerage/funded-accounts/account-options.json'
const license = 'https://creativecommons.org/licenses/by/4.0/'
const providers = {
  mint:{name:'PropFirmMint (propfirmmint.com)',url:'https://propfirmmint.com/open-data',file:'https://propfirmmint.com/data/prop-firm-plans.json',license},
  vs:{name:'PropFirmVS',url:'https://propfirmvs.com/data',file:'https://propfirmvs.com/data/prop-firm-rules.csv',license},
  center:{name:'Prop Firm Center',url:'https://propfirmcenter.com/data',file:'https://propfirmcenter.com/data/plans.json',license:center.licence},
  tni:{name:'TradingNInvestment',url:'https://tradingninvestment.com/trading/brokerage/funded-accounts/'}
}
function csv(text){
  const out=[], cells=[]
  let quoted=false, field=''
  for(let i=0;i<=text.length;i++){
    const char=text[i]??'\n'
    if(char==='"'){
      if(quoted&&text[i+1]==='"'){field+='"';i++}
      else quoted=!quoted
    }else if(!quoted&&[',','\n'].includes(char)){
      cells.push(field);field=''
      if(char==='\n'&&cells.length>1)out.push(cells.splice(0))
    }else if(char!=='\r')field+=char
  }
  assert(!quoted)
  const keys=out.shift()
  return out.map(row=>{
    assert.equal(row.length,keys.length)
    return Object.fromEntries(row.map((v,i)=>[keys[i],v]))
  })
}
const vs=csv(read(join(input,'pvs.csv')))
const slug=x=>x.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')
const clean=x=>slug(x).replaceAll('-','')
const unique=a=>[...new Set(a)]
const firms=new Map(tni.filter(x=>x.programId===x.firmId).map(x=>[x.firmId,x.name]))
const aliases={"phidias-prop-firm":"phidias-propfirm","daytraders-com":"day-traders","alpha-capital":"alpha-capital-group","fundingtraders":"funding-traders","atmos-funded":"atmosfunded","wall-street-funded":"wsfunded","breakout-prop":"breakout","blueberry-futures":"blueberry-funded","goat-funded-futures":"goat-funded-trader","e8-perpetuals":"e8-markets"}
const byName=new Map()
for(const x of mint.plans){
  const id=aliases[x.firm_slug]||x.firm_slug
  for(const n of [id,x.firm_slug,x.firm,firms.get(id)].filter(Boolean))byName.set(clean(n),id)
}
for(const [id,name] of firms)for(const n of [id,name])byName.set(clean(n),id)
const brand=name=>byName.get(clean(name.replace(/^(FundedNext|The5ers|The Trading Pit|FTMO|E8|Finotive|AquaFunded|Blue Guardian) Futures$/i,'$1').replace(/^Tradeify FX$/i,'Tradeify')))||slug(name)
const paths={'1':'1-step','2':'2-step','3':'3-step','4':'4-step','0':'Direct / instant'}
function model(name){
  if(/\b(instant|direct (?:to )?funded|direct funding|straight to funded|no (?:challenge|evaluation))\b/i.test(name))return paths[0]
  const n=name.match(/\b(1|2|3|4|one|two|three|four)[ -]?(?:steps?|phases?|stages?)\b/i)?.[1].toLowerCase()
  return n?paths[n]||paths[['','one','two','three','four'].indexOf(n)]:null
}
const pct=x=>x==null?null:x+'%'
const usd=x=>x?'$'+Number(x).toLocaleString('en-US'):null
const num=x=>x==null||x===''?null:Number(x)
const bad=/\b(legacy|demo|practice|archived|retired|discontinued|free trial|closed to new)\b/i
const validDate=d=>/^\d{4}-\d{2}-\d{2}$/.test(d)&&new Date(d).toISOString().slice(0,10)===d&&d<=inputDate
function valid(o){
  return o.price>0&&Number.isFinite(o.price)&&o.size>0&&Number.isFinite(o.size)&&
    ['USD','EUR','GBP','USDT'].includes(o.currency)&&['monthly','one-time'].includes(o.billing)&&
    validDate(o.date)&&!bad.test(o.plan)&&o.source.startsWith('https://')&&
    [o.activation,o.reset].every(x=>x===null||Number.isFinite(x)&&x>=0)
}
function variant(r){
  if(r.firm_slug==='apex-trader-funding'&&r.plan_id.includes('rithmic-wealthcharts'))return 'Rithmic / WealthCharts'
  if(r.firm_slug==='apex-trader-funding'&&r.plan_id.includes('tradovate'))return 'Tradovate'
  if(r.firm_slug==='alpha-capital'&&r.program==='Alpha Pro')return r.max_drawdown+' drawdown'
  if(r.firm_slug==='the-concept-trading'&&r.program==='Instant Funded')return r.plan_id.replace(/^the-concept-trading-instant-|-?\d+$/g,'').replaceAll('-',' ')
  if(r.firm_slug==='moneta-funded'){
    if(r.program==='Instant Funding')return r.consistency+' consistency · '+r.profit_split+' split'
    if(r.program==='2-Step')return r.max_drawdown+' drawdown'
    if(r.program==='Sprint')return r.plan_id.match(/-(\d+h)-/)?.[1]||null
  }
  return null
}
const options=[]
const seen=new Set(), exclusions={}
function insert(o){
  const key=[o.firmId,clean(o.plan),o.variant,o.size,o.currency,o.billing].join(':')
  if(!valid(o)||seen.has(key))return false
  seen.add(key)
  options.push({...o,firm:firms.get(o.firmId)||o.firm,profile:firms.has(o.firmId),checks:[]})
  return true
}
for(const x of mint.plans){
  const duplicate=x.program==='E8 Classic (Perpetuals)'&&mint.plans.some(y=>y.firm_slug==='e8-perpetuals'&&y.account_size===x.account_size&&y.currency===x.currency&&y.price===x.price&&y.daily_loss==='2%')
  const unavailable=x.firm_slug==='tradeify'&&x.account_size===300000&&x.program!=='Select 40% consistency'&&x.checked_on<='2026-12-30'
  const omit=unavailable?'unconfirmedVariant':duplicate?'duplicate':bad.test(x.program)?'legacyOrPractice':x.plan_id.includes('pending')?'pending':!(x.price>0&&x.account_size>0)?'noFeeOrSize':null
  const id=aliases[x.firm_slug]||x.firm_slug
  const offer={id:x.plan_id,firmId:id,firm:x.firm,plan:x.program,variant:variant(x),size:x.account_size,
    currency:x.currency,price:x.price,billing:x.billing,activation:x.activation_fee,reset:x.reset_fee,
    target:x.profit_target,daily:x.daily_loss,drawdown:x.max_drawdown,method:x.drawdown_type,days:x.min_days,
    consistency:x.consistency,split:x.profit_split,payout:x.payout,platform:x.platform,markets:x.markets,
    us:x.us_traders,model:model(x.program),source:x.source_url,date:x.checked_on,provider:'mint'}
  const reason=omit||(!valid(offer)?'otherIncomplete':!insert(offer)?'duplicate':null)
  if(reason)exclusions[reason]=(exclusions[reason]||0)+1
}
const key=o=>[o.firmId,clean(o.plan),o.size,o.currency].join(':')
const candidates=[]
for(const r of vs){
  if(r.currency!=='USD')continue // avoid matching a converted USD figure against a native quote
  const firmId=brand(r.firm)
  const o={id:'vs-'+slug([r.firm,r.market,r.program,r.account_size_usd].join('-')),firmId,firm:r.firm,plan:r.program,
    size:num(r.account_size_usd),currency:r.currency,price:num(r.eval_price_usd),billing:r.eval_billing.replace('_','-'),
    activation:num(r.activation_fee_usd),reset:num(r.reset_fee_usd),model:paths[r.challenge_steps]||model(r.program),
    markets:r.market,source:r.firm_page,date:r.last_verified,provider:'vs',split:null,
    funding:['simulated','live','mixed'].includes(r.funded_account_type)?r.funded_account_type:null,
    target:usd(r.profit_target_usd),drawdown:usd(r.max_drawdown_usd),method:r.drawdown_type,
    daily:usd(r.daily_loss_limit_usd),consistency:r.consistency_percent?r.consistency_percent+'%':null,platform:r.data_provider}
  if(valid(o))candidates.push(o)
}
for(const r of center.plans){
  const firmId=brand(r.firm_name)
  const o={id:'pc-'+slug([r.firm_slug,r.market,r.plan,r.account_size].join('-')),firmId,firm:r.firm_name,plan:r.plan,
    size:r.account_size,currency:r.currency,price:r.price,billing:r.billing,activation:r.activation_fee??null,
    reset:null,model:model(r.steps||r.plan),markets:r.market,source:providers.center.url,date:center.updated,provider:'center',
    target:pct(r.profit_target_pct),drawdown:pct(r.max_loss_pct),method:r.max_loss_type,daily:r.daily_loss,split:pct(r.profit_split_pct)}
  if(valid(o))candidates.push(o)
}
// Limit new rows from secondary directories to explicitly disjoint product families.
const supplements={
  vs:['FundedNext Futures','RZR Funded','Ylos Trading','TradeFundrr','Apteros Trading','Drift Fund','EmergeProfit','Falcon Funded','FX2 Funding','Noctorial','Phoenix Perpetuals','PropXP','TakeCap FT','TenTrade','TraderFunder'],
  center:['nordic-funder','tradeify-fx']
}
for(const o of candidates){
  if(supplements[o.provider].includes(o.provider==='vs'?o.firm:o.firmId==='tradeify'&&o.markets==='forex'?'tradeify-fx':o.firmId)
    ||o.provider==='vs'&&o.firm==='FundedNext'&&o.plan==='Stellar Instant')insert(o)
}
function check(o,c){
  if(o.provider===c.provider||o.checks.some(x=>x.provider===c.provider))return
  const different=o.price!==c.price||c.currency!==o.currency||c.billing&&o.billing!==c.billing||o.activation!=null&&c.activation!=null&&o.activation!==c.activation
  o.checks.push({provider:c.provider,date:c.date,source:c.source,price:c.price,currency:c.currency,billing:c.billing,activation:c.activation,match:!different})
  if(!different&&!o.model&&c.model)o.model=c.model
  if(!different&&!o.funding&&c.funding)o.funding=c.funding
}
// Require the same brand, named product, market, tier and currency, with no variant ambiguity.
const buckets=Object.groupBy(candidates,key)
const primary=Object.groupBy(options,key)
for(const o of options){
  if(o.variant||primary[key(o)].length!==1)continue
  const other=(buckets[key(o)]||[]).filter(c=>o.markets?.split('|').includes(c.markets))
  for(const group of Object.values(Object.groupBy(other,c=>c.provider)))if(group.length===1)check(o,group[0])
}
// Only pair a TNI tier with a deliberately mapped product. A price coincidence
// alone must never turn into corroboration. Preserve variant choices.
const mapped={
  topstep:'Trading Combine — Standard','apex-trader-funding':'Intraday Standard',
  'my-funded-futures':'Rapid',tradeify:'Select 40% consistency','take-profit-trader':'EOD',
  earn2trade:'Gauntlet Mini',tradeday:'Fast Pass EOD','alpha-futures':'Standard','lucid-trading':'LucidFlex',
  bulenox:'Momentum — Intraday','oneup-trader':'Standard 1-Step','blusky-trading':'Orbit',
  'top-one-futures':'Elite ACCESS','purdia-capital':'Pro Evaluation','legends-trading':'Apprentice',
  'the-trading-pit':'Futures Prime',the5ers:'High Stakes (New)',fundednext:'Stellar 2-Step','apex-eod':'EOD Standard',
  'e8-markets':'E8 One (Classic Markets)','funded-trading-plus':'2-Step Classic',funderpro:'Classic (2-Phase)',
  'maven-trading':'Standard 2-Step','blue-guardian':'2-Step Std','audacity-capital':'Ability Challenge',
  fintokei:'ProTrader','lux-trading-firm':'1-Step Evaluation',aquafunded:'Two Step Standard',
  'for-traders':'Forex Classic','funding-traders':'2-Step Pro10','ment-funding':'Forex','qt-funded':'QT TWO',
  'ftmo-futures':'FTMO Futures Growth','fundednext-futures':'Rapid Pro','traders-launch':'Futures 80% split',
  'the5ers-futures':'Futures DayTrade','blueberry-futures':'Ascent','blueberry-accelerated':'Accelerated',
  'blue-guardian-futures':'Elite (Futures)','tradeify-fx':'Classic 2-Step','crypto-fund-trader':'2-Phase',
  breakout:'1-Step Classic','elite-trader-funding-one':'1-Step','elite-trader-funding-static':'Static',
  'elite-trader-funding-direct':'Direct to Funded',bitfunded:'Two Steps Evaluation',velotrade:'CLASSIC 2-Step',
  onefunded:'Core Challenge','sfx-funded':'2-Step Pro','sfx-flex':'2-Step Flex',
  'funded-trader-markets':'2-Step Plus','bitfunded-single':'One Step Evaluation','fundednext-one':'Stellar 1-Step',
  'cti-one':'1-Step Challenge','fundednext-instant':'Stellar Instant'
}
const extra={
  'tradefundrr':'Growth Plus','funderpro-futures':'Beginner Challenge','fxify-futures':'Futureify Flex',
  'fxify-direct':'Futureify Direct','brightfunded-futures':'BrightCore','phidias-propfirm':'Premium subscription',
  'leeloo-trading':'Turbo','uprofit':'ONE','instant-funding':'One-Phase Lite'
}
for(const t of tni){
  if(t.newPurchases===false)continue
  for(const q of t.tierQuotes){
    const parsed=q.size.match(/^\$([\d.]+)(K|M)$/)
    if(!parsed)continue
    const size=Number(parsed[1])*(parsed[2]==='K'?1000:1000000)
    const costs=t.attemptCosts.filter(c=>c.size===q.size)
    for(const cost of costs.length?costs:[null]){
      const plan=cost?.alternate&&t.programId==='topstep'?'Trading Combine — No Activation Fee':mapped[t.programId]
      const fee=cost?.fee??Number(q.quote.replaceAll(',','').match(/^[€£$]([\d.]+)/)?.[1])
      const billing=cost?(cost.monthly?'monthly':'one-time'):/one-time/.test(q.quote)?'one-time':/\/month/.test(q.quote)?'monthly':null
      const c={provider:'tni',price:fee,source:q.source,date:q.checkedAt,activation:cost?.activation??null,billing,
        currency:q.quote.startsWith('€')?'EUR':q.quote.startsWith('£')?'GBP':'USD',model:model(t.terms.evaluation?.value||'')}
      if(!fee||!validDate(c.date)||!c.source?.startsWith('https://'))continue
      if(plan){
        const match=options.filter(o=>o.firmId===t.firmId&&o.size===size&&o.plan===plan&&
          (!o.variant||t.programId==='apex-trader-funding'&&o.variant==='Tradovate'))
        if(match.length===1)check(match[0],c)
      }else if(extra[t.programId]&&billing){
        insert({...c,id:'tni-'+t.programId+'-'+size,firmId:t.firmId,firm:t.name,plan:extra[t.programId],size,
          reset:cost?.resetFee??null,markets:t.market==='Forex/CFD'?'forex':t.market.toLowerCase()})
      }
    }
  }
}
// Direct firm pricing tables checked 2026-12-30. Keep the source date fixed
// until the schedule is reviewed again. A newer directory quote remains
// visible as evidence. It cannot by itself supersede a first-party price.
const checked='2026-12-30'
const priceTable=(firmId,markets,source,plan,tiers,terms={})=>{
  for(const [k,price,reset] of tiers){
    const size=k*1000
    const existing=options.find(o=>o.firmId===firmId&&o.plan===plan&&o.size===size)
    const data={provider:'tni',source,date:checked,markets,plan,model:model(plan),currency:'USD',
      billing:'one-time',size,price,activation:null,reset:reset??null,...terms}
    if(existing){
      if(existing.provider==='tni'&&existing.date>checked)continue
      const previous={...existing}
      Object.assign(existing,data)
      existing.checks=[]
      for(const evidence of [previous,...previous.checks])check(existing,evidence)
      // The firm's price table governs this tier. Keep differing quotes as evidence.
      existing.reviewed=true
    }else insert({...data,id:'tni-'+firmId+'-'+slug(plan)+'-'+size,firmId,firm:firms.get(firmId)})
  }
}
const top='https://help.topstep.com/en/articles/14289835-topstep-pricing-and-payment-questions'
const dll='https://help.topstep.com/en/articles/10490293-daily-loss-limit-in-the-trading-combine-and-express-funded-account'
for(const [k,standard,noFee,discount] of [[50,49,95,10],[100,99,149,20],[150,199,229,30]]){
  for(const [label,entry,activation] of [['Standard',standard,149],['No Activation Fee',noFee,0]]){
    const terms={activation,billing:'monthly',model:paths[1],funding:'simulated',stageSource:'https://help.topstep.com/en/articles/8284215-express-funded-account-parameters'}
    priceTable('topstep','futures',top,'Trading Combine — '+label,[[k,entry,entry]],terms)
    priceTable('topstep','futures',top,'Trading Combine — '+label+' + DLL',[[k,entry-(activation===0?discount:0)]],
      {...terms,ruleSource:dll,note:'Daily loss limit selected at checkout.'+(activation===0?' Monthly price includes the daily limit discount.':'')})
  }
}
const labs='https://help.topstep.com/en/articles/15520357-topstep-labs'
priceTable('topstep','futures',labs,'Labs - Static Trading Combine',[[25,75],[50,149],[100,199],[150,279]],{activation:0,model:paths[1]})
for(const [k,entry,target,drawdown] of [[5,79,600,300],[10,159,1200,600],[20,267,2000,1000],[25,399,3000,1500],[50,799,6000,3000]]){
  priceTable('topstep','futures',labs,'Labs - Best Trading Combine',[[k,entry]],{
    activation:0,model:paths[1],target:usd(target),drawdown:usd(drawdown),method:'Static',daily:'None',days:'None',
    consistency:'None',funding:'simulated',split:'80%',payout:'Requests start at $125. Lifetime cap $50,000.',
    note:'Limited release. Check availability. The evaluation expires after 90 days. No resets or live account path.'})
}
priceTable('topstep','futures',labs,'Labs - Freedom Trading Combine',[[250,499]],{activation:0,model:paths[1]})
for(const [kind,entry] of [['EOD',119],['Static',149]]){
  priceTable('topstep','futures',labs,'Labs - Daily Payouts+ ('+kind+')',[[50,entry]],{activation:0,model:paths[1],note:'Limited release. Confirm availability before purchase.'})
}
const trade='https://help.tradeify.co/en/articles/14369021-tradeify-pricing-reference'
for(const [plan,tiers] of [
  ['Growth Gauntlet',[[10,32],[25,62],[50,95],[100,170],[150,269]]],
  ['Select 30% consistency',[[25,99,69],[50,145,105],[100,229,164],[150,319,225]]],
  ['Select 40% consistency',[[25,109,75],[50,174,119],[100,265,169],[150,369,239],[300,570]]],
  ['Select 50% consistency',[[25,135,90],[50,216,152],[100,329,230],[150,459,319]]],
  ['Lightning',[[25,345],[50,492],[100,660],[150,796]]]
])priceTable('tradeify','futures',trade,plan,tiers,{activation:0,model:plan==='Lightning'?paths[0]:paths[1],funding:'simulated'})
const fx='https://help.tradeifyfx.co/en/articles/16975771-account-sizes-and-pricing'
for(const [plan,tiers,terms] of [
  ['Daily 1-Step',[[10,89],[25,149],[50,249],[100,429]],{drawdown:'4%',target:'10%',consistency:'50% during evaluation'}],
  ['2-Step Lite',[[10,40],[25,132],[50,215],[100,332]],{drawdown:'4%',target:'8% then 5%',consistency:'50% in each phase'}],
  ['Classic 2-Step',[[5,55],[10,109],[25,249],[50,499],[100,915]],{daily:'3%',drawdown:'10%',target:'5% then 10%',consistency:'None'}],
  ['Direct Instant',[[5,85],[10,119],[25,299],[50,579],[100,999]],{daily:'3%',drawdown:'6%',target:'No evaluation',consistency:'20%'}]
])priceTable('tradeify','forex',fx,plan,tiers,{activation:0,method:plan==='Direct Instant'?'Trailing':'Static',ruleSource:'https://help.tradeifyfx.co/en/articles/16974016-choosing-your-plan',...terms})
for(const [k,list,reset,target,limit,first,repeat,firstDLL,repeatDLL,resetDLL] of [
  [25,125.99,72.99,1500,1000,64.99,74.99,44.99,54.99,52.99],
  [50,299.99,172.99,3000,2000,149.99,174.99,109.99,134.99,132.99],
  [100,483.99,287.99,5000,2500,249.99,289.99,199.99,239.99,237.99]
]){
  const source='https://helpfutures.fundednext.com/en/articles/18568699-fundednext-futures-rapid-pro'
  priceTable('fundednext','futures',source,'Rapid Pro',[[k,list,reset]],{model:paths[1],target:usd(target),
    drawdown:usd(limit),activation:0,daily:'Without daily loss limit add-on',consistency:'40% at funded stage',split:'90%',note:'List fee. First purchase '+usd(first)+' and repeat purchase '+usd(repeat)+' at published discounts.'})
  priceTable('fundednext','futures',source,'Rapid Pro + daily loss limit',[[k,firstDLL,resetDLL]],{model:paths[1],target:usd(target),
    drawdown:usd(limit),consistency:'40% at funded stage',split:'90%',note:'First purchase with add-on. Published repeat price '+usd(repeatDLL)+'.',promotional:true})
}
const dna='https://dnafunded.com/wp-content/uploads/2026/03/DNA-Funded-Ltd-Rules-and-Conditions-V.2.pdf#page=2'
priceTable('dna-funded','forex',dna,'1 Phase',[[5,59],[10,89],[25,179],[50,319],[100,619],[200,1209]],{note:'Access fee in the March 2026 schedule, before add-ons. Confirm current availability.'})
priceTable('dna-funded','forex',dna,'2 Phase',[[5,49],[10,79],[25,159],[50,289],[100,549],[200,1079]],{note:'Access fee in the March 2026 schedule, before add-ons. Confirm current availability.'})
for(const [k,fee,target,limit,daily] of [[25,99,1500,1000,200],[100,199,6000,3000,500],[250,299,15000,7500,1250]]){
  priceTable('trader2b','stocks','https://trader2b.com/get-funded/compare-plans/','Toro'+k,[[k,fee]],{
    model:paths[1],billing:'monthly',activation:0,target:usd(target),daily:usd(daily),drawdown:usd(limit),note:'Buying power. Monthly list price before multi-month promotions.'})
}
priceTable('fundedfirm','forex','https://www.fundedfirm.com/two-step-challenge','2-Step Challenge',
 [[5,39],[10,84],[15,109],[25,169],[50,269],[100,525]],{daily:'5%',target:'8% then 5%',drawdown:'10%'})
priceTable('fundedfirm','forex','https://www.fundedfirm.com/one-step-challenge','1-Step Challenge',
 [[5,49],[10,89],[15,119],[25,199],[50,299],[100,549]],{daily:'3%',target:'10%',drawdown:'6%',note:'Displayed price including any current discounts.'})
for(const o of options){
  o.status=o.reviewed&&o.checks.some(c=>!c.match)?'profile':o.checks.some(c=>!c.match)?'conflict':o.checks.length?'matched':o.provider==='tni'?'profile':'listed'
  if(o.status==='conflict'){o.funding=null;continue}
  if(!o.funding&&/\b(?:sim(?:ulated)? funded|simulated account)\b/i.test(o.plan))o.funding='simulated'
  // No imputation of missing post-pass fees, even where another directory supplies zero.
  if(!o.model&&o.target&&/^\$?\d/.test(o.target))o.model='Target listed'
}
updateOptions(options)
const order=new Map([...firms.keys()].map((id,i)=>[id,i]))
options.sort((a,b)=>(order.get(a.firmId)??999)-(order.get(b.firmId)??999)||a.firm.localeCompare(b.firm,'en')||a.size-b.size||a.plan.localeCompare(b.plan,'en')||a.id.localeCompare(b.id,'en'))
assert.equal(unique(options.map(x=>x.id)).length,options.length)
const coverage=optionCoverage(options)
const count=f=>options.filter(f).length
const summary={asOf:inputDate>evidenceDate?inputDate:evidenceDate,directorySnapshot:inputDate,url:download,providers,firmCount:coverage.length,optionCount:options.length,
  profiled:coverage.filter(x=>x.profile).length,profileTotal:firms.size,
  matched:count(x=>x.status==='matched'),disputed:count(x=>x.status==='conflict'),unknownActivation:count(x=>x.activation===null),
  profilesMatched:count(x=>x.status==='matched'&&(x.provider==='tni'||x.checks.some(c=>c.provider==='tni'))),
  direct:count(x=>x.provider==='tni'||x.checks.some(c=>c.provider==='tni'&&c.match)&&x.status!=='conflict'),
  sourceCounts:Object.fromEntries(Object.keys(providers).map(p=>[p,count(o=>o.provider===p)])),
  importAudit:{rawMint:mint.plans.length,rawVS:vs.length,rawCenter:center.count,excludedMint:exclusions},firms:coverage,
  profileOnly:[...firms].filter(([id])=>!coverage.some(c=>c.id===id)).map(([id,name])=>({id,name})),
  otherModels:[
    {id:'axi-select',date:checked,source:'https://www.axi.com/int/funded-trader-program',text:'Broker allocation. The first stage requires $500 of personal equity. This is not a participation fee.'},
    {id:'the-futures-desk',date:checked,source:'https://members.thefuturesdesk.com/static-plans-framer',text:'Static Mini, Core and Pro list $1,000, $2,000 and $3,000 maximum loss amounts. These are risk limits, not starting balances.'},
    {id:'darwinex-zero',date:checked,source:'https://www.darwinexzero.com/docs/en/how-much-does-it-cost',text:'Monthly subscriptions. Futures cost €50 in Europe and the UK or $56 elsewhere. CFDs, cash instruments and crypto CFDs cost €45 or $50 by region.'},
    {id:'hantec-trader',date:checked,source:'https://rzrfunded.com/why-we-are-rebranding/',text:'Hantec Trader rebranded as RZR Funded. Search for RZR Funded to find current options.'},
    {id:'atfunded',date:checked,source:'https://atfunded.com/',text:'The firm announced a pause in operations. The guide is historical.'}
  ]}
const report={...summary,
  methodology:'TradingNInvestment grouped related brands, removed pending, incomplete and legacy listings, distinguished variants, and linked named tiers to price evidence. Size is nominal. Currency is the fee currency. Entries are per plan, size, billing cycle and configuration. A match compares entry fees and any shared activation fees for the same tier. It does not verify every rule, checkout, or payout. Dates refer to source snapshots. Null or omitted means unknown.',
  options}
report.methodology+=methods
for(const [path,data] of [['public'+download,report],['src/components/trading/funded-option-index.json',summary]]){
  const file=join(base,path)
  fs.mkdirSync(dirname(file),{recursive:true})
  fs.writeFileSync(file,JSON.stringify(data)+'\n')
}
console.log({...summary,providers:undefined,firms:undefined,profileOnly:undefined,otherModels:undefined})
console.log('Profile-only firms:',[...firms.keys()].filter(id=>!coverage.some(c=>c.id===id)).join(', '))
