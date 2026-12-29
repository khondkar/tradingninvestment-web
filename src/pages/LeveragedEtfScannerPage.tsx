import { useEffect, useState } from 'react'
import { useBriefingSnapshot } from '../hooks/useBriefingSnapshot'
import MarketBenchmarkStrip from '../components/market/MarketBenchmarkStrip'
import { MarketPageLayout } from '../components/market/MarketSectionNavigation'
import { EtfDesk } from './EtfDesk'
import { EtfList } from './etf-directory/EtfList'

function viewFromUrl() {
  if (typeof window === 'undefined') return 'directory'
  const hash = location.hash.toLowerCase()
  if (hash.startsWith('#europe')) return hash
  if (['#directory', '#etf-list', '#etp-list', '#hk-list'].includes(hash)) return 'directory'
  const params = new URLSearchParams(location.search)
  const deskParams = ['q','factor','side','group','issuer','pool','minVol','minAssets','current','covered','sort','desc','compare','view']
  if (hash || deskParams.some(key => params.has(key)) || document.body.dataset.etfDirectory === 'all') return 'us'
  return 'directory'
}

export default function LeveragedEtfScannerPage() {
  const market = useBriefingSnapshot()
  const [view, setView] = useState(viewFromUrl)
  const us = view === 'us'
  useEffect(() => {
    function sync() {
      setView(viewFromUrl())
    }
    window.addEventListener('hashchange',sync)
    window.addEventListener('popstate',sync)
    return () => {
      window.removeEventListener('hashchange',sync)
      window.removeEventListener('popstate',sync)
    }
  },[])
  useEffect(() => {
    if (['#etf-list','#etp-list','#hk-list','#directory','#scanner'].includes(location.hash)) {
      document.getElementById(location.hash.slice(1))?.scrollIntoView({block:'start'})
    }
  },[view])
  return <MarketPageLayout active="/research/scanners/leveraged-etf/">
    <MarketBenchmarkStrip benchmarks={market.benchmarks} asOf={market.generated_at_et} />
    <nav id="directory" className="etf-directory-nav" aria-label="Leveraged ETFs">
      <a href="#directory" aria-current={!us?'page':undefined}>Global directory</a>
      <a href="#scanner" aria-current={us?'page':undefined}>US scanner</a>
      <a href="#etf-list">ETF list</a>
      <a href="#etp-list">ETPs</a>
    </nav>
    {!us && <EtfList scope={view}/>}
    {(us || import.meta.env.SSR) && <div id="scanner" className={us ? '' : 'etf-us-fallback'}><EtfDesk secondary={!us} /></div>}
  </MarketPageLayout>
}
