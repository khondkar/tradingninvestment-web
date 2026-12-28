import ChartActions from '../../chart-sharing/ChartActions'
const charts = [
  ['investment-growth', 'Growth of $10,000 in U.S. stocks'],
  ['price-return-distribution', 'Annual price return distribution'],
  ['inflation-and-returns', 'How inflation changed U.S. stock returns'],
  ['inflation-and-returns-email', 'Inflation and returns for email'],
  ['long-term-growth', 'Long-term growth of U.S. stocks'],
  ['holding-periods', 'Returns over 10, 20, 30 and 100 years'],
  ['loss-frequency', 'How often stocks lost money'],
  ['lost-decades', 'Which decades lost money?'],
  ['annual-returns', 'U.S. stock returns by year'],
  ['dividend-growth', 'Growth of $10,000 with reinvested dividends'],
  ['dividend-effect-email', 'Dividend reinvestment for email'],
  ['dividend-effect', 'What did reinvesting dividends add?'],
  ['missed-days-email', 'Missing the best days for email'],
  ['missed-days', 'Missing the best day each year'],
  ['investment-goal-history', 'How long did it take to double an investment?'],
  ['annual-return-target', 'Reaching an annual return target'],
  ['after-a-loss', 'What happened after a loss?'],
  ['after-three-gains', 'What followed three years of gains?'],
  ['twenty-year-loss', 'Losses over 20 years'],
  ['saving-monthly', 'Saving monthly'],
  ['million-dollar', 'Reaching $1 million'],
  ['lump-sum-timing', 'When to invest a lump sum'],
  ['wait-for-correction', 'Waiting for a correction'],
  ['calendar-drops', 'Declines within a year'],
  ['worst-start', 'The worst starting years'],
  ['thirty-year-inflation', 'Inflation over 30 years'],
  ['annual-fee', 'The cost of annual fees'],
  ['missed-best-years', 'Missing the best years'],
  ['retire-before-crash', 'Retiring before a crash'],
  ['index-comparison', 'S&P 500, Dow and Nasdaq cumulative returns'],
  ['annual-index-returns', 'Annual index price returns'],
  ['index-drawdowns', 'S&P 500 and Dow drawdowns'],
  ['total-returns', 'U.S. stock total returns'],
  ['drawdown', 'S&P 500 declines from previous highs'],
  ['holdings', 'S&P 500 holdings by sector'],
  ['real-returns', 'Inflation-adjusted U.S. stock returns'],
  ['price-returns', 'U.S. stock price returns'],
  ['recovery', 'S&P 500 close as a share of its peak'],
  ['volatility', 'S&P 500 volatility over 63 trading days'],
  ['risk', 'S&P 500 risk and rolling volatility'],
  ['portfolio-backtest', 'Portfolio backtest'],
  ['moving-averages', '20-day and 50-day moving average crossover'],
]

export default function ChartArchive() {
  return <details id="stock-market-chart-downloads" className="mr-data-table mr-chart-archive" data-no-chart-share="">
    <summary>Download {charts.length} charts as PNGs
      <svg className="mr-table-chevron" viewBox="0 0 20 20" aria-hidden="true"><path fill="none" stroke="currentColor" strokeWidth="2" d="M4 7l6 6 6-6"/></svg>
    </summary>
    <p>December 2026 edition. For a different amount or period, use the download controls on the interactive chart.</p>
    <ul>{charts.map(([name, label]) => {
      const url = '/images/research/average-stock-market-return/' + name + '.png'
      return <li key={name}><a href={url} download>
        <img src={url} alt={label} loading="lazy" decoding="async"/>
        <span>{label} ↓</span>
      </a><div className="tni-chart-tools"><ChartActions source={url} title={label} embed/></div></li>
    })}</ul>
    <a href="/images/social/average-stock-market-return-cream.png" download>Earlier article cover (PNG) ↓</a>
  </details>
}
