import assert from 'node:assert/strict'
export const area='/trading/brokerage/funded-accounts/'
const domain='https://tradingninvestment.com'
export const discoveryURL=domain+area+'research-index.json'
export function fundedResearch(entries){
  const ids=new Set()
  const pages=entries.map(([path,feed])=>{
    const url=domain+path
    assert(path.startsWith(area)&&!ids.has(path),path)
    ids.add(path)
    const reading=feed.quickAnswer
    assert(reading?.question&&reading.answer&&reading.limit&&reading.sources.length,path)
    for(const ref of reading.sources)assert(/^https:\/\//.test(ref.url)&&/^\d{4}-\d\d-\d\d$/.test(ref.date),path)
    const type=path===area?'scanner':feed.guide?'comparison':feed.kind==='catalog'?'catalog':'profile'
    return {url,type,data:url+'programs.json',methodology:url+'#fa-methodology',anchor:url+'#quick-answer',
      question:reading.question,answer:reading.answer,scope:reading.plan,limitations:reading.limit,
      sources:reading.sources,topics:['funded trading accounts',type],
      related:path===area?feed.guides.map(g=>g.url):[domain+area]}
  })
  assert(ids.has(area))
  for(const p of pages)for(const target of p.related)assert(ids.has(new URL(target).pathname),target)
  return {version:1,scope:'Default page answers. Each source carries its own observation date. Check the linked plan for other conditions.',pages}
}
export const fundedLinks=[
  '## Funded trading accounts',
  '',
  '- [Funded Account Scanner]('+domain+area+') — Compare entry fees, loss rules and payout conditions. Distinguish catalog listings from detailed profiles.',
  '- [Funded research index]('+discoveryURL+') — Questions, sources with individual dates, limitations and links to each HTML page and JSON file.',
  '- [Futures evaluations]('+domain+area+'best-futures-prop-firms/) — Qualification, activation, drawdown and the first payout.',
  '- [Tracked payouts]('+domain+area+'prop-firm-payouts/) — Wallet transfers do not establish a trader’s chance of being paid.',
  ''
]
