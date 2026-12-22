import {industryPage} from './IndustryReturnsPage'
import research from '../research/koStudy'
import examples from '../performance/generated/ko-examples.json'

const KOReturnsPage=industryPage(research,examples,()=>import('../data/market/ko/ranges.csv?raw'))
export default KOReturnsPage
