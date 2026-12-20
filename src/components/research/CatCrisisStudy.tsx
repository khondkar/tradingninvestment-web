import {bottom,capital,earlier,path,priceRecovery,totalRecovery} from '../../research/catCrisis'
import {money} from '../../research/leveraged-etf/tqqqStrategies'
import {date} from './IndexRiskSections'

export default function CatCrisisStudy(){
  return <section id="cat-crisis" className="tq-library tq-content" aria-labelledby="cat-crisis-title">
    <h2 id="cat-crisis-title">How much sooner did CAT recover with dividends?</h2>
    <p>A {money(capital)} purchase at the {date(path[0].date)} closing high fell to {money(bottom.total)} with dividends reinvested.
      The investment broke even <strong>{earlier} calendar days before the share price recovered</strong>. On that day, the shares alone were still worth {money(totalRecovery.price)}.</p>
    <div className="tq-scroll"><table className="tq-table">
      <thead><tr><th>Milestone</th><th>Price only</th><th>Reinvested</th></tr></thead>
      <tbody>{([['Purchase',path[0]],['Crisis low',bottom],['Total return recovered',totalRecovery],['Price recovered',priceRecovery]] as const).map(([label,row])=>
        <tr key={label}><th scope="row">{label}<br/><small>{date(row.date)}</small></th><td>{money(row.price)}</td><td>{money(row.total)}</td></tr>)}</tbody>
    </table></div>
    <p className="tq-muted">We compared <a href="https://finance.yahoo.com/quote/CAT/history/">CAT closing and adjusted prices</a> on the same dates. Recovery means the first close back at or above {money(capital)} after the low. The calculation allows fractional shares and excludes taxes and fees.</p>
    <a href="#cat-calculator">Try another purchase date →</a>
  </section>
}
