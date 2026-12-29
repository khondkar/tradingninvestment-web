import type { AnnualReturnsAssetConfig } from './types'
import { kamalResearchAuthor } from '../author'
import profiles from './industryStocks.json'

export type IndustryTicker='MU'|'CSCO'|'META'|'AVGO'|'V'|'HD'|'KO'|'DIS'|'CVX'|'UNH'
export function stockProfile(symbol:IndustryTicker){
  const profile=profiles.find(p=>p.ticker===symbol)
  if(!profile)throw Error('Missing research profile for '+symbol)
  return profile
}
export function industryConfig(symbol:IndustryTicker):AnnualReturnsAssetConfig{
  const item=stockProfile(symbol)
  const key=symbol.toLowerCase()
  const slug=key+'-stock-price-returns-risk-backtests'
  const {name}=item
  return {
    symbol,name,shortName:name,slug,startYear:Number(item.stockStart.slice(0,4))+1,
    author:kamalResearchAuthor,canonicalPath:'/'+slug+'/',embedPath:'/embed/'+slug+'/',
    csvPath:'/data/'+key+'-annual-returns.csv',
    publicData:{
      annualMeasures:['Price return (%)','Total return with dividends reinvested (%)','Inflation-adjusted total return (%)'],
      comparison:{path:'/data/'+key+'-comparison.csv',firstDate:item.commonStart,section:key+'-compare',symbols:[symbol,...item.peers]},
    },
    returnType:name+' Price Return',sourceLabel:'Yahoo Finance — '+name+' ('+symbol+')',
    categories:symbol==='CSCO'?['stock','sp500','djia','nasdaq']:(symbol==='AVGO'||symbol==='MU'||symbol==='META')?['stock','sp500','nasdaq']:['stock','sp500','djia'],newsSymbols:[symbol],
    chart:{
      id:key+'-historical-annual-returns',title:name+' Historical Annual Returns by Year',
      rangeSubtitleSuffix:'Interactive '+name+' price-return history.',metricLabel:'Annual price return',
      positiveLabel:'Positive year',negativeLabel:'Negative year',height:540,
    },
    seo:{
      title:item.title,
      h1:symbol!=='UNH'?item.title:name+' ('+symbol+') Stock Price, Returns, Risk & Backtests',
      researchUpdated:symbol==='META'?'2026-12-29':'2026-12-22',description:item.summary,
      socialTitle:symbol==='CVX'||symbol==='UNH'?item.question:item.title,socialDescription:item.summary,socialImage:'/images/social/'+key+'-study-og.png',
    },
  }
}
