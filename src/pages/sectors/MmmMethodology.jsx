import {mmmPayments} from './mmmDividends.mjs'

const dollars=cents=>'$'+(cents/100).toFixed(2)
const yahoo=ticker=>'https://finance.yahoo.com/quote/'+ticker+'/history/'

// Keep the source list in the initial article HTML, independent of the selected tab.
export default function MmmMethodology({data,methods,real,date,annualCsv}){
  const {MMM,stocks,profile,charts,rates}=data
  const cash=mmmPayments(data.dist)
  const end=methods.at(-1).data_through
  const treasuryEnd=rates.trim().split('\n').at(-1).split(',')[0]
  return <section id="mmm-methodology" aria-labelledby="mmm-method-title">
    <h2 id="mmm-method-title">Data sources and methodology</h2>
    <p>Daily prices cover {date(MMM[0][0])} through {date(end)}. The first full return year is {methods[0].year}. Inflation-adjusted results end on {date(real.at(-1).date)}, the last month with CPI data in this study.</p>
    <details>
      <summary>Stock prices, benchmarks and ETF holdings</summary>
      <p>We use <a href={yahoo('MMM')}>Yahoo Finance’s 3M price history</a> and a <a href="https://github.com/jiaren19/market-data/tree/c19e6875396284f60e4b46f85a9772eea94d6fcd">dated market data archive</a>. We checked the final close against <a href="https://stockanalysis.com/stocks/mmm/history/">Stock Analysis</a>. Daily opens, highs, lows and closes reflect the provider’s corporate action adjustments.</p>
      <p>The annual price chart compares MMM with the <a href={yahoo('%5EGSPC')}>S&amp;P 500 price index</a>. The investment comparison uses adjusted closes for <a href={yahoo('SPY')}>SPY</a>, <a href={yahoo('DIA')}>DIA</a> and <a href={yahoo('XLI')}>XLI</a> on shared trading dates. Adding a ticker with a shorter history can shorten the comparison.</p>
      <p>For each ETF, multiply your investment by the fund’s weight in 3M on the holdings date. Weights change over time. The holdings reports used here are {stocks.map((f,i)=><span key={f.ticker}>{i>0?' · ':''}<a href={f.source}>{f.ticker} ({date(f.date)})</a></span>)}.</p>
    </details>
    <details>
      <summary>Price, total and real returns</summary>
      <p>Price return equals the ending close divided by the starting close, minus one. Total return uses adjusted closes to approximate reinvestment. We never add dividend cash a second time. For real returns, divide the total growth factor by the change in the <a href="https://fred.stlouisfed.org/series/CPIAUCNS">unadjusted U.S. CPI-U index</a> (ending CPI ÷ starting CPI), then subtract one.</p>
      <p>Annual periods start at the previous year’s final close. We show the incomplete year separately. Average annual return is the arithmetic mean of completed years. The calculator compounds unrounded growth factors. Its annualized rate is the ending balance divided by the initial investment, raised to the power of 1 ÷ years, minus one. Partial years count by elapsed days. Personal taxes and trading costs are excluded.</p>
      <p><a download="MMM-annual-returns.csv" href={annualCsv}>Download annual returns and cutoff dates (CSV) ↓</a></p>
    </details>
    <details>
      <summary>Solventum, cash dividends and valuation</summary>
      <p>Under <a href="https://investors.3m.com/financials/sec-filings/content/0000066740-24-000044/mmm-20240401.htm">3M’s April 2024 filing</a>, holders received one SOLV share for every four MMM shares, with cash for fractions. The <a href="#mmm-spinoff">dividend study</a> compares 11 payments on a constant number of 3M shares with a hypothetical flat quarterly payment of {dollars(cash.cents[0])}. The {dollars(cash.flat-cash.paid)} gap per share excludes SOLV, fractional-share cash and reinvestment. It measures dividend income alone.</p>
      <p>We divide the {dollars(cash.restored)} increase since the cut by the original {dollars(cash.cut)} reduction to get {cash.percent}%. See <a href="https://investors.3m.com/stock-information/dividends">3M’s payment history</a>. The dividend tab groups <a href="https://stockanalysis.com/stocks/mmm/dividend/">Stock Analysis dividends</a> by ex-date. The total-return series follows the provider’s adjustments without tracking a separate SOLV position.</p>
      <p><a href="https://stockanalysis.com/stocks/mmm/statistics/">Stock Analysis fundamentals</a> are a Dec 24, 2026 snapshot at {profile.time} ET. Trailing P/E uses the last 12 months of earnings. Forward P/E uses expected earnings. The three-year EPS growth rate is an annual forecast. Price to book divides the share price by book value per share.</p>
    </details>
    <details>
      <summary>Risk, drawdowns and recovery dates</summary>
      <p>Risk measures the largest decline from a running high in the selected total-return period. The price drawdown chart excludes dividends and can use a high before the displayed window. Recovery is the first close at or above the starting high. We count calendar days. The featured study selects the deepest completed total-return decline for which the share price also recovered later.</p>
      <p>Daily sample volatility is multiplied by √252. We deduct the latest <a href="https://fred.stlouisfed.org/series/DGS3MO">three-month Treasury yield from FRED</a> available at the prior close, prorated for calendar days over 365. The last observation is {date(treasuryEnd)}. A rate older than seven days is treated as missing.</p>
      <p>Sharpe divides mean daily excess return by its sample standard deviation. Sortino uses the root mean square of shortfalls below the Treasury return, counting other days as zero. Both ratios scale by √252. Calmar divides annualized growth by the absolute maximum drawdown.</p>
    </details>
    <details>
      <summary>Portfolio and trading backtests</summary>
      <p>The portfolio test uses common trading days. It adds contributions at month-end, then rebalances on the selected schedule. Time-weighted returns separate investment performance from deposits. The optimizer tests long-only mixes of MMM, XLI, SPY and cash in 10% steps. It ranks annualized returns under the chosen drawdown limit and tests the selected mix on later dates. Custom tickers use the TNI history library or the reader’s imported series.</p>
      <p>Trading Lab enters at the next close after a signal. The published example tests a 20-day average crossing above a 50-day average and holds for 20 sessions. The baseline applies the same exit rules to all eligible completed windows. Trades can overlap. Optional stops and targets use daily highs and lows, with gap exits at the open and the stop taking priority when the order of touches is unknown. The test excludes dividends, slippage, commissions and taxes.</p>
    </details>
    <details>
      <summary>Monte Carlo simulations and limitations</summary>
      <p>The ten-year example starts with $10,000 in MMM and no additional deposits. We draw six-month blocks of consecutive monthly total returns from {charts.sample} with replacement. The {charts.checkpoints.count.toLocaleString('en-US')} paths use seed 43210. At each date the middle 80% runs from the 10th to the 90th percentile.</p>
      <p>Trading Lab separately resamples completed trade returns with replacement. Both simulations depend on the historical sample. They can miss future losses and do not predict the next decade.</p>
    </details>
  </section>
}
