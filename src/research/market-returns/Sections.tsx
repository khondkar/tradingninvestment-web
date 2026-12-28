import {useRef, useEffect} from 'react'

const sections = [
  ['rolling-returns', 'Investment calculator'],
  ['return-research', 'Holdings and research tools'],
  ['historical-return-summary', 'Returns by holding period'],
  ['us-market-price-distribution', 'Annual price return distribution'],
  ['understanding-average-stock-market-return', 'Compounding and inflation'],
  ['rolling-loss-history', 'How often stocks lost money'],
  ['lost-decades', 'Lost decades'],
  ['stock-market-returns-by-year', 'Returns by year'],
  ['dividends-and-compounding', 'Dividends and compounding'],
  ['missed-market-days', 'Missing the best and worst days'],
  ['stock-return-questions', 'Investor questions in charts'],
  ['stock-market-chart-downloads', 'Chart downloads'],
  ['dow-charts', 'Original Dow Jones charts'],
  ['methodology-sources-verification', 'Sources and methods'],
]
export default function Sections(){
  const menu = useRef<HTMLDetailsElement>(null)
  useEffect(() => {
    const node = menu.current!
    function close(e: Event) {
      if (node.open && !node.contains(e.target as Node)) node.open = false
    }
    document.addEventListener('pointerdown',close)
    document.addEventListener('focusin',close)
    return () => {
      document.removeEventListener('pointerdown',close)
      document.removeEventListener('focusin',close)
    }
  },[])
  return <nav className="mr-sections" aria-label="Article sections">
    <details ref={menu} onKeyDown={e=>{
      if(e.key==='Escape'){e.currentTarget.open=false;e.currentTarget.querySelector('summary')?.focus()}
    }}>
      <summary><svg viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M2 4h16M2 10h16M2 16h16"/></svg>Sections</summary>
      <div>{sections.map(([id,title])=><a key={id} href={'#'+id} onClick={()=>{menu.current!.open=false}}>{title}</a>)}</div>
    </details>
    <a href="#rolling-returns">Calculator</a>
    <a href="#return-research">Research tools</a>
    <a href="#stock-market-returns-by-year">By year</a>
    <a className="vq-quick" href="#stock-return-questions">Investor questions</a>
    <a href="#dow-charts">Dow charts</a>
  </nav>
}
