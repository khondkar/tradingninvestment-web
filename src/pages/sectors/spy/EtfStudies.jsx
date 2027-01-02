// Link only to published ETF studies. Ticker controls retain their original actions.
const groups=[
  ['Index ETFs',[
   ['QQQ','Nasdaq-100','/qqq-returns/'],
   ['QQQM','Nasdaq-100','/qqqm-stock/'],
   ['IWM','Russell 2000','/iwm-returns/']
  ]],
  ['Sector ETFs',[
   ['XLC','Communication services','/xlc-stock-price-return-holdings-and-backtests/'],
   ['XLU','Utilities','/xlu-stock-price-return-holdings-and-backtests/'],
   ['XLK','Technology','/xlk-stock-price-return-holdings-and-backtests/'],
   ['XLF','Financials','/xlf-stock-price-return-holdings-and-backtests/'],
   ['XLE','Energy','/xle-stock-price-return-holdings-and-backtests/'],
   ['XLP','Consumer staples','/xlp-stock-price-return-holdings-and-backtests/'],
   ['XLY','Consumer discretionary','/xly-stock-price-return-holdings-and-backtests/']
  ]],
  ['Leveraged & inverse ETFs',[
   ['QLD','Nasdaq-100','/qld-return-drawdown-recovery/'],
   ['TQQQ','Nasdaq-100','/tqqq-returns/'],
   ['SQQQ','Inverse Nasdaq-100','/sqqq-etf/'],
   ['UPRO','S&P 500','/upro-etf/'],
   ['SOXL','Semiconductors','/soxl-etf/'],
   ['AMDL','AMD','/amdl-return-drawdown-and-recovery/'],
   ['NVDL','Nvidia','/nvdl-etf/'],
   ['TSLL','Tesla','/tsll-etf/'],
   ['SNXX','SanDisk','/snxx-etf/']
  ]]
]
const articles=new Map(groups.flatMap(([,items])=>items.map(([ticker,label,path])=>[ticker,{label,href:'https://tradingninvestment.com'+path}])))
export function etfResearch(ticker){return articles.get(ticker)}
export function EtfLink({ticker,short=false,full=false}){
 const study=articles.get(ticker)
 if(!study)return null
 return <a className="gf-link" data-etf-study={ticker} href={study.href} aria-haspopup="dialog"
  title={'Read '+ticker+' research'} aria-label={ticker+' · '+study.label+' research'}>
  <b>{ticker}{!short&&!full&&' research'}</b>{full&&<span>{study.label}</span>}
  <svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
   <path d="M3.5 12.5l9-9M4.5 3.5h8v8"/>
  </svg>
 </a>
}
export function EtfStudies({tickers}){
 const relevant=[...new Set(tickers)].filter(t=>articles.has(t))
 if(!relevant.length)return null
 return <nav className="gf-articles" aria-label="Research for selected ETFs">
   {relevant.length>1&&<span>ETF research</span>}
   {relevant.map(t=><EtfLink ticker={t} key={t} short={relevant.length>1}/>)}
 </nav>
}
export function EtfDirectory(){
 return <details className="gf-library">
  <summary>Explore ETF research <span>{articles.size} funds</span>
   <svg viewBox="0 0 18 18" width="18" height="18" stroke="currentColor" strokeWidth="1.8" fill="none" aria-hidden="true"><path d="M4 7l5 5 5-5"/></svg>
  </summary>
  <nav aria-label="ETF articles by category">{groups.map(([group,items])=>
    <div key={group}><strong>{group}</strong>
     {items.map(([ticker])=><EtfLink key={ticker} ticker={ticker} full/>)}
    </div>)}</nav>
 </details>
}
