// Use the same filters and denominators as the interactive pages.
import snapshot from '../../src/data/market-today/briefing.json'
import {overviewData} from '../../src/components/market/overviewData'
import {sectorData} from '../../src/components/market/sectorData'
import {readMap, pairStocks, flowLabels, timeframes} from '../../src/components/market/heatData'
import {compareUpdates} from '../../src/components/market/updateData'
import type {MarketTodaySnapshot} from '../../src/hooks/useMarketTodaySnapshot'

const d = snapshot as unknown as MarketTodaySnapshot
const us=overviewData(d,false)
const early=overviewData(d,true)
const pairs=pairStocks(us,early.time,us.time)
export const readerInput={
  daily:us,early,source:d.source,benchmarks:d.benchmarks,
  flow:pairs.map((rows,i)=>({label:flowLabels[i],rows})),
  sectors:sectorData(d).groups,
  maps:timeframes.map(t=>readMap(d,t.key)),
  regularMoves:compareUpdates(d,false),earlyMoves:compareUpdates(d,true)
}
