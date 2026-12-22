import {buildIndustryStudy} from './industryStudy'
import daily from '../data/market/mu/daily.csv?raw'
import peers from '../data/market/mu/peers.csv?raw'
import session from '../data/market/mu/session.json'

export default buildIndustryStudy('MU',daily,peers,session)
