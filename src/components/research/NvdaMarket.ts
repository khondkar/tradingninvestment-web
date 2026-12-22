import {comparison} from '../../research/nvdaPeers'
import {matchedMarket} from '../../research/nvdaStudy'

export const nvdaMarket=matchedMarket(comparison.data,comparison.next_session)
