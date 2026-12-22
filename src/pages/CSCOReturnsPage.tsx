import {industryPage} from './IndustryReturnsPage'
import research from '../research/cscoStudy'
import examples from '../performance/generated/csco-examples.json'

const CSCOReturnsPage=industryPage(research,examples,()=>import('../data/market/csco/ranges.csv?raw'))
export default CSCOReturnsPage
