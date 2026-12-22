import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {refreshStockBoard} from './refresh-stock-board.mjs'

// Refresh the stock, candles and six funds together before publishing any files.
export const nvdaProfile={
  ticker:'NVDA', name:'NVIDIA', stockStart:'1999-01-22', commonStart:'2010-03-11',
  peers:['SMH','SOXX','XLK','QQQ','SPY','DIA'],
}

if (process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url))
  await refreshStockBoard(nvdaProfile,process.argv[2],process.argv[3],Number(process.argv[4]),process.argv.slice(5))
