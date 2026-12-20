import { useEffect } from 'react'
import examples from '../../performance/generated/tqqq-strategy-examples.json'
import { date } from './IndexRiskSections'

// Keep these examples in the article, outside the tab panels. They remain
// readable before hydration, with JavaScript disabled and after changing tabs.
export default function TqqqStrategyExamples(){
  const {through,start,deposit,mix,crash,backtest,monte,optimizer}=examples
  // Client-rendered routes can mount after the browser looks up the fragment.
  useEffect(()=>{
    if(window.location.hash==='#tqqq-strategy-examples'){
      document.getElementById('tqqq-strategy-examples')?.scrollIntoView({block:'start',behavior:'instant'})
    }
  },[])
  return <section id="tqqq-strategy-examples" className="tq-library tq-examples" aria-labelledby="tqqq-examples-title">
    <div className="tq-heading">
      <h2 id="tqqq-examples-title">TQQQ Strategy Lab examples</h2>
      <a href="#tqqq-strategy-lab">Open Strategy Lab ↑</a>
    </div>
    <div className="tq-example-grid">
      <div>
        <h3>Pre-2010 simulation</h3>
        <strong>{start} fell to {crash.ending} in the 3× model</strong>
        <p>From {date(crash.from)} to {date(crash.to)}, the unleveraged <a href="https://fred.stlouisfed.org/series/NASDAQXNDX">Nasdaq-100 total return index</a> left {crash.index}.
          TQQQ had yet to launch. Our hypothetical 3× model resets daily, charges {crash.fee}% annually and borrows $2 per $1 invested at the <a href="https://fred.stlouisfed.org/series/DFF">federal funds rate</a> plus {crash.spread.toFixed(2)} percentage points.</p>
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
          We sampled matching {monte.block}-month blocks of fund returns since 2010. The sample excludes the dot-com and 2008 crashes.</p>
      </div>
      <div>
        <h3>Portfolio optimizer</h3>
        <strong>Maximum drawdown was {optimizer.drop} through {optimizer.year} and {optimizer.later} afterward</strong>
        <p>We tested {optimizer.count} mixes of TQQQ, QLD, QQQ and cash with monthly rebalancing.
          Through {optimizer.year}, {optimizer.mix} had the highest annualized return within a {optimizer.cap}% drawdown limit.
          We kept those weights for a separate test through {date(through)}.</p>
      </div>
    </div>
    <footer>Default settings · <a href="/data/tqqq-qld-qqq-comparison.csv">Fund data through {date(through)}</a> include reinvested distributions.
      Examples exclude taxes and trading costs. Historical and simulated outcomes cannot predict future returns.</footer>
  </section>
}
