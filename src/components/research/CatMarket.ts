import board from '../../performance/generated/cat-board.json'
import {matchedMarket} from '../../research/catStudy'

export const catMarket=matchedMarket(board.peers,board.nextSession)
