import {buildIndustryStudy} from './industryStudy'
import daily from '../data/market/avgo/daily.csv?raw'
import peers from '../data/market/avgo/peers.csv?raw'
import session from '../data/market/avgo/session.json'

export default buildIndustryStudy('AVGO',daily,peers,session)
