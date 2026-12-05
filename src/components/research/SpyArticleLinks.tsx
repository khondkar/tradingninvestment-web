const monthlyReturns = "/sp-500-monthly-returns/"
const appleReturns = "/aapl-stock-yearly-return/"
const dowHistory = "/100-years-dow-jones-industrial-average-djia-events-history-chart/"

export function SpyResearchContext() {
  return (
    <aside aria-label="SPY in historical context" className="spy-research-context">
      <p>
        SPY’s yearly return can hide a sharp selloff and rebound. Explore the
        {" "}<a href={monthlyReturns}>S&amp;P 500 monthly returns</a> to see how the index moved within a year.
        Compare <a href={appleReturns}>Apple’s yearly returns</a> with SPY to see how one holding fared
        against the broader market. The <a href={dowHistory}>100-year Dow Jones history chart</a> also
        covers market declines that predate SPY.
      </p>
    </aside>
  )
}

export function SpyRelatedResearch() {
  return (
    <nav className="spy-related-research" aria-labelledby="spy-related-research-title">
      <h2 id="spy-related-research-title">Related market history</h2>
      <ul>
        <li><a href={monthlyReturns}>S&amp;P 500 monthly returns</a></li>
        <li><a href={appleReturns}>Apple (AAPL) yearly returns</a></li>
        <li><a href={dowHistory}>Dow Jones 100-year history chart</a></li>
      </ul>
    </nav>
  )
}
