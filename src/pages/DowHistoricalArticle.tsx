import { useEffect, useState } from 'react'
import { ArticleAuthorBio } from '../components/research/AuthorBiography'
import { kamalResearchAuthor } from '../research/author'
import article from 'virtual:dow-history'
import '../components/home/SiteSearch.css'
import './DowHistoricalArticle.css'
import './DowStory.css'

const path = '/100-years-dow-jones-industrial-average-djia-events-history-chart/'
const title = 'Dow Jones Historical Data & 100-Year Chart (1920–' + article.year + ')'
const schema = {
  '@context': 'https://schema.org',
  '@type': 'Article',
  headline: title,
  description: article.description,
  inLanguage: 'en-US',
  isAccessibleForFree: true,
  about: { '@type':'Thing', name:'Dow Jones Industrial Average' },
  mainEntityOfPage: 'https://tradingninvestment.com' + path,
  image: ['https://tradingninvestment.com/images/social/dow-jones-full-history.png', 'https://tradingninvestment.com' + path + 'annotated-timeline.png',
    'https://tradingninvestment.com/wp-content/uploads/2016/03/Dow-Jones-History-1920-to-1940.jpg'],
  datePublished: '2026-10-14',
  dateModified: article.last,
  author: { '@type':'Person', name:kamalResearchAuthor.name, url:'https://tradingninvestment.com' + kamalResearchAuthor.url },
  publisher: { '@type':'Organization', name:'TradingNInvestment', url:'https://tradingninvestment.com/' },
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
      loadChartScript('chart-sharing.js')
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
      <article>
        <header className="intro dow-opening">
          <h1>Dow Jones 100-year chart <span>1920–{article.year}</span></h1>
          <div className="dow-jump" dangerouslySetInnerHTML={{__html:article.jump}} />
        </header>
        {failed && <p role="alert">The interactive chart could not load. <a href="#annual">View the yearly table</a> or <button onClick={() => location.reload()}>reload the page</button>.</p>}
        {/* Audited local article markup, closing data and accessible annual table. */}
        <div id="dow-content" dangerouslySetInnerHTML={{__html:article.markup}} />
        <div className="dow-after">
          <p>Compare the <a href="/stock-market-historical-returns/">Dow’s yearly returns</a> with the <a href="/sp-500-returns/">S&amp;P 500</a> and the <a href="/nasdaq-historical-annual-returns/">Nasdaq Composite</a>.</p>
          <ArticleAuthorBio />
        </div>
      </article>
    </main>
  )
}
