import {sectors} from '../pages/sectors/catalog'
const symbols=new Set(['XLF',...sectors.map(f=>f.symbol)])
export const isSectorFund=(symbol:string)=>symbols.has(symbol)
