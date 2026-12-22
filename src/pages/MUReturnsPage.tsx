import {industryPage} from './IndustryReturnsPage'
import research from '../research/muStudy'
import examples from '../performance/generated/mu-examples.json'

const MUReturnsPage=industryPage(research,examples,()=>import('../data/market/mu/ranges.csv?raw'))
export default MUReturnsPage
