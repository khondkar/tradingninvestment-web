import {parseTreasury, riskSeries} from './leveraged-etf/fundRisk.ts'
import ant from '../data/article-prices/ANT.json' with {type:'json'}

// The quote form and Risk share a session. Keep the option archive independent.
export function antMarket(csv:string) {
  const rows=ant.rows.map(([date],i)=>({
    date:String(date),ant:ant.adjusted[i],qqq:ant.adjustedPeers.QQQ[i],spy:ant.adjustedPeers.SPY[i],
  }))
  const treasury=parseTreasury(csv).filter(t=>t[0]<=ant.through)
  const [rateDate,rate]=treasury.at(-1)??[null,null]
  const recent=rateDate&&Date.parse(ant.through)-Date.parse(rateDate)<=7*86400000
  return {
    through:ant.through,
    spot:Number(Number(ant.rows.at(-1)![1]).toFixed(2)),
    rateDate,rate:recent?rate:null,
    history:{
      qqq:riskSeries(rows,'qqq',treasury),
      spy:riskSeries(rows,'spy',treasury),
      ant:riskSeries(rows,'ant',treasury),
    },
  }
}
export type AntMarket=ReturnType<typeof antMarket>
