import {industryPage} from './IndustryReturnsPage'
import research from '../research/cvxStudy'
import examples from '../performance/generated/cvx-examples.json'

const CVXReturnsPage=industryPage(research,examples,()=>import('../data/market/cvx/ranges.csv?raw'))
export default CVXReturnsPage
