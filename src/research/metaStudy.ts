import {buildIndustryStudy} from './industryStudy'
import daily from '../data/market/meta/daily.csv?raw'
import peers from '../data/market/meta/peers.csv?raw'
import session from '../data/market/meta/session.json'

export default buildIndustryStudy('META',daily,peers,session)
