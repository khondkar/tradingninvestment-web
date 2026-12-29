import { useEffect } from 'react'
import examples from '../../performance/generated/tqqq-strategy-examples.json'
import { date } from './IndexRiskSections'

// Keep these examples in the article, outside the tab panels. They remain
// readable before hydration, with JavaScript disabled and after changing tabs.
type Examples=Omit<typeof examples,'crash'>&{sampleStart?:string,crash:{from:string,to:string,ending:string,drop:string,low:string}}
export default function TqqqStrategyExamples({stock,ticker='NVDA'}:{stock?:Examples,ticker?:'DIS'|'KO'|'HD'|'CSCO'|'MU'|'META'|'AVGO'|'V'|'CVX'|'UNH'|'BA'|'WMT'|'CAT'|'NVDA'}){
  const symbol=stock?ticker:'TQQQ'
  const peers=ticker==='META'||ticker==='AVGO'||ticker==='MU'?ticker+', QQQ and SPY':['WMT','BA','DIS','KO','HD','CSCO','V','CVX','UNH'].includes(ticker)?ticker+', DIA and SPY':ticker==='CAT'?'CAT, XLI and DIA':'NVDA, SMH and QQQ'
  const prefix=symbol.toLowerCase()
  const {through,start,deposit,mix,backtest,monte,optimizer}=stock??examples
  const crash=examples.crash
  // Client-rendered routes can mount after the browser looks up the fragment.
  useEffect(()=>{
    if(window.location.hash==='#'+prefix+'-strategy-examples'){
      document.getElementById(prefix+'-strategy-examples')?.scrollIntoView({block:'start',behavior:'instant'})
    }
  },[prefix])
  return <section id={prefix+'-strategy-examples'} className="tq-library tq-examples" aria-labelledby={prefix+'-examples-title'}>
    <div className="tq-heading">
      <h2 id={prefix+'-examples-title'}>{symbol} Strategy Lab examples</h2>
      <a href={'#'+prefix+'-strategy-lab'}>Open Strategy Lab ↑</a>
    </div>
    <div className="tq-example-grid">
      <div>
        {stock?<>
          <h3>{ticker==='META'?'Facebook’s IPO year':'Pre-2010 history'}</h3>
          <strong>{start} in {symbol} ended at {stock.crash.ending}</strong>
          <p>From {date(stock.crash.from)} through {date(stock.crash.to)}, {symbol} fell {stock.crash.drop} from its high by {date(stock.crash.low)}.</p>
        </>:<>
        <h3>Pre-2010 simulation</h3>
        <strong>{start} fell to {crash.ending} in the 3× model</strong>
        <p>From {date(crash.from)} to {date(crash.to)}, the unleveraged <a href="https://fred.stlouisfed.org/series/NASDAQXNDX">Nasdaq-100 total return index</a> left {crash.index}.
          TQQQ had yet to launch. Our hypothetical 3× model resets daily, charges {crash.fee}% annually and borrows $2 per $1 invested at the <a href="https://fred.stlouisfed.org/series/DFF">federal funds rate</a> plus {crash.spread.toFixed(2)} percentage points.</p>
        </>}
      </div>
      <div>
        <h3>Portfolio backtest</h3>
        <strong>{backtest.paid} invested, {backtest.ending} at the end</strong>
        <p>We started with {start} in a {mix} portfolio on {date(backtest.from)}, added {deposit} at each month end and rebalanced monthly.
          Through {date(through)}, the largest peak-to-trough loss was {backtest.drop}, measured before counting new deposits.</p>
      </div>
      <div>
        <h3>Monte Carlo simulation</h3>
        <strong>{monte.below.toLocaleString('en-US')} of {monte.count.toLocaleString('en-US')} paths ended below {monte.paid}</strong>
        <p>With {mix}, {start} to start and {deposit} per month, the median balance after {monte.years} years was {monte.median}.
          We sampled matching {monte.block}-month blocks of {stock?peers:'fund'} returns since {stock?.sampleStart??(stock&&ticker==='BA'?2011:2010)}. The sample excludes the dot-com and 2008 crashes.</p>
      </div>
      <div>
        <h3>Portfolio optimizer</h3>
        <strong>Maximum drawdown was {optimizer.drop} through {optimizer.year} and {optimizer.later} afterward</strong>
        <p>We tested {optimizer.count} mixes of {stock?peers.replace(' and ', ', '):'TQQQ, QLD, QQQ'} and cash with monthly rebalancing.
          Through {optimizer.year}, {optimizer.mix} had the highest annualized return within a {optimizer.cap}% drawdown limit.
          We kept those weights for a separate test through {date(through)}.</p>
      </div>
    </div>
    <footer>Default settings · {stock?<>Adjusted closes through {date(through)}</>:<a href="/data/tqqq-qld-qqq-comparison.csv">Fund data through {date(through)}</a>} include reinvested distributions.
      Examples exclude taxes and trading costs. Historical and simulated outcomes cannot predict future returns.</footer>
  </section>
}
