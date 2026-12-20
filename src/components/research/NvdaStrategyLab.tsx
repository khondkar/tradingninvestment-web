import {stockLab} from './StockStrategyLab'
import {earlyInvestment,periods,symbols} from '../../research/nvdaStudy'
import {nvdaMarket} from './NvdaMarket'

export default stockLab('NVIDIA',symbols,periods,nvdaMarket,earlyInvestment)
