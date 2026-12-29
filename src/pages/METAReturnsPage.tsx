import {industryPage} from './IndustryReturnsPage'
import research from '../research/metaStudy'
import examples from '../performance/generated/meta-examples.json'

const METAReturnsPage=industryPage(research,examples,()=>import('../data/market/meta/ranges.csv?raw'))
export default METAReturnsPage
