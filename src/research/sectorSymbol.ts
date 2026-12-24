import {sectors,dowStocks} from '../pages/sectors/catalog'
const symbols=new Set(['XLF',...sectors.map(f=>f.symbol)])
export const isSectorFund=(symbol:string)=>symbols.has(symbol)

export const isDowBoard=(symbol:string)=>dowStocks.some(p=>p.symbol===symbol)
