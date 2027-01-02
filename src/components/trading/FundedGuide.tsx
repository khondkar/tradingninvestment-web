import { rulesFor } from './fundedRules'
import { kamalResearchAuthor } from '../../research/author'
import { analysisFor } from './firmAnalysis'
import guides from './funded-guides.json'
import type { FirmVerification } from './firmVerification'
import programs from './funded-programs.json'
import routes from './funded-routes.json'
import { allFields, research } from './fundedMetrics'
import { dateLabel, dates, firmSourceName, hrefFor, reviewed, root, routeType, value, type Program } from './fundedDirectory'

type Note = {question:string; answer:string; fields:string[]; also?:string[]}
const notes:Record<string,Note> = guides
const domain = 'https://tradingninvestment.com'
const labels = new Map<string,string>(allFields.map(([k,label])=>[k,label]))

// Compare only the first evaluation target and loss rule when the units match.
// Skip alternatives (e.g. "8% or 10%"), instant payouts and broker allocations.
export function evaluationScale(id:string) {
  if(!['1','2','3'].includes(routeType(id))) return null
  const pair=[value(id,'target'),value(id,'maxLoss')]
  if(pair.some(s=>/\bor\b/i.test(s))) return null
  const [goal,loss]=pair.map(s=>s.match(/^(?:\$[\d,]+(?:\.\d+)?|\d+(?:\.\d+)?%)(?=\s|$|;|, )/)?.[0])
  if(!goal || !loss || goal.startsWith('$')!==loss.startsWith('$')) return null
  const [target,limit]=[goal,loss].map(x=>Number(x.replace(/[$%,]/g,'')))
  if(!(target>0 && limit>0))return null
  return {goal,loss,target,limit}
}

function EvaluationChart({id}:{id:string}){
  const pair=evaluationScale(id)
  if(!pair)return null
  const {goal,loss,target,limit}=pair
  const denom=Math.max(target,limit)
  return <figure className="fa-baseline">
    <figcaption>First evaluation stage</figcaption>
    <div><span>Profit target</span><strong>{goal}</strong></div>
    <div className="fa-track" aria-hidden="true"><i style={{width:(100*target/denom)+'%'}}/></div>
    <div><span>Max loss at start</span><strong>{loss}</strong></div>
    <div className="fa-track" aria-hidden="true"><i style={{width:(100*limit/denom)+'%',background:'#b05336'}}/></div>
    <small>Target ÷ loss allowance <b>{(target/limit).toFixed(2)}×</b></small>
  </figure>
}

export function WorkedExample({id}:{id:string}){
  const note=notes[id]
  const numbers=evaluationScale(id)
  const fields=[...new Set([...note.fields,...(numbers?['target','maxLoss']:[])])]
  const links=new Map<string,string[]>()
  for(const field of fields){
    const url=research[id].metrics[field].source
    links.set(url,[...links.get(url)??[],labels.get(field)!])
  }
  return <section className={'fa-worked'+(numbers?' with-bars':'')} id={id+'-example'}>
    <div className="fa-text">
      <span className="fa-eyebrow">TNI analysis</span>
      <h3>{note.question}</h3>
      <p>{note.answer}</p>
      <div className="fa-basis"><span>Based on</span>
        {[...links].map(([url,topics])=><a key={url} href={url} target="_blank" rel="noopener noreferrer" title={topics.join(', ')}>{topics[0]} ↗</a>)}
        {note.also?.map(key=><a key={key} href={'#program-'+key}>{research[key].plan} ↓</a>)}
      </div>
    </div>
    {numbers&&<EvaluationChart id={id}/>}
  </section>
}

export function OfficialSources({family}:{family:Program[]}){
  const sources=new Map<string,{topics:Set<string>;checked:Set<string>;brands:Set<string>}>()
  for(const program of family){
    const {id}=program
    for(const r of rulesFor(id)){
      const record=sources.get(r.source)??{topics:new Set<string>(),checked:new Set<string>(),brands:new Set<string>()}
      record.brands.add(firmSourceName(program))
      record.topics.add('Rule consequences')
      record.checked.add(r.checkedAt)
      sources.set(r.source,record)
    }
    for(const [field,metric] of Object.entries(research[id].metrics)){
      const record=sources.get(metric.source)??{topics:new Set<string>(),checked:new Set<string>(),brands:new Set<string>()}
      record.brands.add(firmSourceName(program))
      record.topics.add(labels.get(field)!)
      record.checked.add(reviewed(id,field))
      sources.set(metric.source,record)
    }
  }
  return <section className="fa-block fa-sources">
    <h2>{family[0].name} sources</h2>
    <p>Use these firm documents to check each rule. Dates show when TNI reviewed the listed terms.</p>
    <ol>{[...sources].map(([url,{topics,checked,brands}])=><li key={url}>
      <div><a href={url} target="_blank" rel="noopener noreferrer">{[...brands].join(' · ')} ↗</a>
        <small>{new URL(url).hostname.replace(/^www\./,'')}</small>
        <small>{[...checked].sort().map(dateLabel).join(' · ')}</small>
      </div>
      <p>{[...topics].join(' · ')}</p>
    </li>)}</ol>
  </section>
}

export function OtherFirms({firm}:{firm:Program}){
  const labels=new Set<string>()
  const similar=programs.filter(p=>p.companyId!==firm.companyId && p.market===firm.market)
  const primary=routeType(firm.id)
  const match=(p:Program)=>Number(routeType(p.id)===primary)*2+Number(value(p.id,'drawdown')===value(firm.id,'drawdown'))
  const others=similar.sort((a,b)=>match(b)-match(a)).filter(p=>{
    if(labels.has(p.companyId))return false
    labels.add(p.companyId)
    return true
  }).slice(0,3)
  if(!others.length)return null
  return <section className="fa-block fa-others"><h2>Other {firm.market==='Forex/CFD'?'forex and CFD':firm.market.toLowerCase()} programs</h2>
    <div>{others.map(p=><a key={p.id} href={hrefFor(p)}>{p.name} →<small>{research[p.id].plan}</small></a>)}</div>
  </section>
}

export function GuideMetadata({family,verification:v}:{family:Program[];verification:FirmVerification}){
  const route=routes.find(r=>r.path===root+family[0].companyId+'/')!
  const url=domain+route.path
  const review=analysisFor(family[0].companyId)
  const citation=[...new Set([
    ...v.sections.flatMap(s=>s.sources.map(link=>link.url)).filter(href=>!href.startsWith(url+'#')),
    ...family.flatMap(p=>[...Object.values(research[p.id].metrics),...rulesFor(p.id)].map(m=>m.source))
  ])]
  const author={'@type':'Person',name:kamalResearchAuthor.name,url:domain+kamalResearchAuthor.url}
  const crumbs=[['Trading','/trading/'],['Funded Account List and Scanner',root],[route.title,route.path]]
  const schema={
    '@context':'https://schema.org',
    '@type':'WebPage', '@id':url+'#guide', url, name:route.metaTitle, description:route.description,
    inLanguage:'en-US',isPartOf:{'@type':'CollectionPage',url:domain+root,name:'Funded Account Scanner'},publisher:{'@id':domain+'/#organization'},
    author,
    lastReviewed:review?.date??family.flatMap(p=>dates(p.id)).sort().at(-1),
    ...(review?{dateModified:review.date,abstract:review.takeaway,significantLink:domain+root+review.related+'/'}:{}),
    mainEntity:{'@type':'Dataset','@id':url+'#dataset',url,name:v.name+' funded account terms and supporting data',
      description:v.scope,author,creator:{'@type':'Organization',name:'TradingNInvestment',url:domain+'/'},
      dateModified:v.latestObservation,citation,
      subjectOf:{'@type':'WebPageElement',name:'Data verification, sources and methodology',url:v.methodologyUrl},
      measurementTechnique:['Review of each firm’s terms by plan and stage','Same-tier price comparisons','Matching published wallet transfers to brand listings','Source and expiration checks for promotions','Weighted mean of published review scores'],
      variableMeasured:v.sections.map(s=>s.title),
      distribution:{'@type':'DataDownload',contentUrl:v.programData,encodingFormat:'application/json'}},
    breadcrumb:{'@type':'BreadcrumbList',itemListElement:crumbs.map(([name,path],i)=>({'@type':'ListItem',position:i+1,name,item:domain+path}))},
    citation:[...new Set([...citation,...(review?.sources.map(([,href])=>href)??[])])],
    hasPart:[
      ...family.map(p=>({'@type':'WebPageElement',url:url+'#program-'+p.id,name:research[p.id].plan,description:notes[p.id].question,hasPart:rulesFor(p.id).map(t=>({'@type':'WebPageElement',name:t.stage+' · '+t.trigger,description:t.result,citation:t.source,url:url+'#rules-'+p.id}))})),
      ...v.sections.map(s=>({'@type':'WebPageElement',url:s.url,name:s.title,description:s.sourceLabel+' · '+s.coverage,
        citation:s.sources.filter(link=>!link.url.startsWith(url+'#')).map(link=>link.url)}))
    ],
  }
  return <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(schema).replace(/</g,'\\u003c')}}/>
}
