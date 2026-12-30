import type {ReactElement,ReactNode} from 'react'
import type {StockAnnualReturnsPageProps} from '../../../templates/StockAnnualReturnsPage'
import type {QuoteSeries} from '../../../research/annual-returns/quoteSeries'

export default function NvdaStudy(props:{
  config:StockAnnualReturnsPageProps['config']
  methods:NonNullable<StockAnnualReturnsPageProps['returnMethodsData']>
  real:NonNullable<StockAnnualReturnsPageProps['study']>['real']
  series:QuoteSeries
  board:ReactElement
  details:ReactNode
  dates:ReactNode
  price:ReactNode
  children:ReactNode
}):ReactElement
