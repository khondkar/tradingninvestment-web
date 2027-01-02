import {dateLabel,root} from './fundedDirectory'
import {crypto,intro,searchHint,type Reading} from './fundedReader'
import './FundedReading.css'

export function Evidence({items,alreadyShown=[]}:{items:Reading['sources'];alreadyShown?:string[]}){
  const dates=new Set<string>(alreadyShown)
  return <div className="tn-source-table"><table>
    <caption>Sources for this answer</caption>
    <thead><tr><th scope="col">Source</th><th scope="col">Checked</th></tr></thead>
    <tbody>{items.map((ref,i)=>{
      const first=!dates.has(ref.date)
      dates.add(ref.date)
      return <tr key={i}><th scope="row"><a data-tni-source="" href={ref.url} target="_blank" rel="noopener noreferrer">{ref.label} ↗</a></th>
        <td><time data-tni-cutoff={first?'':undefined} dateTime={ref.date}>{dateLabel(ref.date)}</time></td></tr>
    })}</tbody>
  </table></div>
}
export function ReadingNote({data,brand}:{data:Reading;brand?:{id:string;name:string}}){
  const hint=brand&&searchHint(brand.id,brand.name)
  const dates=[...new Set(data.sources.map(x=>x.date))].sort()
  return <div className="tn-answer" id="quick-answer" data-tni-answer="" data-plan={data.id}>
    <h2>{data.question}</h2>
    {data.plan&&<span className="tn-scope">{data.plan}</span>}
    <p data-tni-finding="">{data.answer}</p>
    <div className="tn-limit">{data.limit}</div>
    <details><summary>Sources · {dates.map(dateLabel).filter((_,i)=>i===0||i===dates.length-1).join(' – ')}</summary>
      <Evidence items={data.sources}/>
      {hint&&<p>{hint}</p>}
    </details>
  </div>
}
export function ScannerIntro({query}:{query:string}){
  const topic=query.trim().toLowerCase()
  if(topic&&!/^(?:crypto(?: prop firms?)?|funded (?:trading )?accounts?|prop firms?)$/.test(topic))return null
  const showCrypto=topic.startsWith('crypto')
  return <div className="tn-answer tn-opening" id="quick-answer" data-tni-answer="">
    {!showCrypto&&<>
      <div><h2>{intro.question}</h2><p data-tni-finding="">{intro.answer}</p></div>
      <details><summary>What should I compare first?</summary><p>{intro.limit}</p>
        <a href={root+'best-futures-prop-firms/'}>Compare futures plans →</a> · <a href={root+'best-forex-prop-firms/'}>Forex plans →</a>
        <Evidence items={intro.sources}/>
        <a href={root+'research-index.json'}>All questions and sources · JSON</a>
      </details>
    </>}
    <details id="crypto-prop-firm" key={String(showCrypto)} open={showCrypto}><summary>{crypto.question}</summary>
      <p>{crypto.answer}</p><div className="tn-limit">{crypto.limit}</div>
      <Evidence items={crypto.sources} alreadyShown={showCrypto?[]:intro.sources.map(item=>item.date)}/>
      <a href={root+'breakout/'}>Breakout rules →</a> · <a href={root+'10four/'}>10FOUR fees →</a>
    </details>
  </div>
}
