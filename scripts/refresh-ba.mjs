import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { refreshStockBoard } from './refresh-stock-board.mjs'

const settings = {
  ticker:'BA', name:'Boeing', stockStart:'1980-01-02',
  peers:['SPY','DIA','XLI','ITA','XAR','PPA'], commonStart:'2011-09-29',
}
export function refreshBa(...args) {
  return refreshStockBoard(settings,...args)
}
if (process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url))
  await refreshBa(process.argv[2],process.argv[3],Number(process.argv[4]),process.argv.slice(5))
