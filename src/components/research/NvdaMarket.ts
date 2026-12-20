import board from '../../performance/generated/nvda-board.json'
import {matchedMarket} from '../../research/nvdaStudy'

export const nvdaMarket=matchedMarket(board.peers,board.nextSession)
