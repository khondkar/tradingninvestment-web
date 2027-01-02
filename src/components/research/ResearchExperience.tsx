import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { getHub, getHubItems, getResearchBreadcrumbs, getResearchCompanies, getResearchTopics, researchHubs, researchItems, researchSectors, researchTopics, sortResearch, uniqueResearch, type ResearchHub, type ResearchItem } from '../../research/discovery'
import { getHubSearch } from '../../research/search-metadata'
import { getPublicationImageAlt } from '../../research/publication'
import { marketCapCard, marketCapPublication } from '../../research/market-cap-towers/publication'
import { EtfMarketLinks, EtfSpotlight } from './EtfSpotlight'
import { objective, formatTarget } from '../../pages/leveragedTargets'
import HomeSearch from '../home/HomeSearch'
import './ResearchExperience.css'
import './ResearchLanding.css'
import './ResearchCollections.css'

const PAGE_SIZE = 12
const landingFeatures = [
  '/tqqq-returns/',
  '/100-years-dow-jones-industrial-average-djia-events-history-chart/',
]
const articleDate = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
const collectionPaths = ['/research/indexes/', '/research/stocks/', '/research/stock-forecasts/', '/research/etfs/', '/research/history-and-risk/', '/research/trading/']
const collectionNames = ['Indexes', 'Stocks', 'Stock Forecasts', 'ETFs', 'History & Risk', 'Technical Analysis']
const collectionDescriptions = ['The broad market, in perspective.', 'One company. A deeper understanding.', '15-day stock outlooks from TNI Prediction Lab.', 'Look beneath the fund.', 'Past cycles. Enduring lessons.', 'Patterns, price action, and trading evidence.']

function StudyChart({ src, alt, title, eager, onError }: {
  src: string; alt: string; title: string; eager: boolean; onError: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const pane = useRef<HTMLDivElement>(null)
  const [zoomed, setZoomed] = useState(false)
  function resize(large: boolean) {
    setZoomed(large)
    pane.current?.scrollTo(0, 0)
  }
  function open() {
    resize(window.innerWidth < 760)
    dialog.current?.showModal()
  }
  return <>
    <button type="button" className="tni-r-study-art" aria-haspopup="dialog"
      aria-label={'Enlarge chart for ' + title} onClick={open}>
      <img src={src} alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async" onError={onError} />
    </button>
    <dialog className="tni-r-chart-view" ref={dialog} aria-label={title}
      onClick={event => { if (event.target === event.currentTarget) event.currentTarget.close() }}>
      <nav>
        <button type="button" onClick={() => resize(!zoomed)}>{zoomed ? 'Fit chart' : 'Zoom in'}</button>
        <button type="button" onClick={() => dialog.current?.close()}>Close</button>
      </nav>
      <div ref={pane} data-big={zoomed} tabIndex={0} role="region" aria-label="Chart">
        <img src={src} alt={alt} loading="lazy" />
      </div>
    </dialog>
  </>
}

function StudyCard({ item, eager = false, enlarge = false }: { item: ResearchItem; eager?: boolean; enlarge?: boolean }) {
  const [broken, setBroken] = useState(false)
  const category = researchTopics.find((topic) => topic.id === getResearchTopics(item)[0])?.name || 'Research'
  const card = item.path === marketCapPublication.path ? marketCapCard : undefined
  const image = item.researchCard?.image ?? (item.symbol === 'IWM'
    ? '/images/social/research/iwm-returns-tni-og.png'
    : item.image?.startsWith('/') || item.image?.startsWith('https://') ? item.image : undefined)
  const alt = item.researchCard?.imageAlt ?? (image ? getPublicationImageAlt(item.path, image, item.title) : '')
  const body = <>
      <span className="tni-r-kicker">{card?.label ?? category}</span>
      <h3>{item.researchCard?.title ?? card?.title ?? item.title}</h3>
      <p>{item.researchCard?.description ?? card?.description ?? item.description}</p>
      <span className="tni-r-card-footer">{card?.action ?? 'Explore study'} <span aria-hidden="true">↗</span></span>
  </>
  if (enlarge && image && !broken) {
    return <article className="tni-r-study tni-r-chart-study">
      <StudyChart src={image} alt={alt} title={item.title} eager={eager} onError={() => setBroken(true)} />
      <a className="tni-r-study-body" href={item.path}>{body}</a>
    </article>
  }
  const study = <a className="tni-r-study" href={item.path}>
    {image && !broken ? <div className="tni-r-study-art"><img src={image} alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async" onError={() => setBroken(true)} /></div>
      : <div className="tni-r-study-art tni-r-editorial-art"><span>TRADINGNINVESTMENT / ORIGINAL RESEARCH</span><strong>{item.name}</strong><small>{category}</small></div>}
    <div className="tni-r-study-body">{body}</div>
  </a>
  return image?.endsWith("-study-og.png") && !broken
    ? <div className="tni-r-share-study">{study}</div> : study
}
const isFirmDetail=(item:ResearchItem)=>item.categories.includes('funded-accounts')&&item.path!=='/trading/brokerage/funded-accounts/'

function LatestArticles({ items, featured }: { items: ResearchItem[]; featured: ResearchItem[] }) {
  const excluded = new Set(featured.map(item => item.path))
  const now = Date.now()
  const latest = items
    .filter(item => !excluded.has(item.path) && !isFirmDetail(item))
    .map(item => ({ item, published: Date.parse(item.publishedAt ?? '') }))
    .filter(({ published }) => published <= now)
    .sort((a, b) => b.published - a.published)
    .slice(0, 3)

  if (!latest.length) return null
  return <section className="tni-r-latest" aria-labelledby="latest-articles">
    <h2 id="latest-articles">Latest articles</h2>
    <ol>
      {latest.map(({ item, published }) => (
        <li key={item.path}>
          <a href={item.path}>
            <time dateTime={item.publishedAt}>{articleDate.format(published)}</time>
            <span>{item.kind === 'annual' ? item.symbol + ' · ' : ''}{item.title}</span>
            <span aria-hidden="true">↗</span>
          </a>
        </li>
      ))}
    </ol>
  </section>
}
function SectionTitle({ title, label, href }: { title: string; label?: string; href?: string }) {
  return <div className="tni-r-section-title"><h2>{title}</h2>{label && (href ? <a href={href}>{label} <span aria-hidden="true">↗</span></a> : <span>{label}</span>)}</div>
}
// Keep direct links accessible even when a study leaves Latest or the first archive page.
function ResearchIndex({ items }: { items: ResearchItem[] }) {
  const sorted = [...items].sort((a,b) =>
    (a.symbol || a.title).localeCompare(b.symbol || b.title, 'en') || a.title.localeCompare(b.title, 'en'))
  return <details className="tni-r-index" id="research-index">
    <summary>Browse all {sorted.length} studies by ticker and title</summary>
    <ul>
      {sorted.map(item => <li key={item.path}>
        <a href={item.path}><strong>{item.symbol || (item.categories.includes('funded-accounts')?'Guide':'Study')}</strong><span>{item.title}</span></a>
      </li>)}
    </ul>
  </details>
}

const collections: Partial<Record<string, { title?: string; intro: string; placeholder?: string }>> = {
  '/research/etfs/': {
    intro: 'Compare regular and leveraged ETFs by holdings, returns and risk.',
    placeholder: 'Search by fund, ticker or topic',
  },
  '/research/stocks/': { intro: 'Explore company returns, earnings and historical drawdowns.' },
  '/research/indexes/': {
    intro: 'Compare returns across the S&P 500, Nasdaq Composite and Dow Jones.',
    placeholder: 'Search by index or topic',
  },
  '/research/market-history/': {
    intro: 'Explore market cycles, crashes and a century of stock returns.',
    placeholder: 'Search market history by index or topic',
  },
  '/research/market-risk/': {
    title: 'Risk & Drawdowns',
    intro: 'Compare how far markets fell and how long they took to recover.',
    placeholder: 'Search drawdowns, volatility or recovery',
  },
  '/research/archive/': {
    title: 'All Articles',
    intro: 'Browse all TNI research by company, fund, index or topic.',
  },
}

const benchmarks: Record<string, { name: string; description: string; icon: ReactNode }> = {
  '/research/indexes/sp-500/': {
    name: 'S&P 500',
    description: 'Explore annual and monthly returns, drawdowns and research on S&P 500 companies.',
    icon: <path d="M3 3h10v10H3zM17 3h4v10h-4zM3 17h10v4H3zM17 17h4v4h-4z" />,
  },
  '/research/indexes/nasdaq/': {
    name: 'Nasdaq Composite',
    description: 'Study the Composite’s returns and recoveries, plus research on Nasdaq-listed stocks.',
    icon: <path d="M3 4v16h18M6 14l4-5 4 3 7-8M16 4h5v5" />,
  },
  '/research/indexes/dow/': {
    name: 'Dow Jones',
    description: 'Follow a century of Dow history and explore the companies in the industrial average.',
    icon: <path d="M2 8l10-5 10 5H2ZM5 11v6m5-6v6m4-6v6m5-6v6M3 20h18" />,
  },
}

function BenchmarkCard({ hub }: { hub: ResearchHub }) {
  const benchmark = benchmarks[hub.path]
  if (!benchmark) return <HubCard hub={hub} />
  return <a className="tni-r-hub-card" href={hub.path}>
    <svg className="tni-r-benchmark-icon" aria-hidden="true" width="33" height="33" viewBox="0 0 24 24"
      stroke="currentColor" strokeWidth="1.65" fill="none" strokeLinecap="round" strokeLinejoin="round">{benchmark.icon}</svg>
    <h3>{benchmark.name}</h3>
    <p>{benchmark.description}</p>
    <span className="tni-r-card-footer">Explore research <span aria-hidden="true">↗</span></span>
  </a>
}

function studyCount(hub: ResearchHub) {
  const count = getHubItems(hub).length
  return `${count} published ${count === 1 ? 'study' : 'studies'}`
}

function HubCard({ hub, label }: { hub: ResearchHub; label?: string }) {
  return <a className="tni-r-hub-card" href={hub.path}><span className="tni-r-kicker">{label || 'Explore research'}</span><h3>{hub.title.replace(/ Stock Intelligence$/, '').replace(/^.*: /, '')}</h3><p>{hub.description}</p><span className="tni-r-card-footer">Explore <span aria-hidden="true">↗</span></span></a>
}
function StudyList({ items }: { items: ResearchItem[] }) {
  const [sort, setSort] = useState<'newest' | 'title'>('newest')
  const [page, setPage] = useState(1)
  const sorted = sortResearch(items, sort)
  const pages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE))
  const current = Math.min(page, pages)
  useEffect(() => { setPage(1) }, [items])
  return <>
    <div className="tni-r-toolbar"><span role="status">{sorted.length} published {sorted.length === 1 ? 'study' : 'studies'}</span><label>Sort <select value={sort} onChange={(event) => { setSort(event.target.value as 'newest' | 'title'); setPage(1) }}><option value="newest">Featured & recent</option><option value="title">Title A-Z</option></select></label></div>
    {sorted.length ? <div className="tni-r-studies">{sorted.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE).map((item) => <StudyCard key={item.path} item={item} />)}</div> : <p className="tni-r-empty">No studies match this search. Try a company name, ticker, or a broader topic.</p>}
    {pages > 1 && <nav className="tni-r-pagination" aria-label="Study pages"><button disabled={current === 1} onClick={() => setPage(current - 1)}>Previous</button><span aria-live="polite">Page {current} of {pages}</span><button disabled={current === pages} onClick={() => setPage(current + 1)}>Next</button></nav>}
  </>
}
export function CompanyDirectory({ items, context, query, category = 'stock' }: { items: ResearchItem[]; context: string; query: string; category?: 'stock' | 'etf' }) {
  const [letter, setLetter] = useState('All')
  const [sort, setSort] = useState('name')
  const [page, setPage] = useState(1)
  useEffect(() => { setPage(1) }, [query])
  // Include QQQM in this directory only. Its study remains classified as a regular ETF.
  const benchmark = context === '/research/etfs/leveraged/'
    ? researchItems.find(item => item.path === '/qqqm-stock/')
    : undefined
  const all = getResearchCompanies(benchmark ? [...items, benchmark] : items, category)
  if (category === 'etf') {
    for (const fund of all) {
      const fundHub = getHub(fund.path)
      if (fundHub) fund.count = getHubItems(fundHub).length
    }
  }
  const search = query.trim().toLowerCase()
  const companies = all.filter(company => {
    const isBenchmark = company.symbol === benchmark?.symbol
    const fund = benchmark ? objective(company.symbol) : null
    const matchesLetter = letter === 'All' || (benchmark
      ? letter === (isBenchmark ? '1×' : fund?.target + '×')
      : company.name.toUpperCase().startsWith(letter))
    const aliases = isBenchmark ? ' Nasdaq-100 1× Unleveraged' : fund
      ? ` ${fund.exposure} ${fund.target}× ${fund.target}x ${formatTarget(fund.target)}${fund.target<0?' inverse short':''}` : ''
    return matchesLetter && `${company.name} ${company.symbol}${aliases}`.toLowerCase().includes(search)
  })
    .sort((a, b) => sort === 'count' ? b.count - a.count || a.name.localeCompare(b.name) : a.name.localeCompare(b.name))
  const pageSize = 25
  const pages = Math.max(1, Math.ceil(companies.length / pageSize))
  const current = Math.min(page, pages)
  const companyHref = (company: (typeof companies)[number]) =>
    benchmark && company.symbol === benchmark.symbol ? benchmark.path : `${company.path}?from=${encodeURIComponent(context)}`
  return <>
    <div className="tni-r-alphabet" aria-label={benchmark ? 'Filter funds by daily multiple' : 'Filter companies by first letter'}>{(benchmark ? ['All', '3×', '2×', '1×', '-3×'] : ['All', ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ']).map((value) => <button key={value} aria-pressed={value === letter} onClick={() => { setLetter(value); setPage(1) }}>{value==='-3×'?'−3× inverse':value}</button>)}</div>
    <div className="tni-r-toolbar"><span role="status">{companies.length} {category === 'etf' ? (companies.length === 1 ? 'fund' : 'funds') : (companies.length === 1 ? 'company' : 'companies')} with research</span><label>Sort <select value={sort} onChange={(event) => { setSort(event.target.value); setPage(1) }}><option value="name">{category === 'etf' ? 'Fund A-Z' : 'Company A-Z'}</option><option value="count">Most research</option></select></label></div>
    <div className="tni-r-company-list">
      {companies.slice((current - 1) * pageSize, current * pageSize).map(company => {
        const comparison = company.symbol === benchmark?.symbol ? benchmark : undefined
        const fund = benchmark ? objective(company.symbol) : null
        const href = companyHref(company)
        return <a href={href} key={company.symbol}>
          <span className="tni-r-symbol">{company.symbol}</span>
          <strong>{company.name}{fund && <small className="tni-r-exposure">{formatTarget(fund.target)} daily{fund.target<0?' inverse':''} · {fund.exposure}</small>}{comparison && <small className="tni-r-exposure">1× — Unleveraged</small>}</strong>
          <span className="tni-r-company-count">{company.count} {company.count === 1 ? 'study' : 'studies'}</span>
          <span aria-hidden="true">↗</span>
        </a>
      })}
    </div>
    {!companies.length && <div className="tni-r-empty"><p>No matches for your search.</p><button onClick={() => setLetter('All')}>{benchmark ? 'All multiples' : 'Show all letters'}</button></div>}
    {pages > 1 && <noscript>
      <div className="tni-r-company-list">
        {companies.slice(pageSize).map(company => <a key={company.symbol} href={companyHref(company)}>
          <span className="tni-r-symbol">{company.symbol}</span>
          <strong>{company.name}</strong>
        </a>)}
      </div>
    </noscript>}
    {pages > 1 && <nav className="tni-r-pagination" aria-label="Company pages"><button disabled={current === 1} onClick={() => setPage(current - 1)}>Previous</button><span>Page {current} of {pages}</span><button disabled={current === pages} onClick={() => setPage(current + 1)}>Next</button></nav>}
  </>
}

export default function ResearchExperience({ hub }: { hub: ResearchHub }) {
  const [query, setQuery] = useState('')
  const [from, setFrom] = useState<ResearchHub | undefined>()
  const items = useMemo(() => uniqueResearch(getHubItems(hub)), [hub])
  const children = researchHubs.filter((child) => child.parent === hub.path)
  const leveraged = hub.path === '/research/etfs/leveraged/'
  const leveragedFund = hub.view === 'company' && hub.parent === '/research/etfs/leveraged/'
  const singleStudy = hub.view === 'company' && hub.path.startsWith('/research/etfs/') && items.length === 1
  const isLanding = hub.view === 'landing'
  const collection = collections[hub.path]
  const isCollection = !!collection
  const [compactSearch, setCompactSearch] = useState(false)
  useEffect(() => {
    if (!isLanding && !isCollection) return
    const narrow = window.matchMedia('(max-width: 480px)')
    const update = () => setCompactSearch(narrow.matches)
    update()
    narrow.addEventListener('change', update)
    return () => narrow.removeEventListener('change', update)
  }, [isLanding, isCollection])
  const isDirectory = hub.view === 'directory' || hub.view === 'funds'
  const isIndex = hub.view === 'index'
  const leadPath = isLanding ? '/average-stock-market-return/' : hub.path === '/research/etfs/' ? '/qqqm-stock/' : undefined
  const lead = items.find(item => item.path === leadPath)
  const fundComparisons = hub.view === 'company' && hub.path.startsWith('/research/etfs/')
    ? items.filter(item => item.additionalEtfSymbols?.length)
    : []
  const topics = children.filter((child) => child.path.includes('/topics/') && getHubItems(child).length)
  const indexItems = items.filter((item) => !item.categories.includes('stock') && !item.categories.includes('etf'))
  const filtered = useMemo(() => {
    const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
    return items.filter((item) => { const text = `${item.title} ${item.description} ${item.symbol} ${item.name} ${item.categories.join(' ')} ${getResearchTopics(item).map((id) => researchTopics.find((topic) => topic.id === id)?.name || id).join(' ')}`.toLowerCase(); return words.every((word) => text.includes(word)) })
  }, [items, query])
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    setQuery(params.get('q') || '')
    const context = getHub(params.get('from') || '')
    setFrom((context?.view === 'directory' || context?.view === 'funds') && items.some((item) => context.match(item)) ? context : undefined)
    const search = getHubSearch(hub)
    document.title = search.title
    let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]')
    if (!canonical) { canonical = document.createElement('link'); canonical.rel = 'canonical'; document.head.append(canonical) }
    canonical.href = `https://tradingninvestment.com${hub.path}`
    let description = document.querySelector<HTMLMetaElement>('meta[name="description"]')
    if (!description) { description = document.createElement('meta'); description.name = 'description'; document.head.append(description) }
    description.content = search.description
  }, [hub, items])
  const breadcrumbs = from && hub.view === 'company' ? [...getResearchBreadcrumbs(from), hub] : getResearchBreadcrumbs(hub)
  const featuredPaths = isLanding ? landingFeatures : []
  const featuredPool = isLanding ? items : indexItems
  const featured = uniqueResearch([...featuredPaths.map((path) => featuredPool.find((item) => item.path === path)).filter((item): item is ResearchItem => Boolean(item)), ...sortResearch(featuredPool)]).slice(0, 2)
  const title = hub.view === 'company' ? items.find((item) => item.symbol === hub.symbol)?.name || hub.title : collection?.title ?? hub.title
  return <main className={`tni-research-experience ${isLanding ? 'tni-r-landing' : isCollection ? 'tni-r-landing tni-r-library' : leveraged ? 'tni-r-leveraged' : ''}`}>
    <div className="tni-r-inner">
      {!isLanding && !isCollection && <nav className="tni-r-breadcrumbs" aria-label="Breadcrumb">{breadcrumbs.map((crumb, index) => <span key={crumb.path}>{index > 0 && <i aria-hidden="true">/</i>}{index === breadcrumbs.length - 1 ? <span aria-current="page">{crumb.title.replace(/ Stock Intelligence$/, '')}</span> : <a href={crumb.path}>{crumb.title.replace(/ Stock Intelligence$/, '')}</a>}</span>)}</nav>}
      {leveraged && <header className="tni-r-etf-intro">
        <div>
          <span className="tni-r-kicker">TradingNInvestment · Research</span>
          <h1>{title}</h1>
          <p>Compare drawdowns, recovery times and the effect of daily leverage. Test how much one entry date changed a ten-year result.</p>
          <nav aria-label="ETF tools"><a href="/research/scanners/leveraged-etf/">Open ETF scanner →</a><a href="/research/scanners/leveraged-etf/#entry-test">Test a missed dip →</a></nav>
        </div>
        <EtfSpotlight />
      </header>}
      {leveraged && <EtfMarketLinks />}
      <header className="tni-r-hero">{leveraged ? <h2>Find a fund</h2> : <>{!isCollection && <span className="tni-r-kicker">{isLanding ? 'Original research & market intelligence' : isIndex ? 'Index intelligence' : hub.view === 'company' ? (hub.path.startsWith('/research/etfs/') ? 'Fund intelligence' : 'Company intelligence') : hub.sector ? 'Sector intelligence' : 'Research collection'}</span>}
        {isLanding ? <h1 className="tni-r-journey"><span>Data <b>→</b> Evidence <b>→</b></span><span>Research <b>→</b> <em>Decision</em></span></h1> : <h1>{title}{hub.view === 'company' && <small>{hub.symbol}</small>}</h1>}
        {!leveragedFund && <p>{isLanding ? 'Explore the market. Understand its history. Find your perspective.' : collection?.intro ?? hub.description}</p>}</>}
        {!singleStudy && <HomeSearch mode="research" value={query} onQuery={setQuery}
          placeholder={compactSearch && (isLanding || isCollection) ? 'Search by ticker or topic' : collection?.placeholder ??
            (isDirectory ? (hub.view === 'funds' ? 'Search fund name or ticker' : 'Search company name or ticker') : 'Search a company, index, ticker or topic')} />}
        {isLanding && <div className="tni-r-suggestions">Start with <a href="/research/indexes/sp-500/">S&P 500</a>{getHub('/research/stocks/nvda/') && <a href="/research/stocks/nvda/">NVIDIA</a>}<a href="/research/market-risk/">Drawdowns</a></div>}
      </header>
      {singleStudy ? <section className="tni-r-fund-feature" aria-label="Fund research">
        <StudyCard item={items[0]} eager />
      </section> : leveragedFund ? <StudyList items={filtered} /> : leveraged ? <>
        <CompanyDirectory items={items} context={hub.path} query={query} category="etf" />
        <section className="tni-r-etf-papers" aria-labelledby="etf-studies">
          <h2 id="etf-studies">Studies &amp; backtests</h2>
          {sortResearch(filtered).map(item => <a key={item.path} href={item.path}>
            <span>{item.symbol || 'Study'}</span><strong>{item.title.split(' | ')[0]}</strong><span aria-hidden="true">↗</span>
          </a>)}
          {!filtered.length && <p>No matching studies. Try a different fund or topic.</p>}
        </section>
      </> : isDirectory ? <CompanyDirectory items={items} context={hub.path} query={query} category={hub.view === 'funds' ? 'etf' : 'stock'} /> : query.trim() ? <section aria-label="Search results"><SectionTitle title="Search results" /><StudyList items={filtered} /></section> : <>
        {(hub.path === '/research/trading/' || hub.path === '/research/trading/candlestick-patterns/') && items.length > 0 && <section>
          <SectionTitle title="Published research." label={hub.path==='/research/trading/'?'Trading research':'Technical analysis'} />
          <div className="tni-r-studies">
            {sortResearch(items.filter(item=>!isFirmDetail(item))).map((item) => (
              <StudyCard key={item.path} item={item} />
            ))}
          </div>
        </section>}
        {hub.path==='/research/trading/' && <ResearchIndex items={items.filter(isFirmDetail)} />}
        {isLanding && <LatestArticles items={items} featured={lead ? [lead, ...featured] : featured} />}
        {isLanding && <ResearchIndex items={items} />}
        {lead && <section className="tni-r-fund-feature">
          <SectionTitle title={isLanding ? 'Featured article' : 'Featured study'} label={isLanding ? 'Browse indexes' : 'Fund comparison'} href={isLanding ? '/research/indexes/' : undefined} />
          <StudyCard item={lead} eager enlarge={isLanding} />
        </section>}
        {(isLanding || isIndex) && featured.length > 0 && <section>
          <SectionTitle title={isLanding ? 'A deeper perspective.' : 'Essential perspectives'} label={isLanding ? 'Featured articles' : 'Index-level research'} />
          <div className="tni-r-featured">{featured.map((item, index) => <StudyCard key={item.path} item={isLanding && item.path === '/tqqq-returns/' ? {
            ...item,
            description: 'Compare TQQQ with QLD and QQQ. In Trading Lab, test how stop losses and profit targets changed historical results after moving average crossovers and cup-with-handle breakouts.',
          } : item} eager={index === 0} enlarge={isLanding} />)}</div>
        </section>}
        {isLanding && <section><SectionTitle title="Follow your curiosity." label="Explore all research" href="/research/archive/" /><div className="tni-r-collections">{collectionPaths.map((path, index) => <a href={path} key={path}><span>0{index + 1}</span><h3>{collectionNames[index]}</h3><p>{collectionDescriptions[index]}</p><small>Explore collection ↗</small></a>)}</div><div className="tni-r-closing"><h2>Complex markets.<br />Clearer questions.</h2><p>Every path leads to the evidence.<br />Explore by index, company, or the question on your mind.</p></div></section>}
        {hub.view === 'indexes' && <section>
          <SectionTitle title={hub.path === '/research/etfs/' ? 'Browse ETFs' : 'Choose a benchmark'} />
          <div className="tni-r-hubs">
            {children.filter(child => getHubItems(child).length > 0 && (hub.path !== '/research/etfs/' ||
              ['/research/etfs/regular/', '/research/etfs/leveraged/'].includes(child.path))).map(child =>
                hub.path === '/research/indexes/' ? <BenchmarkCard key={child.path} hub={child} /> :
                  <HubCard key={child.path} hub={child} label={getResearchCompanies(getHubItems(child), 'etf').length + ' funds with research'} />)}
          </div>
        </section>}
        {isIndex && <><section><SectionTitle title="Explore the complete collection" /><div className="tni-r-hubs">{topics.length > 0 && <a className="tni-r-hub-card" href="#index-topics"><span className="tni-r-kicker">Research topics</span><h3>Index-level studies</h3><p>Returns, risk, seasonality, and market history.</p><span className="tni-r-card-footer">Choose a topic ↗</span></a>}{[['sectors/', 'Browse by sector'], ['companies/', 'Find a company'], ['studies/', 'All index studies']].map(([suffix, name]) => { const child = getHub(hub.path + suffix); return child && <HubCard key={child.path} hub={{ ...child, title: name }} label="Explore the collection" /> })}</div></section><section id="index-topics"><SectionTitle title="Start with a question." /><div className="tni-r-hubs">{topics.map((topic) => <HubCard key={topic.path} hub={topic} label={`${getHubItems(topic).length} published ${getHubItems(topic).length === 1 ? 'study' : 'studies'}`} />)}</div></section></>}
        {hub.view === 'sectors' && <section><SectionTitle title="Browse all 11 sectors" /><div className="tni-r-sectors">{researchSectors.map((sector) => { const child = children.find((child) => child.sector === sector.id); const count = child ? getResearchCompanies(getHubItems(child)).length : 0; return child && count ? <a href={child.path} key={sector.id}><h3>{sector.name}</h3><p>{count} {count === 1 ? 'company' : 'companies'} with research <span>↗</span></p></a> : <div key={sector.id}><h3>{sector.name}</h3><p>No published company studies yet</p></div> })}</div></section>}
        {fundComparisons.length > 0 && <section>
          <SectionTitle title="Fund comparisons" />
          <div className="tni-r-studies">{sortResearch(fundComparisons).map(item => <StudyCard key={item.path} item={item} />)}</div>
        </section>}
        {(hub.view === 'company' || hub.view === 'topics') && <section>
          <SectionTitle title={isCollection ? 'Explore by topic' : hub.view === 'company' ? 'Explore by question.' : 'Choose a research topic.'} />
          <div className="tni-r-hubs">
            {topics.map((topic) => <HubCard key={topic.path} hub={topic} label={studyCount(topic)} />)}
            {children.filter((child) => !child.path.includes('/topics/') && getHubItems(child).length).map((child) =>
              <HubCard key={child.path} hub={child} label={isCollection ? studyCount(child) : undefined} />)}
          </div>
          {!topics.length && !children.length && <p className="tni-r-empty">No published studies are available in this collection yet.</p>}
        </section>}
        {hub.path === '/research/trading/' && <section>
          <SectionTitle title="Explore technical analysis." label="Research collections" />
          <div className="tni-r-hubs">
            {children.map((child) => <HubCard key={child.path} hub={child} label="Candlestick research" />)}
          </div>
        </section>}

        {hub.view === 'studies' && <StudyList items={items} />}
        {hub.path === '/research/indexes/dow/' && <section className="tni-r-dow"><SectionTitle title="The original historical perspective" label="1920–1940" /><a href="/stock-market-crash-of-1929/"><img src="/wp-content/uploads/2016/03/Dow-Jones-History-1920-to-1940.jpg" alt="Original TNI Dow Jones history chart, 1920 to 1940" width="736" height="606" loading="lazy" /></a><p>The original TNI chart traces the Dow through the 1920s expansion, the 1929 peak, and the decline into 1932. Historical index levels, not total returns or present market conditions. <a href="/stock-market-historical-returns/">Explore Dow Jones annual returns →</a> <a href="/stock-market-crash-of-1929/">Explore the historical analysis ↗</a></p></section>}
      </>}
      {!isLanding && <a className="tni-r-back" href="/research/">← Back to Research</a>}
    </div>
  </main>
}
