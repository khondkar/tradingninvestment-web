import catalog from './funded-option-index.json'
import { dateLabel } from './fundedDirectory'
import type { fundedData } from './fundedAnswers'
import { usd } from './fundedDecisions'
import { reviewMethod } from './reviewEvidence'
import { dates, reviewLinks, scannerVerification, sourceLinks } from './verificationData'

type Feed=ReturnType<typeof fundedData>
type Section=typeof scannerVerification.sections[number]
type Link=Section['sources'][number]
const n=(v:number)=>v.toLocaleString('en-US')
const qty=(v:number,label:string)=>n(v)+' '+label+(v===1?'':label.endsWith('match')?'es':'s')
const unique=(links:Link[])=>[...new Map(links.map(l=>[l.url,l])).values()]
const names=(values:(string|null|undefined)[])=>[...new Set(values.filter(Boolean))].join(' · ')
const priceFields=['fee','billing','activation','activationOption','reset','refund','data']
const withdrawalFields=[['split','Profit share'],['payout','Withdrawal eligibility'],['payoutLimits','Limits and buffers']] as const
const coreFields:Record<string,string>={fee:'numeric entry fee',target:'profit target',maxLoss:'maximum loss',drawdown:'drawdown method',split:'profit share',payout:'withdrawal terms',failure:'account failure rule'}

// Derive each guide from the same filtered records shipped in its programs.json.
// A provider-wide date or count is not evidence for an unmatched firm.
export function firmVerification(data:Feed){
  const {programs:plans,trackedPayouts:wallet,customerReviews:reviews,deals}=data
  const {firmId,name}=plans.find(p=>p.firmId===p.programId)!
  const base=data.directory+firmId+'/'
  const terms=plans.flatMap(p=>Object.entries(p.terms).flatMap(([field,t])=>t?[{...t,field}]:[]))
  const rules=plans.flatMap(p=>p.consequences)
  const documents=new Set([...terms,...rules].map(v=>v.source))
  const prices=terms.filter(t=>priceFields.includes(t.field))
  const payoutRules=plans.map(p=>({
    programId:p.programId,plan:p.plan,items:withdrawalFields.flatMap(([field,label])=>{
      const term=p.terms[field]
      return term?[{field,label,...term}]:[]
    })
  }))
  const withdrawals=payoutRules.flatMap(p=>p.items)
  const rulePublishers=names(withdrawals.map(t=>t.sourceName))
  const costs=plans.flatMap(p=>p.attemptCosts.map(cost=>({cost,plan:p.plan})))
  const example=costs.find(c=>c.cost.size==='$50K'&&!c.cost.alternate)??costs[0]
  const options=catalog.firms.find(c=>c.id===firmId)
  const other=catalog.otherModels.find(c=>c.id===firmId)
  const {records,recentWindows}=wallet
  const linked=plans.filter(p=>p.payoutRecordId)
  const windows=[...recentWindows.map(w=>({period:w.period,source:w.source,asOf:w.asOf,count:w.records.filter(r=>r.totals).length})),
    {period:'all',source:wallet.source,asOf:wallet.asOf,count:records.length}]
  const reviewSources=reviews.records.flatMap(r=>r.sources).filter(r=>r.source)
  const reviewScores=reviews.records.filter(r=>r.score!==null)
  const {offers}=deals
  const dealPublishers=names(offers.flatMap(o=>[o.officialSourceName,o.listingSourceName]))
  const catalogPublishers=names(options?.providers.map(key=>key==='tni'?name+' via TNI':catalog.providers[key as keyof typeof catalog.providers].name.split(' (')[0])??[])
  const offerCounts={verified:0,expired:0,recheck:0,unverified:0}
  for(const o of offers){
    if(o.status==='Verified')offerCounts.verified++
    else if(o.status==='Expired')offerCounts.expired++
    else if(o.status==='Previously verified')offerCounts.recheck++
    else offerCounts.unverified++
  }
  const planLinks=plans.map(p=>({label:p.plan,url:base+'#program-'+p.programId}))
  const methods:Omit<Section,'url'>[]=[
    {
      id:'terms',title:'Plans and rules',question:'Which '+name+' rules have sources?',
      coverage:qty(terms.length,'term')+' · '+qty(rules.length,'outcome'),
      dates:dates([...terms,...rules].map(t=>t.checkedAt)),sourceLabel:names([...terms,...rules].map(t=>t.sourceName)),
      method:[
        'We checked '+qty(documents.size,'source URL')+' for '+qty(plans.length,'plan')+'. Each term records one fact and its check date. Each rule outcome records the stage, the trigger and the consequence. The source list groups repeated links.',
        ...plans.map(p=>p.plan+' — '+(p.coreTerms?'All seven core items documented.':'Missing from the seven core checks — '+p.coreGaps.map(f=>coreFields[f]).join(', ')+'.')+(p.newPurchases===false?' This entry is historical.':'')),
        'The seven checks cover the entry fee, profit target, maximum loss, drawdown method, profit share, withdrawal terms and at least one account failure rule. Some items may not apply, such as a target for an instant account. A gap does not establish permission to trade.',
        'A hard breach can end an account. A soft breach can trigger a warning or strike. A pause can stop trading temporarily, and a payout restriction can delay withdrawals. Check the rule for the correct stage. Passing can lead to a simulated account.',
        'When the units match, we divide the first profit target by the initial loss allowance. A 1.5× ratio means the required gain is 1.5 times the initial allowance. It says nothing about the chance of passing. Daily and trailing limits can bind earlier.',
        '“Check again” flags an entry, activation, drawdown, maximum loss or withdrawal term last checked at least 30 days ago. The flag alone does not show that a rule changed.'
      ],
      sources:[{label:name+' documents and dates',url:base+'#fa-references'},...planLinks]
    },
    {
      id:'prices',title:'Fees and costs',question:'How do we calculate the cost of another attempt?',
      coverage:costs.length?qty(costs.length,'cost scenario'):prices.length?'Partial fee data':'No fee evidence',
      dates:dates(prices.map(t=>t.checkedAt)),sourceLabel:names(prices.map(t=>t.sourceName))||'No cited fee schedule',
      method:[
        'For comparable USD evaluations, multiply the entry price by the number of purchases and add one activation fee after the final pass. One purchase includes one subscription payment for monthly plans. A missing charge stays unknown.',
        ...(example?[`${example.plan} · ${example.cost.size}${example.cost.alternate?' · alternative payment option':''}. Two purchases at ${usd(example.cost.fee)} plus ${usd(example.cost.activation)} for activation come to ${usd(example.cost.totals[1])}.`]:
          ['No comparable USD example is available for this firm. We need an eligible evaluation, a price for the selected size, a billing cycle and a known upfront activation charge.']),
        'Compare the same plan, tier and billing cycle. Additional renewals, resets, optional data, taxes, discounts and later deductions are outside the standard total. A quoted tier price cannot establish another tier’s rules.'
      ],
      sources:unique(prices.map(t=>({label:t.sourceName+' · '+data.fields[t.field],url:t.source})))
    },
    {
      id:'payout-rules',title:'Payout rules',question:'Who sets the withdrawal rules for each plan?',
      coverage:withdrawals.length?qty(withdrawals.length,'cited term'):'No cited terms',
      dates:dates(withdrawals.map(t=>t.checkedAt)),sourceLabel:rulePublishers||'No published terms on file',
      method:withdrawals.length?[
        'The terms below come from the published rules of '+rulePublishers+'. The dates and links apply to the individual terms. Eligibility, profit share and request limits can differ by plan and trading stage.',
        'A profit share applies only to eligible amounts. Check the agreement for your account and purchase date. Payment history cannot establish the withdrawal terms.'
      ]:['We have no cited profit share, withdrawal schedule or request limit for '+name+'. Check the agreement for the specific plan. Payment history cannot establish those terms.'],
      sources:unique(withdrawals.map(t=>({label:t.sourceName+' · '+t.label,url:t.source})))
    },
    {
      id:'payouts',title:'Tracked transfers',question:'Where do the payout figures come from?',
      coverage:records.length?qty(records.length,'wallet listing')+' · '+qty(linked.length,'linked plan'):'No matching listing',
      dates:dates(windows.map(w=>w.asOf)),sourceLabel:records.length?'Payout Junction':'Payout Junction · coverage check',
      method:[
        'We use Payout Junction’s published USD totals and transfer counts. The provider identifies wallets associated with a firm and checks settled transactions on public blockchains using the transaction hash, token contract, amount and time. TNI matches its listings to the appropriate brand or business line.',
        ...records.map(r=>r.brand+' · '+r.methods.join(' and ')+' · '+qty(r.transactions,'transfer')+' totaling '+usd(r.totalUSD)+' over the provider’s tracking history. Linked to '+plans.filter(p=>p.payoutRecordId===r.id).map(p=>p.plan).join(' and ')+'.'+(r.programIds.length>1?' These plans share one listing. Count it once.':'')),
        ...(!records.length?['No listing was matched to this firm in the dated provider snapshot. This leaves payment volume unknown. A firm may pay through other channels.']:
          plans.filter(p=>!p.payoutRecordId).map(p=>p.plan+' has no matching wallet record. We do not assign another plan’s transfers to it.')),
        'The seven-day and 30-day windows overlap the full tracking period. Never add them. Each total uses its own snapshot time. Missing windows are unknown. Monthly charts use separate reports for complete calendar months in UTC.',
        'One trader can receive multiple transfers. Bank and card payments are excluded, and a wallet may also pay expenses. These records cannot establish the amount paid on a specific plan, the percentage of requests approved or a firm’s solvency. The plan’s withdrawal rules are separate.'
      ],
      sources:[...records.map(r=>({label:'Payout Junction · '+r.brand,url:r.profile})),{label:'Tracking method',url:wallet.methodology},
        ...windows.map(w=>({label:w.period==='all'?'All time tracked':w.period==='7d'?'7 days':'30 days',url:w.source})),
        ...unique(records.flatMap(r=>{
          const month=wallet.firmHistory?.months.findLast(m=>m.values[r.id])
          return month?[{label:'Monthly report · '+month.month,url:month.source}]:[]
        }))]
    },
    {
      id:'deals',title:'Deals and discounts',question:'Who confirmed the offer and when?',
      coverage:offers.length?qty(offers.length,'offer')+' · '+offerCounts.verified+' verified':'No offers on file',
      dates:dates(offers.map(o=>o.checkedAt)),sourceLabel:dealPublishers||'No offer source on file',
      method:[
        'For '+name+', we identify the publisher of each offer. Only the firm can confirm a promotion. A directory listing alone remains unverified. A published code may still be limited to certain products, regions or new customers.',
        ...(offers.length?['Status calculated on '+dateLabel(deals.statusAsOf)+' UTC. Previously verified offers could not be reconfirmed or were last confirmed at least seven days ago. A stated end date is inclusive in UTC. A cancellation can end the offer earlier.']:['We have no matching promotion on file. This does not rule out a discount at checkout.']),
        'Confirm the code, first charge and renewal price at checkout. Our standard fee examples exclude promotions.'
      ],
      sources:unique(offers.flatMap(o=>sourceLinks([[o.officialSourceName+' · official offer',o.official],['PropScorer listing',o.listing]])))
    },
    {
      id:'reviews',title:'Customer reviews',question:'How are customer ratings calculated?',
      coverage:reviewScores.length?qty(reviewScores.length,'scored profile'):'No usable score',
      dates:dates(reviewSources.map(s=>s.snapshot)),sourceLabel:names(reviewSources.map(s=>s.platform))||'No matched platform',
      method:[
        'We match platform profiles to the brand or trading market. Multiple plans can share the same feedback. The editorial analysis on a TNI page is separate from these customer ratings.',
        ...reviews.records.map(r=>r.market+' — '+(r.score===null?'No published rating with enough information to calculate a score.':r.score.toFixed(2)+' out of 5 from '+qty(r.sourceCount,'platform')+'.')+(r.smallSample?' At least one source has fewer than 20 reviews.':'')+(r.withheld?' A platform withheld its score.':'')),
        reviewMethod,
        'TNI has not independently verified each reviewer. We exclude forums, likes, editorial grades and transfer amounts. Compare the individual platform dates and sample sizes before interpreting the score.'
      ],
      sources:unique([...reviewSources.map(s=>({label:s.platform+' · '+s.listing,url:s.source!})),...reviewLinks])
    },
    {
      id:'catalog',title:'Account options',question:'Why can the catalog show different prices?',
      coverage:options?qty(options.count,'option'):'No catalog match',
      dates:dates([options?.from,options?.through,other?.date]),sourceLabel:catalogPublishers||(other?new URL(other.source).hostname:'No catalog quotes'),
      method:[
        ...(options?['For '+name+', the catalog shows '+qty(options.count,'configuration')+' with '+qty(options.matched,'fee match')+' and '+qty(options.disputed,'conflict')+'. The dates cover the underlying quotes and cross-checks.']:['We have no matching catalog tier for this guide.']),
        ...(other?[other.text]:[]),
        'Each option describes one plan, size, billing cycle and configuration. We compare entry prices and any activation fees reported by both sources for the same tier. A fee match cannot confirm the rest of the rules. For conflicting prices, confirm the current amount directly with the firm.',
        'Filter account-options.json by firmId “'+firmId+'”. Check the provider, date, source and comparison records on each row. Separate configurations can refer to the same reviewed plan.'
      ],
      sources:[...sourceLinks([['Firm notice',other?.source]]),...(options?.providers??[]).filter(key=>key!=='tni').map(key=>{
        const provider=catalog.providers[key as keyof typeof catalog.providers]
        return {label:provider.name,url:provider.url}
      })]
    }
  ]
  return {
    firmId,name,methodologyUrl:base+'#fa-methodology',programData:base+'programs.json',catalogData:scannerVerification.catalogData,
    scope:'Covers all reviewed '+name+' plans, including plans outside the selected tab. Dates reflect individual checks and provider snapshots. A new export or offer status does not refresh the source.',
    process:scannerVerification.process,
    latestObservation:dates(methods.filter(s=>s.id!=='payouts'||records.length).map(s=>s.dates.through)).through,
    counts:{terms:terms.length,outcomes:rules.length,sourceUrls:documents.size,corePlans:plans.filter(p=>p.coreTerms).length,
      plans:plans.length,linkedPlans:linked.length,listings:records.length,costs:costs.length,scoredProfiles:reviewScores.length,
      offers:offers.length,offerCounts,options:options?.count??0},
    payoutWindows:windows,payoutRules,
    sections:methods.map(s=>({...s,url:base+'#verify-'+s.id}))
  }
}
export type FirmVerification=ReturnType<typeof firmVerification>
