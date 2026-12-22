import {industryPage} from './IndustryReturnsPage'
import research from '../research/unhStudy'
import examples from '../performance/generated/unh-examples.json'

export default industryPage(research,examples,()=>import('../data/market/unh/ranges.csv?raw'))
