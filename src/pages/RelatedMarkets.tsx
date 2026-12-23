export default function RelatedMarkets({includeXlf=false}:{includeXlf?:boolean}) {
  return <>
    <nav aria-label="Related ETFs">
      <h3>ETFs</h3>
      {includeXlf&&<a href="/xlf-stock-price-return-holdings-and-backtests/">XLF · Financial Select Sector SPDR</a>}
      <a href="/tqqq-returns/">TQQQ · ProShares UltraPro QQQ</a>
      <a href="/qqqm-stock/">QQQM · Invesco NASDAQ 100</a>
      <a href="/spy-return-drawdown-recovery/">SPY · S&amp;P 500</a>
      <a href="/qqq-returns/">QQQ · Invesco QQQ</a>
      <a href="/qld-return-drawdown-recovery/">QLD · ProShares Ultra QQQ</a>
      <a href="/iwm-returns/">IWM · Russell 2000</a>
    </nav>
    <nav aria-label="Index returns">
      <h3>Indexes</h3>
      <a href="/sp-500-returns/">S&amp;P 500 yearly returns</a>
      <a href="/sp-500-monthly-returns/">S&amp;P 500 monthly returns</a>
      <a href="/stock-market-historical-returns/">Dow Jones yearly returns</a>
      <a href="/100-years-dow-jones-industrial-average-djia-events-history-chart/">Dow Jones 100-year chart</a>
      <a href="/nasdaq-historical-annual-returns/">Nasdaq returns</a>
      <a href="/average-stock-market-return/">Average stock market return</a>
    </nav>
  </>
}
