import {hasStudy} from './study/registry'
import original from '../../research/embedCatalog.json'
import {sectors,dowStocks,indexFunds} from './catalog'
const catalog={...original,pages:{...original.pages},graphics:{...original.graphics}}
for(const {symbol,slug,image} of [...sectors,...dowStocks,...indexFunds]){
  const key=symbol.toLowerCase()
  Object.assign(catalog.pages,{[slug]:key})
  Object.assign(catalog.graphics,{[key]:image})
  Object.assign(catalog,{[key]:(key==='qqq'||hasStudy(key))?[...original.xlf,'annual']:original.xlf})
}
export default catalog
