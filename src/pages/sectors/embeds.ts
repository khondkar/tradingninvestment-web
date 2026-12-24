import original from '../../research/embedCatalog.json'
import {sectors,dowStocks} from './catalog'
const catalog={...original,pages:{...original.pages},graphics:{...original.graphics}}
for(const {symbol,slug,image} of [...sectors,...dowStocks]){
  const key=symbol.toLowerCase()
  Object.assign(catalog.pages,{[slug]:key})
  Object.assign(catalog.graphics,{[key]:image})
  Object.assign(catalog,{[key]:original.xlf})
}
export default catalog
