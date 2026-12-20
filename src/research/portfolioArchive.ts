import {verifySeries, type HistorySeries, type Library} from './customPortfolio.ts'

async function read<T>(key:string, signal:AbortSignal):Promise<T> {
  const response=await fetch('/data/portfolio-lab/'+key+'.json',{signal})
  if(!response.ok)throw Error('History unavailable')
  return response.json()
}

export async function loadLibrary(signal:AbortSignal) {
  const index=await read<Library>('index',signal)
  if(!index.library||!index.ends?.length)throw Error('Missing calendar')
  return index
}

export async function loadHistory(index:Library, ticker:string, signal:AbortSignal) {
  if(!Object.hasOwn(index.library,ticker)||!/^[A-Z0-9][A-Z0-9.-]*$/.test(ticker))throw Error('Unknown ticker')
  const s=verifySeries(await read<HistorySeries>(ticker,signal))
  const {from,to,count}=index.library[ticker]
  if(s.symbol!==ticker||s.levels[0][0]!==from||s.levels.at(-1)![0]!==to||s.levels.length!==count)throw Error('Mismatched series')
  return s
}
