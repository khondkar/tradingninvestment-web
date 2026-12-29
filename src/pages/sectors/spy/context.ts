import {createContext} from 'react'

// Shared purchase controls also appear on other articles, without a SPY provider.
type Range = 'YTD' | '1Y' | '3Y' | '5Y' | '10Y' | 'ALL'
export const StudyContext = createContext<{
  selection: {amount: number}
  guideRange: Range
  set: (value: {amount: number}) => void
  setRange: (value: Range) => void
} | null>(null)
