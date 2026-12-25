import funds from './funds.json'

type Study = { peaks: string[], sector: string }
export const studyFor = (symbol: string) =>
  (funds as Record<string, Study | undefined>)[symbol.toLowerCase()]
export const hasStudy = (symbol: string) => !!studyFor(symbol)
