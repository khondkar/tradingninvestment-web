import {useMemo} from 'react'
import {DataTable} from '../FundReference'
import {annualPath, reportPath, researchData} from './researchData.mjs'
import {date, money, pc} from './study.mjs'

const day=value=><time dateTime={value}>{date(value)}</time>
export default function ResearchTables({data}){
 const {as_of,example,periods,costs}=useMemo(()=>researchData(data),[data])
 const [first,second]=periods
 return <>
  <p><a href="?amount=10000&start=2016&end=2025&view=total#spy-growth">A $10,000 investment in SPY</a> grew to <strong>{money(example.with_distributions_usd)}</strong> with dividends reinvested from 2016 to 2025. Annual returns start in {data.history[0].year}. The daily crisis tests use closes from {day(as_of.daily_start)} through {day(as_of.daily_end)}.</p>
  <nav aria-label="SPY research downloads" className="xbuttons">
   <a href={annualPath} download>Yearly returns (CSV)</a>
   <a href={reportPath}>Returns, holdings, costs and recoveries (JSON)</a>
  </nav>
  <details id="spy-correction-data">
   <summary>How long did SPY take to recover after a 10% drop?</summary>
   <p>An investor buying at the first close at least 10% below the prior peak waited <strong>{first.days_from_entry} days</strong> to break even in the 2020 sell-off and <strong>{second.days_from_entry} days</strong> in the 2022 sell-off. Select a purchase date to test it.</p>
   <DataTable caption="Buying after the first 10% decline in closing price" labels={['Purchase date','Price vs. peak','Further loss','Break-even date','Calendar days']} rows={periods.map(p=>[
    <a href={'?buy='+p.entry+'&amount=10000#spy-crisis-test'}>{day(p.entry)}</a>,pc(p.price_change_at_entry_pct),pc(p.further_loss_pct),day(p.entry_recovered),p.days_from_entry
   ])}/>
   <DataTable caption="Buying at the preceding peak" labels={['Peak','Low','Drawdown','Break-even date','Calendar days']} rows={periods.map(p=>[
    <a href={'?buy='+p.peak+'&amount=10000#spy-crisis-test'}>{day(p.peak)}</a>,day(p.low),pc(p.total_drawdown_pct),day(p.recovered),p.days_from_peak
   ])}/>
   <p>The closing price sets the purchase date. Losses and recoveries after purchase include reinvested distributions. We count calendar days from purchase to the first adjusted close at or above the purchase value after the subsequent low. These are two historical examples.</p>
  </details>
  <details id="spy-expense-data">
   <summary>How much do SPY, VOO, IVV and SPYM cost?</summary>
   <DataTable caption="Annual fund expenses on a constant $10,000 balance" labels={['Fund and issuer source','Expense ratio','Annual cost']} rows={costs.map(c=>[
    <a href={c.source}>{c.ticker}</a>,c.expense_ratio_pct+'%',money(c.annual_cost_usd,2)
   ])}/>
   <p>Expense ratios checked {day(as_of.expenses)}. Multiply the balance by the annual expense ratio. Historical fund returns already reflect these costs. Trading fees and taxes are excluded. <a href="?amount=10000&versus=VOO#spy-compare">Compare SPY and VOO</a>.</p>
  </details>
 </>
}
