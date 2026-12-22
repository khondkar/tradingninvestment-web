import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { refreshStockBoard } from './refresh-stock-board.mjs'
import profiles from '../src/research/annual-returns/industryStocks.json' with { type:'json' }

export async function refreshIndustryStocks(through, next, cutoff, sessions, fetchSeries) {
  for (const stock of profiles) {
    await refreshStockBoard(stock, through, next, cutoff, sessions, fetchSeries)
  }
}

if (process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url))
  await refreshIndustryStocks(process.argv[2],process.argv[3],Number(process.argv[4]),process.argv.slice(5))
