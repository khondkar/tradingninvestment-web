import {industryPage} from './IndustryReturnsPage'
import research from '../research/avgoStudy'
import examples from '../performance/generated/avgo-examples.json'

const AVGOReturnsPage=industryPage(research,examples,()=>import('../data/market/avgo/ranges.csv?raw'))
export default AVGOReturnsPage
