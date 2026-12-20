import {stockLab} from './StockStrategyLab'
import {earlyInvestment,periods,symbols} from '../../research/catStudy'
import {catMarket} from './CatMarket'

export default stockLab('Caterpillar',symbols,periods,catMarket,earlyInvestment)
