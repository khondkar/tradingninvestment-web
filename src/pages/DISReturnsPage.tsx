import {industryPage} from './IndustryReturnsPage'
import research from '../research/disStudy'
import examples from '../performance/generated/dis-examples.json'

const DISReturnsPage=industryPage(research,examples,()=>import('../data/market/dis/ranges.csv?raw'))
export default DISReturnsPage
