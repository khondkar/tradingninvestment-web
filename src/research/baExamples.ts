import {stockExamples} from './stockExamples'
import {market,symbols,periods,earlyInvestment} from './baStudy'

export function buildBaExamples(){
  return stockExamples(symbols,market.through,market.sessions,periods,earlyInvestment)
}
