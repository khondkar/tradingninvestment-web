import { useEffect, useState } from 'react'
import { ArticleAuthorBio } from '../components/research/AuthorBiography'
import { kamalResearchAuthor } from '../research/author'
import article from 'virtual:dow-history'
import '../components/home/SiteSearch.css'
import './DowHistoricalArticle.css'

const path = '/100-years-dow-jones-industrial-average-djia-events-history-chart/'
const title = 'Dow Jones history chart and yearly returns, 1920–' + article.year
const schema = {
  '@context': 'https://schema.org',
  '@type': 'Article',
  headline: title,
  mainEntityOfPage: 'https://tradingninvestment.com' + path,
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
    if (import.meta.env.DEV) document.title = title + ' | TNI'
    // Wait until the article has hydrated before attaching the SVG controls.
    const start = requestAnimationFrame(() => {
      loadChartScript('chart-sharing.js')
        .then(() => loadChartScript('history.js'))
        .catch(error => {
          console.error('Dow chart initialization failed',error)
          setFailed(true)
        })
    })
    return () => cancelAnimationFrame(start)
  }, [])
  return (
    <main id="history" className="container tni-dow-react-root">
      <link rel="stylesheet" href={path + 'history.css'} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(schema)}} />
      <article>
        <header className="intro">
          <div className="kicker">Market history <span>/</span> DJIA</div>
          <h1>Dow Jones history chart <span>1920–{article.year}</span></h1>
          <p className="dow-byline">
            By <a href={kamalResearchAuthor.url} rel="author">{kamalResearchAuthor.name}</a>
            <span>Market data through <time dateTime={article.last}>{article.stamp}</time></span>
          </p>
          <p className="dow-intro">The Dow lost 22.61% on Black Monday and still finished 1987 up 2.26%. Choose a period to see the daily path, then switch to yearly returns to see how the year ended.</p>
          <nav className="dow-links" aria-label="Dow Jones research">
            <a href="#interactive-dow">Interactive chart</a>
            <a href="#annual">Yearly returns</a>
            <a href="#pullback">2026 correction</a>
            <a href="#decade">Market events</a>
            <a href="#original-research">2016 archive</a>
          </nav>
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
