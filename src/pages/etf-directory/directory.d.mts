interface Entry {
  id: number
  sym: string
  name: string
  market: string
  venue: string
  ccy: string
  dir: string
  factor: number | null
  reset: string
  issuer: string
  x: string
  isin: string
  src: number
  tr: number
  candidate: boolean
  type: 'ETF' | 'ETP' | 'L&I product'
  lines: Array<{ticker: string, market: string, ccy: string, venue: string}>
}
export const lookup: string[]
export const funds: Entry[]
export function mountDirectory(host: HTMLElement, hash: string): () => void
