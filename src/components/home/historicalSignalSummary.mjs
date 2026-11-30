import record from './historicalScorecard.json' with { type: 'json' };

const { eligible, highScore } = record;
const count = new Intl.NumberFormat('en-US');
const money = new Intl.NumberFormat('en-US', {
  style: 'currency', currency: 'USD', maximumFractionDigits: 0,
});
const gain = value => (value >= 0 ? '+' : '') + value.toFixed(2) + '%';
const portfolioReturn = group => gain((group.endingValue / 10000 - 1) * 100);
const winRate = group => (group.wins / group.signals * 100).toFixed(2) + '%';
const tableRows = [
  ['Completed signals', group => count.format(group.signals)],
  ['Tickers', group => count.format(group.tickers)],
  ['Average after 15 trading days', group => gain(group.meanPct)],
  ['Finished positive', winRate],
  ['Simulated portfolio gain', portfolioReturn],
];

export const historicalSummaryHtml = `
  <div class="tni-scorecard">
    <div class="tni-scorecard-heading">
      <p>January–August 2026 · Model scores of 95–100%</p>
      <h2 id="pl-record-title">Prediction Lab signal results</h2>
    </div>
    <dl class="tni-scorecard-figures">
      <div>
        <dt>Simulated portfolio gain through August 21</dt>
        <dd>${portfolioReturn(highScore)}</dd>
        <dd class="tni-scorecard-explanation">A hypothetical $10,000 grew to <strong>${money.format(highScore.endingValue)}</strong> before trading costs.</dd>
      </div>
      <div>
        <dt>Average return per signal after 15 trading days</dt>
        <dd>${gain(highScore.meanPct)}</dd>
        <dd class="tni-scorecard-explanation">An average gain of <strong>$${(highScore.meanPct * 10).toFixed(2)} per $1,000</strong> before costs.</dd>
      </div>
    </dl>
    <p class="tni-scorecard-coverage"><strong>${count.format(highScore.signals)} completed signals</strong> across ${highScore.tickers} tickers · ${highScore.wins} finished positive (${winRate(highScore)})</p>
    <details class="tni-scorecard-comparison" open>
      <summary>Compare with all eligible buys</summary>
      <table aria-label="Historical returns by signal score">
        <thead><tr><th scope="col">Measure</th><th scope="col">All buys ≥50%</th><th scope="col">Buys ≥95%</th></tr></thead>
        <tbody>${tableRows.map(([label, format]) =>
          `<tr><th scope="row">${label}</th><td>${format(eligible)}</td><td>${format(highScore)}</td></tr>`).join('')}</tbody>
      </table>
    </details>
    <details class="tni-scorecard-method">
      <summary>How the returns were calculated</summary>
      <p>Eligible buys scored at least 50%. WDC, NVDA, CRDO, BLTE, ASML and CLF reached 95%. Signals ran January 2–July 31, 2026. First entry January 5. Last exit August 21.</p>
      <p>The simulation split $10,000 into 15 equal parts. Each day, one part bought qualifying signals in equal amounts at the next open, or stayed in cash. Positions sold at the 15th close. Proceeds were reinvested. It assumes fractional shares, no leverage, stops, cash interest, separate dividends, costs or slippage.</p>
      <p>Each signal has equal weight in the average. Median returns were ${gain(highScore.medianPct)} for the 95% group and ${gain(eligible.medianPct)} for all eligible buys. Holding periods can overlap.</p>
    </details>
  </div>`;
