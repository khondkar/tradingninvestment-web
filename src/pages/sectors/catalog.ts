import indexPages from './index-funds.json'
export const indexFunds=indexPages
import stockPages from './dow-catalog.json'
export const dowStocks=stockPages
export const dowCards=dowStocks.map(stock=>({...stock,...stock.card}))
// A sector becomes routable when its own entry is present.
type Publication={symbol:string,name:string,slug:string,path:string,title:string,publishedAt:string,description:string,image:string,imageAlt:string,card?:{image:string,imageAlt:string},researchCard?:{image:string,imageAlt:string,title:string,description:string}}
type Entry={publication:Publication,notes:unknown,charts:unknown}
const files=import.meta.glob<Entry>('./entries/xl*.json',{eager:true,import:'default'})
export const entries=Object.values(files)
export const sectors=entries.map(e=>e.publication)
export const sectorByPath=new Map([...sectors,...dowStocks,...indexFunds].map(f=>[f.path.slice(0,-1),f.symbol.toLowerCase()]))
