import {buildIndustryStudy} from './industryStudy'
import daily from '../data/market/v/daily.csv?raw'
import peers from '../data/market/v/peers.csv?raw'
import session from '../data/market/v/session.json'

export default buildIndustryStudy('V',daily,peers,session)
