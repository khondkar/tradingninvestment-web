import MarketReference from './MarketReference'
import ScannerLinks from './ScannerLinks'
import { marketSections } from './marketSections'
import type { ReactNode } from 'react'
import './MarketSectionNavigation.css'

// ScannerLinks provides the ETF destination and the sign-in links below.
const destinations = marketSections.filter(([href])=>!href.startsWith('/research/scanners/'))
  .map(([href,title])=>[title,href])
export default function MarketSectionNavigation({active}: {active: string}) {
  return <aside className="tni-market-sidebar"><p>STOCK MARKET TODAY</p><nav aria-label="Stock Market Today sections">{destinations.map(([label, href]) => href === '/stock-market-today/heatmap/' ? <details key={href} className="tni-scanner-group" open={active === href || undefined}><summary>Heatmap + Scanner <span aria-hidden="true">⌄</span></summary><a href={href} aria-current={href === active ? 'page' : undefined}>S&amp;P 500</a></details> : <a key={href} href={href} aria-current={href === active ? 'page' : undefined}>{label}</a>)}<ScannerLinks active={active}/></nav></aside>
}
export function MarketPageLayout({active, children}: {active: string; children: ReactNode}) {
  return <div className="tni-market-layout"><MarketSectionNavigation active={active} /><div className="tni-market-content">{children}<MarketReference/></div></div>
}
