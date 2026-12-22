import {buildIndustryStudy} from './industryStudy'
import daily from '../data/market/ko/daily.csv?raw'
import peers from '../data/market/ko/peers.csv?raw'
import session from '../data/market/ko/session.json'

export default buildIndustryStudy('KO',daily,peers,session)
