import {buildIndustryStudy} from './industryStudy'
import daily from '../data/market/hd/daily.csv?raw'
import peers from '../data/market/hd/peers.csv?raw'
import session from '../data/market/hd/session.json'

export default buildIndustryStudy('HD',daily,peers,session)
