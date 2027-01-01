import fs from 'node:fs'
import {studyEvidence,reviewNote,surveyReview} from './sentiment-evidence.mjs'
import path from 'node:path'
import {readingCard,votingPeriod} from '../../public/stock-market-today/market-sentiment/core-reading.js'
export {readingCard}
import {marketReading, marketSnapshot, marketPanel} from '../../public/stock-market-today/market-sentiment/market-reading.js'

export function installReading(root,dist,now=new Date()){
  const feed=JSON.parse(fs.readFileSync(path.join(root,'src/data/market-today/briefing.json'),'utf8'))
  // Anchor the article and its citation download to one closing edition.
  // The live panel and market-data.json use the independently refreshed feed.
  const edition=path.join(root,'src/data/market-today/core-market.json')
  const snapshot=fs.existsSync(edition)?JSON.parse(fs.readFileSync(edition,'utf8')):null
  const market=snapshot?marketSnapshot(snapshot,now):marketReading(feed,now)
  const reading=JSON.parse(fs.readFileSync(path.join(root,'src/data/market-today/core-reading.json'),'utf8'))
  if(snapshot&&(reading.session!=='close'||market.phase!=='Close'||market.stamp.slice(0,10)!==reading.observedAt.slice(0,10)||
      Date.parse(reading.observedAt)>Date.parse(market.stamp)))throw Error('Core and market close dates disagree')
  const file=path.join(dist,'stock-market-today/market-sentiment/index.html')
  const html=fs.readFileSync(file,'utf8')
  const marker=/<!-- reading:start -->[\s\S]*?<!-- reading:end -->/
  const daily=/<!-- market:start -->[\s\S]*?<!-- market:end -->/
  if(!marker.test(html)||!daily.test(html))throw Error('Missing sentiment reading slot')
  const review=surveyReview(path.dirname(file))
  if(Date.parse(reading.observedAt)>+now)throw Error('Future Core estimate')
  const displayAt=snapshot?new Date(market.stamp):now
  const next=html.replace(marker,()=>`<!-- reading:start -->${readingCard(reading,displayAt)}${reviewNote(review)}<!-- reading:end -->`)
    .replace('market-reading.js?v=breadth-5','market-reading.js?v=breadth-6')
    .replace(daily,()=>`<!-- market:start -->${marketPanel(market)}<!-- market:end -->`)
    .replace(/<p id="voting-period">.*?<\/p>/,()=>`<p id="voting-period">${votingPeriod(reading.observedAt,reading.weekEnding)}</p>`)
  // Keep editorial revisions separate from quote timestamps and the time of a rebuild.
  const revision=next.match(/data-tni-revision="(\d{4}-\d\d-\d\d)"/)?.[1]
  const modified=new Date(Math.max(Date.parse(market.stamp),Date.parse(reading.observedAt),revision?Date.parse(revision):0)).toISOString()
  const {citation,bearish}=studyEvidence(path.dirname(file),next,reading,market,review)
  // Stable targets for citations to dated survey rows. A fragment keeps the
  // entire archive on one canonical page, including for readers without JS.
  const htmlWithStudy=next
    .replace(/<tr><th scope="row">(\d{4}-\d{2}-\d{2})<\/th>(?=<td>\d{4}-\d{2}-\d{2}<\/td>)/g,
      '<tr id="aaii-$1"><th scope="row">$1</th>')
    .replace(/<tbody><tr class="match-band"><th colspan="4" scope="rowgroup">Overall accuracy<\/th>[\s\S]*?<\/tbody>/,group=>
      group.replace(/<th scope="row">(21D|63D|126D|6M|Avg\.)<\/th>/g,(_,label)=>{
        const window=label==='Avg.'?'overall':label.toLowerCase()
        return `<th scope="row"><a href="?horizon=${window}#sentiment-results">${label}</a></th>`
      }))
    .replace(/<!-- evidence:start -->[\s\S]*?<!-- evidence:end -->\s*/,'')
    .replace('<!-- matched:end -->',()=>citation+'\n<!-- matched:end -->')
    .replace(/<!-- bearish:start -->[\s\S]*?<!-- bearish:end -->/,()=>`<!-- bearish:start -->${bearish}<!-- bearish:end -->`)
  if(!htmlWithStudy.includes('<!-- evidence:start -->'))throw Error('Missing citation section')
  if(!htmlWithStudy.includes(bearish))throw Error('Missing bearish signal chart slot')
  const dated=htmlWithStudy.replace(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g,(block,raw)=>{
    const schema=JSON.parse(raw)
    if(!Array.isArray(schema['@graph']))return block
    for(const node of schema['@graph']){
      if(['WebPage','Article'].includes(node['@type'])){
        if(node['@type']==='Article')node.datePublished='2026-12-27'
        node.dateModified=modified
        node.description=next.match(/<meta name="description" content="([^"]+)"/)[1].replaceAll('&amp;','&')
        node[node['@type']==='Article'?'headline':'name']=next.match(/<title>(.*?)<\/title>/)[1].replaceAll('&amp;','&')
      }
      if(node['@type']==='Dataset'&&node.url?.endsWith('#sentiment-results')){
        const csv=[node.distribution].flat().find(d=>d.encodingFormat==='text/csv')
        node.distribution=[csv,{'@type':'DataDownload',encodingFormat:'application/json',contentUrl:new URL('sentiment-summary.json',node.url).href}]
      }
    }
    return '<script type="application/ld+json">'+JSON.stringify(schema).replaceAll('<','\\u003c')+'</script>'
  })
  fs.writeFileSync(file,dated)
}
