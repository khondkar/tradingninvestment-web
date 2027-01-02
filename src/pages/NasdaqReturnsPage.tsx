import series from 'virtual:nasdaq-history'
import NasdaqReturnSections from '../components/research/NasdaqReturnSections'
import { NasdaqDistribution } from '../components/research/NasdaqDistribution'
import nasdaqAnnualReturns from '../data/charts/nasdaqAnnualReturns.json'
import nasdaqAdjustments from '../data/charts/nasdaqAdjustments.json'
import sp500AnnualReturns from '../data/charts/sp500AnnualReturns.json'
import { nasdaqAnnualReturnsConfig } from '../research/annual-returns/nasdaq'
import { annualThrough, calculateCompletedPeriodReturn } from '../research/annual-returns/calculations'
import { formatReturn, type AnnualReturnsPageData } from '../research/annual-returns/pageShared'
import GenericAnnualReturnsPage from '../templates/GenericAnnualReturnsPage'
import GenericHistoricalPriceChart from '../templates/GenericHistoricalPriceChart'
import type { TNIHistoricalPricePoint } from '../charts/tni/tniChartTypes'

const dataset = nasdaqAnnualReturns as AnnualReturnsPageData
const last20 = calculateCompletedPeriodReturn(dataset, 20)
const {risk,monthly} = series
const prices: TNIHistoricalPricePoint[] = monthly.map(({date,close}) => ({
  date, close, frequency: date === risk.through ? 'daily' : 'monthly',
}))
const annotations = risk.events.filter(e => e.loss < -30).map(e => ({
  date:e.trough, title:e.trough.slice(0,4) + ' closing low', price:e.troughClose,
  declinePct:e.loss, note:'Previous high on ' + e.peak + (e.recovery ? '. Recovered on ' + e.recovery + '.' : '.'),
}))

function HistoricalChart() {
  return <section style={{marginBottom:30, padding:'clamp(10px, 2vw, 22px)', border:'1px solid #e4ebf3', borderRadius:14, background:'#fff'}}>
    <GenericHistoricalPriceChart data={prices} config={{
      id: 'nasdaq-composite-historical-price-chart',
      title: 'Nasdaq Composite Historical Chart · 1971–' + risk.through.slice(0,4),
      subtitle: 'Monthly closing levels and the latest close through ' + risk.through + '. Logarithmic scale.',
      symbol:'^IXIC', metricLabel:'Nasdaq Composite', height:600,
      useLogScale:true, showWatermark:true, showSource:true, annotations,
      branding:{brandName:'TradingNInvestment',watermarkText:'TradingNInvestment.com | TNI Research',
        sourceLabel:'Yahoo Finance · Nasdaq Composite (^IXIC)'},
    }} />
  </section>
}

function NasdaqFAQ() {
  const {summary, current_year: latest} = dataset
  const items = [
    ['When does the Nasdaq Composite return history begin?', 'The daily closing series starts in February 1971. The first full calendar year is 1972.'],
    latest
      ? ['What is the Nasdaq Composite return this year?', 'Its price return through ' + latest.through_date + ' was ' + formatReturn(latest.return_pct) + '.']
      : ['What was the Nasdaq Composite return in ' + summary.end_year + '?', 'The full-year price return was ' + formatReturn(dataset.data.find(row => row.year === summary.end_year)!.value) + '.'],
    ['What was the average annual return?', 'The average annual price return was ' + formatReturn(summary.average_annual_return_pct) + ' across the completed years from 1972 through ' + summary.end_year + '.'],
    ['Which years had the best and worst returns?', 'The highest price return was ' + formatReturn(summary.best_year.return_pct) + ' in ' + summary.best_year.year + '. The lowest was ' + formatReturn(summary.worst_year.return_pct) + ' in ' + summary.worst_year.year + '.'],
    ['How often did the Nasdaq finish higher?', summary.positive_years + ' of ' + summary.completed_years_analyzed + ' full calendar years had positive price returns.'],
    ['Why do the three distributions cover different years?', 'Price returns start in 1972. Full years of Nasdaq Composite total returns start in 2004. Real total returns use the same dividend history adjusted for U.S. inflation.'],
    ['How long did the dot-com recovery take?', 'The March 10, 2000 closing peak was first regained on April 23, 2015, over 15 years later.'],
  ]
  return <section className="nas-faq"><small>FREQUENTLY ASKED QUESTIONS</small><h2>Nasdaq Composite returns FAQ</h2>
    {items.map(([q,a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}
    {last20 && <p id="nasdaq-20-year-average">For {last20.startYear}–{last20.endYear}, the Nasdaq’s average annual price return was <strong>{formatReturn(last20.arithmeticMeanPct)}</strong>. Its compound annual growth rate was <strong>{formatReturn(last20.annualizedReturnPct)}</strong>. Both exclude dividends.</p>}
    <p><a href="/data/nasdaq-annual-returns.csv" download>Download annual price returns (CSV)</a> · <a href="/nasdaq-monthly-returns/">Nasdaq monthly returns</a></p>
  </section>
}

export default function NasdaqReturnsPage() {
  return <GenericAnnualReturnsPage
    Body={NasdaqReturnSections}
    showStatisticsHeading={false}
    showPeriodReturns={false}
    introContent={<div className="tni-sp500-article-intro">
      <p><strong>How did the Nasdaq finish 2005 up 1.37% while investors lost purchasing power?</strong>{' '}
        Reinvesting dividends lifted the return to 2.17%. After inflation, the real total return was <strong>−1.21%</strong>.</p>
      <p>Compare annual price returns since 1972 with total and real returns since 2004. Explore the <a href="#nasdaq-price-distribution">return distribution</a>, the <a href="#nasdaq-drawdown">77.93% dot-com drawdown</a> and the <a href="#nasdaq-recovery">15-year recovery</a>.</p>
    </div>}
    config={nasdaqAnnualReturnsConfig}
    dataset={dataset}
    benchmarkDataset={sp500AnnualReturns as AnnualReturnsPageData}
    benchmarkName="S&P 500"
    assetAsOfDate={risk.through}
    adjustedReturnsThrough={nasdaqAdjustments.years.at(-1)?.date}
    benchmarkAsOfDate={annualThrough(sp500AnnualReturns)}
    beforeGrowthExplorer={<HistoricalChart />}
    afterAnnualChart={rows => <NasdaqDistribution method="price" rows={rows} />}
    afterMethodology={<NasdaqFAQ />}
  />
}
