import {buildIndustryStudy} from './industryStudy'
import daily from '../data/market/csco/daily.csv?raw'
import peers from '../data/market/csco/peers.csv?raw'
import session from '../data/market/csco/session.json'

export default buildIndustryStudy('CSCO',daily,peers,session)
