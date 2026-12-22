import {buildIndustryStudy} from './industryStudy'
import daily from '../data/market/cvx/daily.csv?raw'
import peers from '../data/market/cvx/peers.csv?raw'
import session from '../data/market/cvx/session.json'

export default buildIndustryStudy('CVX',daily,peers,session)
