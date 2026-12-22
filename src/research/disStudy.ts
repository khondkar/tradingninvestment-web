import {buildIndustryStudy} from './industryStudy'
import daily from '../data/market/dis/daily.csv?raw'
import peers from '../data/market/dis/peers.csv?raw'
import session from '../data/market/dis/session.json'

export default buildIndustryStudy('DIS',daily,peers,session)
