import {industryPage} from './IndustryReturnsPage'
import research from '../research/hdStudy'
import examples from '../performance/generated/hd-examples.json'

const HDReturnsPage=industryPage(research,examples,()=>import('../data/market/hd/ranges.csv?raw'))
export default HDReturnsPage
