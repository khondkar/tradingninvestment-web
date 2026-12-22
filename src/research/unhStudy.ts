import {buildIndustryStudy} from './industryStudy'
import daily from '../data/market/unh/daily.csv?raw'
import peers from '../data/market/unh/peers.csv?raw'
import session from '../data/market/unh/session.json'

export default buildIndustryStudy('UNH',daily,peers,session)
