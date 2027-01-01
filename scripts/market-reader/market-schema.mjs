// Shared public contract for the seven read-only market documents.
// Keep stable field names across navigation changes. Additions can be optional in v1.
const text={type:'string'},number={type:'number'},count={type:'integer',minimum:0}
const date={type:'string',format:'date'},instant={type:'string',format:'date-time'}
const stamp={anyOf:[date,instant]},link={type:'string',format:'uri'}
const optional=value=>({anyOf:[value,{type:'null'}]})
const list=items=>({type:'array',items})
const record=properties=>({type:'object',properties,required:Object.keys(properties)})
const direction={advancing:count,declining:count,unchanged:count}
const prices={ticker:text,priceUSD:number,changePercent:number}
const stock=record({...prices,company:text,sector:text,previousCloseUSD:number,
  previousCloseDate:optional(date),quoteDate:optional(date),quoteTime:optional(instant)})
const update={oneOf:[
  record({available:{const:false},reason:text,stocks:{type:'array',maxItems:0}}),
  record({available:{const:true},from:instant,to:instant,basis:text,matched:count,...direction,stale:count,
    stocks:list(record({...prices,previousPriceUSD:number,previousQuoteTime:instant,quoteDate:date,quoteTime:optional(instant)}))})
]}
const sector=record({sector:text,stocks:count,...direction,meanPercent:number,medianPercent:number})
const intra={session:text,population:text,quoted:count,expected:count,units:text,observedAt:instant}
const errors=record({correct:count,meanAbsoluteErrorPoints:number,meanSignedErrorPoints:number})
const sample=record({firstWeek:date,lastWeek:date,reports:count,decisive:count,switches:count,
  coreSwitchesCaught:count,core:errors,repeatPrevious:errors})
const score={trials:count,tni:count,aaii:count,cnnRule:count,alwaysUp:count,url:link}
const outcomes={weeks:count,higher:count,lower:count}
const bearishSignals=record({url:link,measure:text,all:record(outcomes),signals:list(record({name:text,...outcomes})),
  agreement:record(outcomes),byReportYear:list(record({year:text,...outcomes})),csv:link,agreementCsv:link})

const breadth=record({observedAt:instant,session:text,advancing:count,declining:count,flat:count,quoted:count})
const benchmarkPrices=list(optional(record({symbol:text,price:number,previousClose:number,change:number,changePercent:number})))
const fields={
  'market-sentiment':{
    outlook:record({observedAt:instant,votingEnds:date,estimatedBullMinusBearPoints:number}),
    breadth,benchmarkPrices,liveMarketFeed:link,liveCoreFeed:link,edition:record({breadth,benchmarkPrices}),
    refreshDueAt:optional(instant),
    outlookChange:optional(record({previousObservedAt:instant,previousEstimatePoints:number,changePoints:number})),
    surveyValidation:record({target:text,method:text,limitations:text,archive:sample,followUp:sample}),
    study:record({firstReport:date,lastReport:date,lastOutcome:date,measure:text,interpretation:text,
      overall:record(score),windows:list(record({...score,key:text,label:text,rule:text})),method:link,csv:link,bearishSignals}),
    readingType:text,usage:text
  },
  overview:{...intra,...direction,topGainers:list(stock),topDecliners:list(stock),
    premarket:optional(record({observedAt:instant,previousSession:date,sectors:list(record({sector:text,expected:count,...direction}))}))},
  heatmap:{...intra,stocks:list(stock),sinceUpdate:update,premarketSinceUpdate:update,
    stockReturnPeriods:list(record({period:text,observedAt:optional(instant),
      percentBySectorAndTicker:optional({type:'object',additionalProperties:{type:'object',additionalProperties:number}})}))},
  'sector-health':{...intra,periods:list(record({period:text,observedAt:instant,sectors:list(sector)}))},
  'stock-market-breadth-today':{observedAt:date,universe:count,session:text,
    sessions:list(record({date,n:count,up:count,flat:count,down:count})),
    averages:list(record({tradingDays:count,eligible:count,above:count,abovePercent:number,indexAverage:number})),
    newClosingExtremesVsPrior252Sessions:record({n:count,highs:count,lows:count}),
    sectorEtfPriceReturnsPercent:list(record({ticker:text,oneSession:number,fiveSessions:number,twentyOneSessions:number,ytd:number}))},
  'earnings-calendar':{units:text,asOf:date,scheduleThrough:date,
    reports:list(record({ticker:text,company:text,date,timing:text,estimatedEPS:optional(number),actualEPS:optional(number)}))},
  'leveraged-etf':{units:text,latestSession:date,
    funds:list(record({...prices,name:text,session:date,dailyTarget:optional(number),archived:{type:'boolean'}}))}
}

export function marketSchema(url){
  const common={version:{const:1},url:link,title:text,observedAt:stamp}
  const page={...common,index:link,source:text,schema:link}
  const ids=Object.keys(fields)
  const entry=record({id:{enum:ids},url:link,title:text,data:link,observedAt:stamp})
  return {$schema:'https://json-schema.org/draft/2020-12/schema',$id:url,
    title:'TradingNInvestment market data v1',
    description:'One dated index or market document. Cite url and the timestamp of the specific series. Missing values are never zero. Percent units are percentage values, not fractions.',
    oneOf:['index',...ids].map(id=>({$ref:'#/$defs/'+id})),
    $defs:{index:record({version:{const:1},schema:link,usage:text,pages:list(entry)}),
      ...Object.fromEntries(ids.map(id=>[id,record({...page,id:{const:id},...fields[id]})]))}}
}
