import {stockExamples} from './stockExamples'
import {market,symbols,periods,earlyInvestment} from './wmtStudy'

export function buildWmtExamples(){
  return stockExamples(symbols,market.through,market.sessions,periods,earlyInvestment)
}
