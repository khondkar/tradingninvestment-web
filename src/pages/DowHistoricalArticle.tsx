import { useEffect, useState } from 'react'
import { ArticleAuthorBio } from '../components/research/AuthorBiography'
import { kamalResearchAuthor } from '../research/author'
import article from 'virtual:dow-history'
import '../components/home/SiteSearch.css'
import './DowHistoricalArticle.css'
import './DowStory.css'
import '../research/dow-history/study.css'

const path = '/100-years-dow-jones-industrial-average-djia-events-history-chart/'
const title = 'Dow Jones Historical Data & 100-Year Chart (1920–' + article.year + ')'
const url = 'https://tradingninvestment.com' + path
const author = { '@type':'Person', name:kamalResearchAuthor.name, url:'https://tradingninvestment.com' + kamalResearchAuthor.url }
const dataset = {
  '@context':'https://schema.org', '@type':'Dataset', '@id':url+'#dataset',
  name:'Dow Jones Industrial Average daily closing history since 1920',
  description:'Daily closing levels and price returns, annual closing highs and lows, drawdowns and recovery dates. Excludes dividends unless explicitly stated.',
  dateModified:article.last, temporalCoverage:'1920-01-02/'+article.last,
  variableMeasured:['Closing level','Daily price change','Annual price return','Drawdown'],
  measurementTechnique:url+'methodology/',url:url+'#historical-data',
  creator:author, isBasedOn:['https://finance.yahoo.com/quote/%5EDJI/history/','https://www.spglobal.com/spdji/zh/documents/research/spdji-the-dow-turns-120.pdf'],
  isPartOf:{'@id':url+'#article'}
}
const breadcrumbs = {
  '@context':'https://schema.org', '@type':'BreadcrumbList',
  itemListElement:[
    ['Research','https://tradingninvestment.com/research/'],
    ['Indexes','https://tradingninvestment.com/research/indexes/'],
    ['Dow Jones Research','https://tradingninvestment.com/research/indexes/dow/'],
    [title,url]
  ].map(([name,item],i)=>({
    '@type':'ListItem', position:i+1, name,item
  }))
}
const schema = {
  '@context': 'https://schema.org',
  '@type': 'Article', '@id':url+'#article', hasPart:{'@id':url+'#dataset'},
  headline: title,
  description: article.description,
  inLanguage: 'en-US',
  isAccessibleForFree: true,
  about: { '@type':'Thing', name:'Dow Jones Industrial Average' },
  mainEntityOfPage: 'https://tradingninvestment.com' + path,
  image: [url+'dow-price-history.png','https://tradingninvestment.com/images/social/dow-jones-full-history.png', 'https://tradingninvestment.com' + path + 'annotated-timeline.png',
    'https://tradingninvestment.com/wp-content/uploads/2016/03/Dow-Jones-History-1920-to-1940.jpg'],
  datePublished: '2026-10-14',
  dateModified: article.last,
  author,
  publisher: { '@type':'Organization', name:'TradingNInvestment', url:'https://tradingninvestment.com/' },
}

async function loadSessions() {
  const node = document.getElementById('sessions')
  if (!node || node.textContent?.trim()) return
  const response = await fetch(path + 'daily-' + article.last + '.json')
  if (!response.ok) throw Error('Could not load the daily Dow series')
  const data = await response.json()
  if (!Array.isArray(data) || new Date(data.at(-1)?.[0]*86400000).toISOString().slice(0,10)!==article.last) throw Error('Invalid Dow series')
  node.textContent = JSON.stringify(data)
}

function loadChartScript(name: string) {
  return new Promise<void>((resolve,reject) => {
    const script = document.createElement('script')
    script.src = path + name
    script.onload = () => resolve()
    script.onerror = () => reject(new Error('Could not load ' + name))
    document.head.append(script)
  })
}

export default function DowHistoricalArticle() {
  const [failed,setFailed] = useState(false)
  useEffect(() => {
    if (import.meta.env.DEV) document.title = title
    // Wait until the article has hydrated before attaching the SVG controls.
    const start = requestAnimationFrame(() => {
      Promise.all([loadSessions(),loadChartScript('chart-sharing.js')])
        .then(() => loadChartScript('history.js'))
        .then(() => import('../research/dow-history/controls.mjs'))
        .then(({startStudy}) => startStudy())
        .catch(error => {
          console.error('Dow chart initialization failed',error)
          setFailed(true)
        })
    })
    return () => cancelAnimationFrame(start)
  }, [])
  return (
    <main id="history" className="container tni-dow-react-root" data-no-chart-share="">
      <link rel="stylesheet" href={path + 'history.css'} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(schema)}} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(dataset)}} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(breadcrumbs)}} />
      <article>
        <header className="intro dow-opening">
          <h1>Dow Jones 100-year chart <span>1920–{article.year}</span></h1>
          <div className="dow-jump" dangerouslySetInnerHTML={{__html:article.jump}} />
        </header>
        <section className="dt-answer" aria-label="Dow Jones at a glance">
          <p dangerouslySetInnerHTML={{__html:article.answer}}/>
          <p className="dt-credit"><strong>Source</strong> · Yahoo Finance (^DJI). Pre-1992 prices come from TNI’s 2016 download. <strong>Method</strong> · Daily closes, excluding dividends. <a href={path+'methodology/'}>Sources and methodology →</a></p>
        </section>
        {failed && <p role="alert">The interactive chart could not load. <a href="#annual">View the yearly table</a> or <button onClick={() => location.reload()}>reload the page</button>.</p>}
        {/* Audited local article markup, closing data and accessible annual table. */}
        <div id="dow-content" dangerouslySetInnerHTML={{__html:article.markup}} />
        <aside className="dt-cta" aria-label="Prediction Lab trial">
          <div><h2>What does the next move look like?</h2><p>Explore market forecasts in <a href="https://app.tradingninvestment.com/prediction-lab">Prediction Lab</a>.</p></div>
          <a className="dt-trial" href="https://app.tradingninvestment.com/request-access?plan=prediction-lab-trial">Start free trial →</a>
        </aside>
        <div className="dow-after">
          <p>Compare the <a href="/stock-market-historical-returns/">Dow’s yearly returns</a> with the <a href="/sp-500-returns/">S&amp;P 500</a> and the <a href="/nasdaq-historical-annual-returns/">Nasdaq Composite</a>.</p>
          <ArticleAuthorBio />
        </div>
      </article>
    </main>
  )
}
