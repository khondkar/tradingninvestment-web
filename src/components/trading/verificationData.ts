import programs from './funded-programs.json'
import catalog from './funded-option-index.json'
import monthly from './funded-payout-history.json'
import { coreGaps, dateLabel, firmCount, reviewed, root } from './fundedDirectory'
import { allFields, getMetric } from './fundedMetrics'
import { featured, rulesFor } from './fundedRules'
import { allCostOptions, attemptCost, usd } from './fundedDecisions'
import { methodology, payoutFor, payoutWindow, rankedListings, records, source } from './payoutEvidence'
import { reports, reportLink } from './firmTrends'
import { reviewData, fullWeightReviews } from './reviewEvidence'
import { dealData, sourcePage } from './fundedDeals'

const origin='https://tradingninvestment.com'
const base=origin+root
const n=(v:number)=>v.toLocaleString('en-US')
export const dates=(values:(string|null|undefined)[])=>{
  const days=values.filter((v):v is string=>!!v).map(v=>v.slice(0,10)).sort()
  return {from:days[0]??null,through:days.at(-1)??null}
}
const terms=programs.flatMap(({id})=>allFields.flatMap(([field])=>{
  const item=getMetric(id,field)
  return item?[{field,source:item.source,date:reviewed(id,field)}]:[]
}))
const consequences=programs.flatMap(p=>rulesFor(p.id))
const prices=terms.filter(t=>['fee','billing','activation','activationOption'].includes(t.field))
const costRows=programs.map(p=>allCostOptions(p).length)
const review=reviewData(programs)
const offers=dealData().offers
const exampleOffer=offers.find(o=>o.official?.includes('/articles/')&&!o.official.includes('?'))
const coreCount=programs.filter(p=>!coreGaps(p.id).length).length
const covered=programs.filter(p=>payoutFor(p.id))
const linked=programs.filter(p=>featured.includes(p.companyId))
const liveSources=review.records.flatMap(r=>r.sources).filter(s=>s.weight>0)
const through=dates([...terms.map(t=>t.date),...consequences.map(t=>t.checkedAt)])
export const sourceLinks=(a:[string,string|undefined|null][])=>a.flatMap(([label,url])=>url?[{label,url}]:[])
const sourceFor=(id:string,key:string)=>getMetric(id,key)?.source
const spot=attemptCost('topstep','$50K')
const sample=spot&&sourceFor('topstep','fee')&&sourceFor('topstep','activation')
  ?'For example, two Topstep $50K Standard attempts at '+usd(spot.fee)+' each plus one activation at '+usd(spot.activation)+' cost '+usd(spot.totals[1])+'. Entry checked '+dateLabel(reviewed('topstep','fee'))+'. Activation checked '+dateLabel(reviewed('topstep','activation'))+'.'
  :'For example, two purchases at $100 each plus one $50 activation cost $250. These figures are illustrative.'
const windows=(['7d','30d','all'] as const).map(key=>({period:key,count:rankedListings(key).length,asOf:payoutWindow(key).asOf,source:payoutWindow(key).source}))
const lastReport=reports.at(-1)
const citations=Array.from(new Set([...terms,...consequences].map(row=>row.source)))
const transferDate=dates(windows.map(w=>w.asOf))
const reviewDates=dates(liveSources.map(s=>s.snapshot))
const dealDates=dates(offers.map(o=>o.checkedAt))
export const reviewLinks=sourceLinks([['TrustScore method','https://help.trustpilot.com/s/article/TrustScore-and-star-rating-explained?language=en_US'],
  ['Prop Firm Match transparency','https://propfirmmatch.com/transparency'],['Myfxbook reviews','https://www.myfxbook.com/reviews/prop-trading-firms/27%2C1']])
export const verificationSections=[
  {
    id:'terms',title:'Plans and rules',question:'What has TNI checked?',
    coverage:n(firmCount(programs))+' firms · '+n(programs.length)+' plans',
    dates:through,sourceLabel:'Firm websites and help centers',
    method:[
      'A firm can offer several plans. We record the product, market, stage and size covered by each source. This snapshot has '+n(terms.length)+' dated terms and '+n(consequences.length)+' rule outcomes across '+n(citations.length)+' distinct source URLs. A term is a single fact, such as the entry fee. A rule outcome connects a trigger to its consequence at a particular stage.',
      'For a specific purchase, check the applicable agreement and the firm’s current help page. A rule for an evaluation may change after funding. A starting price or an example for one size cannot confirm every tier. Retired examples may remain for reference.',
      'Across the full set, '+n(coreCount)+' plans have all seven core items on file. We look for a numeric price, profit target, maximum loss, drawdown method, profit split, withdrawal terms and at least one documented failure condition. An instant account may have no evaluation target. A missing item is a coverage gap, not a negative rating.',
      'Steps count qualifying phases. Instant programs skip evaluation. Passing can lead to simulated trading. A profit split applies only to eligible amounts after the firm’s withdrawal rules are met.',
      'The featured selection combines firms identified in the BestProps search study with My Funded Futures and FundingPips, which TNI included for tracked transfer volume. List position reflects editorial selection. Search interest and transfer volume cannot establish safety.',
      'A hard breach can end an attempt or funding eligibility. A pause temporarily stops trading. A soft breach can record a warning or strike. A payout condition can delay access to profits while trading continues. A missing restriction does not establish permission.',
      '“Check again” flags an entry fee, activation fee, drawdown rule, maximum loss or payout term checked at least 30 days ago. The reminder does not mean the rule changed. Check the date beside the specific term before relying on it.'
    ],
    sources:sourceLinks([['FTMO withdrawal terms',sourceFor('ftmo','payout')],['Topstep loss limits',sourceFor('topstep','maxLoss')],['E8 account rules',sourceFor('e8-markets','maxLoss')],['BestProps search study','https://bestprops.com/most-popular-prop-firms/']])
  },
  {
    id:'catalog',title:'Account catalog',question:'Why are there more options than reviewed plans?',
    coverage:n(catalog.firmCount)+' firms · '+n(catalog.optionCount)+' options',
    dates:dates([catalog.directorySnapshot,catalog.asOf]),sourceLabel:'Three directories and TNI checks',
    method:[
      'Each option describes a plan, size, billing cycle and configuration. We group brand variants and exclude incomplete, duplicate and retired listings where identified. '+n(catalog.profiled)+' catalog firms also have TNI guides. Adding the two firm counts would count them twice.',
      'A matching fee means comparable records agree on the entry price and any activation charge reported by both for the same tier. We found '+n(catalog.matched)+' matches and '+n(catalog.disputed)+' conflicts. A match does not confirm other rules. A listing without a match is a research lead. Check conflicting prices directly with the firm.',
      'The catalog date describes the import. Individual rows retain their own dates. In account-options.json, use the provider and source for each row and termSources where available. The account size is nominal. The currency refers to the fee.'
    ],
    sources:sourceLinks(Object.entries(catalog.providers).filter(([key])=>key!=='tni').map(([,v])=>[v.name,v.url] as [string,string]))
  },
  {
    id:'prices',title:'Prices and budget',question:'How much does passing an evaluation cost?',
    coverage:n(costRows.filter(Boolean).length)+' plans · '+n(costRows.reduce((s,v)=>s+v,0))+' cost scenarios',
    dates:dates(prices.map(t=>t.date)),sourceLabel:'Published fee schedules',
    method:[
      'The budget comparison uses USD evaluation offers with a known entry fee, billing cycle and upfront activation amount for the selected size. A missing fee stays unknown. A plan can have a listed price and still be excluded from comparable totals.',
      'Estimated cost = entry fee × number of purchases + one activation fee. Each attempt starts with a new purchase or one subscription payment. We assume only the last attempt passes. '+sample,
      'Standard totals exclude extra renewals, resets, tax, trading fees, optional data, add-ons and discounts. A fee withheld from a future payout is separate. Compare equal sizes and billing cycles. A $50,000 account label does not tell you how much you can lose.'
    ],
    sources:sourceLinks([['Topstep pricing',sourceFor('topstep','fee')],['FTMO fees',sourceFor('ftmo','fee')]])
  },
  {
    id:'payouts',title:'Payout history',question:'What do the transfer totals actually measure?',
    coverage:n(records.length)+' listings · '+n(firmCount(covered))+' linked firms',
    dates:transferDate,sourceLabel:'Payout Junction',
    method:[
      'Payout Junction tracks outgoing transfers from wallets it attributes to a brand or business line. '+n(covered.length)+' reviewed plans have a match, including '+n(linked.filter(p=>payoutFor(p.id)).length)+' of '+n(linked.length)+' plans from featured firms. We count a listing once even when several plans share it.',
      'The 7-day, 30-day and all-time views contain '+windows.map(w=>w.count).join(', ').replace(/, ([^,]+)$/,' and $1')+' listings respectively. These windows overlap. Never add their amounts. An absent record means unknown activity. The all-time figure covers the provider’s tracking history.',
      'One trader can receive several transfers. Wallet activity may include operating expenses and excludes payments by bank or card. It cannot establish the amount received by traders on one plan, payout approval rates or a firm’s solvency.',
      'The market chart uses the frozen '+monthly.period+' release. Firm comparisons use separate monthly reports through '+(lastReport?.month??'the last available month')+'. We compare complete months in UTC and leave missing observations blank. Monthly coverage can differ from rolling totals.'
    ],
    sources:sourceLinks([['Tracking method',methodology],['7 days',windows[0].source],['30 days',windows[1].source],['All time',source],['Frozen release',monthly.source],['CC BY 4.0',monthly.licence_url],['Latest firm report',lastReport&&reportLink(lastReport.month)]])
  },
  {
    id:'reviews',title:'Customer reviews',question:'How are review scores combined?',
    coverage:n(review.records.filter(r=>r.score!==null).length)+' scored of '+n(review.records.length)+' listings',
    dates:reviewDates,sourceLabel:'Trustpilot, Prop Firm Match and Myfxbook',
    method:[
      'We match the platform listing to a firm or market. Some products share a brand profile. Where we track a separate market profile, its feedback may differ from the parent firm’s. The links below show an example from each platform.',
      'Each five-point score receives a weight of min(review count, '+fullWeightReviews+') ÷ '+fullWeightReviews+'. Multiply each score by its weight, add those products and divide by the sum of the weights. We round to two decimals. For example, a score of 5 from one review gets one tenth of the weight of a score based on ten or more reviews.',
      'A single usable rating stands alone. Missing, closed and withheld scores receive no weight. A source with fewer than 20 reviews can trigger a small-sample warning. Reviewers may overlap across sites. Customer sentiment cannot establish payout reliability.'
    ],
    sources:[...reviewLinks,...sourceLinks([
      ...['Trustpilot','Prop Firm Match','Myfxbook'].map(platform=>{
      const example=review.records.find(r=>r.sources.some(s=>s.platform===platform&&s.weight&&s.source))
      return [platform+(example?' · '+example.brand:''),example?.sources.find(s=>s.platform===platform&&s.weight)?.source] as [string,string|undefined|null]
    })])]
  },
  {
    id:'deals',title:'Promotions',question:'What does a verified offer mean?',
    coverage:n(offers.length)+' offers on file',
    dates:dealDates,sourceLabel:'Firm campaigns and PropScorer',
    method:[
      'We use PropScorer to identify offers and check the specific promotion against a firm source. “Verified” means the firm published the offer. Your location, product, prior purchases or checkout configuration can change eligibility. Verify the final amount and renewal price at checkout.',
      'An offer without firm confirmation stays unverified. Previously verified offers need a new check because the latest attempt failed or seven days have passed. We preserve the last confirmation date and leave them out of savings examples. Dated offers expire after the stated end date, inclusive, using the UTC calendar for the scanner. A known cancellation can end an offer sooner. The status calculation can change before a source is checked again.'
    ],
    sources:sourceLinks([['PropScorer deals',sourcePage],[(exampleOffer?.brand??'Firm')+' · offer example',exampleOffer?.official]])
  }
]
export const scannerVerification={
  methodologyUrl:base+'#fa-methodology',
  programData:base+'programs.json',catalogData:origin+catalog.url,
  latestObservation:dates(verificationSections.map(s=>s.dates.through)).through,
  scope:'Coverage refers to the full scanner snapshot before filters. Dates describe the cited evidence. A newer export or status calculation does not refresh an observation.',
  process:'TNI targets six-hour checks for promotions, daily checks for directories, payout records and changes to firm pages, and weekly checks for reviews and new listings. When a source is unavailable, prior observations retain their dates. A successful page request alone cannot confirm a changed term.',
  counts:{terms:terms.length,outcomes:consequences.length,sourceUrls:citations.length,corePlans:coreCount,linkedPlans:covered.length,linkedFirms:firmCount(covered),featuredPlans:linked.length,linkedFeaturedPlans:linked.filter(p=>payoutFor(p.id)).length},
  payoutWindows:windows,
  sections:verificationSections.map(s=>({...s,url:base+'#verify-'+s.id})),
}
