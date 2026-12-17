import daily from '../../data/market/nasdaq/study.csv?raw'
import snapshot from '../../data/market/nasdaq/holdings.json'
import { parseStudy } from './nasdaqStudy'

export const common = parseStudy(daily, snapshot.through, snapshot.totalThrough)
export const treasuryThrough = snapshot.treasuryThrough
