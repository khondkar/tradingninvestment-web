import {industryPage} from './IndustryReturnsPage'
import research from '../research/vStudy'
import examples from '../performance/generated/v-examples.json'

const VReturnsPage=industryPage(research,examples,()=>import('../data/market/v/ranges.csv?raw'))
export default VReturnsPage
