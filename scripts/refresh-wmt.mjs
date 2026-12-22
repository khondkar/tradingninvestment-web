import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { refreshStockBoard } from './refresh-stock-board.mjs'

const settings = {
  ticker:'WMT', name:'Walmart', stockStart:'1980-01-02',
  peers:['SPY','DIA','XRT','IWD','IWN','XLP'], commonStart:'2006-06-22',
}
export function refreshWmt(...args) {
  return refreshStockBoard(settings,...args)
}
if (process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url))
  await refreshWmt(process.argv[2],process.argv[3],Number(process.argv[4]),process.argv.slice(5))
