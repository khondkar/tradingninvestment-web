import {sectorPublications,dowStocks} from './sector-catalog.mjs'
import fs from 'node:fs'
import {parseTreasury, riskSeries} from '../src/research/leveraged-etf/fundRisk.ts'

// Rebuild from the site's existing adjusted histories. Keep performance series out
// of the initial article bundle. A lab only requests the tickers it needs.
const root=new URL('../src/data/',import.meta.url)
const dir=new URL('../public/data/portfolio-lab/',import.meta.url)
fs.mkdirSync(dir,{recursive:true})
const read=file=>fs.readFileSync(new URL(file,root),'utf8')
const chart=name=>JSON.parse(read('charts/'+name+'.json'))
const library={}
const sectors=new Map()
for(const {symbol} of sectorPublications){
  const data=JSON.parse(read('../pages/sectors/'+symbol.toLowerCase()+'.json'))
  for(const ticker of [symbol,...data.profile.peers]){
    sectors.set(ticker,data[ticker].map(([day,,value])=>[day,value]))
  }
}
for(const {symbol} of dowStocks){
  const data=JSON.parse(read('../pages/sectors/dow/'+symbol.toLowerCase()+'.json'))
  sectors.set(symbol,data[symbol].map(([day,,value])=>[day,value]))
}
const write=(name,value)=>fs.writeFileSync(new URL(name+'.json',dir),JSON.stringify(value))
function save(symbol,rows) {
  if (library[symbol] || rows.length<2) throw Error('Invalid portfolio series '+symbol)
  const other=sectors.get(symbol)
  if(other && other[0][0]<=rows[0][0] && other.at(-1)[0]>=rows.at(-1)[0])rows=other
  const first=rows[0][1]
  const levels=rows.map(([date,price],i)=>{
    if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date))||
      (i && rows[i-1][0]>=date)||!Number.isFinite(price)||price<=0) throw Error('Invalid '+symbol+' on '+date)
    return [date,Number((price/first).toPrecision(13))]
  })
  library[symbol]={from:rows[0][0],to:rows.at(-1)[0],count:rows.length}
  write(symbol,{symbol,levels})
}
function csv(file,fields) {
  const [header,...lines]=read('market/'+file+'.csv').trim().split(/\r?\n/)
  const data=lines.map(l=>l.split(','))
  for(const [ticker,col] of Object.entries(fields)){
    const i=header.split(',').indexOf(col)
    if(i<1)throw Error('Missing '+col+' in '+file)
    const start=data.findIndex(r=>r[i])
    save(ticker,data.slice(start).map(row=>[row[0],Number(row[i])]))
  }
}
fs.copyFileSync(new URL('market/wmt/peers.csv',root),new URL('../wmt-comparison.csv',dir))
csv('wmt/peers',{XRT:'XRT',IWD:'IWD',IWN:'IWN',XLP:'XLP'})
fs.copyFileSync(new URL('market/ba/peers.csv',root),new URL('../ba-comparison.csv',dir))
csv('ba/peers',{ITA:'ITA',XAR:'XAR',PPA:'PPA'})
fs.copyFileSync(new URL('market/nvda/peers.csv',root),new URL('../nvda-comparison.csv',dir))
csv('nvda/peers',{SOXX:'SOXX',XLK:'XLK'})
fs.copyFileSync(new URL('market/dis/peers.csv',root),new URL('../dis-comparison.csv',dir))
csv('dis/peers',{XLC:'XLC',VOX:'VOX',XLY:'XLY',PEJ:'PEJ'})
fs.copyFileSync(new URL('market/ko/peers.csv',root),new URL('../ko-comparison.csv',dir))
csv('ko/peers',{VDC:'VDC',PBJ:'PBJ',VIG:'VIG'})
fs.copyFileSync(new URL('market/hd/peers.csv',root),new URL('../hd-comparison.csv',dir))
// XLY and XRT already have dedicated histories in the shared library.
csv('hd/peers',{XHB:'XHB',ITB:'ITB'})
fs.copyFileSync(new URL('market/v/peers.csv',root),new URL('../v-comparison.csv',dir))
csv('v/peers',{VFH:'VFH',IYG:'IYG'})
const financials=JSON.parse(read('../pages/xlf/history.json'))
for(const ticker of ['XLF','KBE','KRE'])save(ticker,financials[ticker].map(([day,,value])=>[day,value]))
fs.copyFileSync(new URL('market/avgo/peers.csv',root),new URL('../avgo-comparison.csv',dir))
fs.copyFileSync(new URL('market/meta/peers.csv',root),new URL('../meta-comparison.csv',dir))
fs.copyFileSync(new URL('market/mu/peers.csv',root),new URL('../mu-comparison.csv',dir))
csv('avgo/peers',{XSD:'XSD'})
fs.copyFileSync(new URL('market/csco/peers.csv',root),new URL('../csco-comparison.csv',dir))
csv('csco/peers',{VGT:'VGT',IYW:'IYW'})
fs.copyFileSync(new URL('market/cvx/peers.csv',root),new URL('../cvx-comparison.csv',dir))
csv('cvx/peers',{"XLE":"XLE","VDE":"VDE","XOP":"XOP","XES":"XES"})
fs.copyFileSync(new URL('market/unh/peers.csv',root),new URL('../unh-comparison.csv',dir))
csv('unh/peers',{"XLV":"XLV","VHT":"VHT","IHF":"IHF","XHS":"XHS"})
for(const t of ['MU','CSCO','AVGO','META','V','HD','KO','DIS','CVX','UNH','BA','WMT','CAT','XLI','NVDA','AAPL','GS','SNDK','SNXX'])csv(t.toLowerCase()+'/daily',{[t]:'Adj Close'})
csv('soxl/daily',{SOXL:'Adj Close',SMH:'SMH Adj Close',USD:'USD Adj Close'})
csv('sqqq/daily',{SQQQ:'SQQQAdjusted',PSQ:'PSQAdjusted',QID:'QIDAdjusted'})
csv('qqqm/daily',{QQQM:'QQQMAdjusted',VUG:'VUGAdjusted',SCHG:'SCHGAdjusted',IQQQ:'IQQQAdjusted'})
csv('dow/dia',{DIA:'AdjustedClose'})
const nasdaq=chart('tqqqQldQqqComparison')
for(const t of ['TQQQ','QQQ','QLD'])save(t,nasdaq.data.map(r=>[r.date,r[t.toLowerCase()]]))
for(const name of ['brkbVsSp500','crmVsSp500','ibmVsSp500','jnjVsSp500','jpmVsSp500','msVsSp500','nkeVsSp500','nvdlVsNvda','tsllVsTsla','uproVsSpy']){
  const d=chart(name+'Drawdowns')
  if(d.price_basis!=='adjusted_close')throw Error('Unexpected return basis for '+name)
  save(d.asset.replace('-','.'),d.data.map(row=>[row.date,row.asset_adjusted_close]))
  if(name==='tsllVsTsla')save('TSLA',d.data.map(r=>[r.date,r.benchmark_adjusted_close]))
  if(name==='uproVsSpy'){
    const earlier=read('market/spy/pre-upro.csv').trim().split(/\r?\n/).slice(1).map(l=>l.split(','))
    const anchor=d.data[0]
    if(earlier.at(-1)[0]!==anchor.date)throw Error('Missing shared SPY close')
    const scale=anchor.benchmark_adjusted_close/Number(earlier.at(-1)[1])
    const spy=[...earlier.slice(0,-1).map(([date,p])=>[date,Number(p)*scale]),...d.data.map(r=>[r.date,r.benchmark_adjusted_close])]
    // Disney's six-ETF comparison can be newer than the UPRO archive.
    // Append only new sessions, rebasing adjusted closes at the overlap so
    // a dividend adjustment never becomes a one-day return at the seam.
    const [header,...prices]=read('market/dis/peers.csv').trim().split(/\r?\n/)
    const col=header.split(',').indexOf('SPY')
    if(col<1)throw Error('Missing SPY in the Disney comparison')
    const updated=prices.map(line=>line.split(',')).map(row=>[row[0],Number(row[col])])
    const [end,level]=spy.at(-1)
    if(updated.at(-1)[0]>end){
      const at=updated.findIndex(([date])=>date===end)
      if(at<20)throw Error('Missing SPY overlap')
      const factor=level/updated[at][1]
      for(let i=0;i<20;i++){
        const [date,price]=updated[at-i], [prior,close]=spy.at(-1-i)
        if(date!==prior||!(Math.abs(price*factor/close-1)<0.0001))throw Error('Inconsistent SPY history on '+date)
      }
      for(const [date,price] of updated.slice(at+1))spy.push([date,price*factor])
    }
    const recent=financials.SPY.map(([day,,value])=>[day,value])
    if(recent.at(-1)[0]>spy.at(-1)[0]){
      const anchor=spy.findIndex(([day])=>day===recent[0][0])
      if(anchor<0)throw Error('SPY histories do not overlap')
      const scale=spy[anchor][1]/recent[0][1]
      save('SPY',spy.slice(0,anchor).concat(recent.map(([day,value])=>[day,value*scale])))
    }else save('SPY',spy)
  }
}
// Price a Treasury proxy only on covered sessions. A stale rate cannot stand
// in for overnight carry. No interest rate from a later close is used.
const treasury=parseTreasury(read('market/sqqq/rates.csv'))
const rates=riskSeries(nasdaq.data,'qqq',treasury)
let value=1
const cash=[]
for (const row of rates){
  if(cash.length&&row.cash===null)break
  value*=1+(row.cash??0)
  cash.push([row.date,value])
}
save('CASH',cash)
for(const [ticker,series] of sectors)if(!library[ticker])save(ticker,series)
// The day after the last observation is known only for the maintained calendar.
const dates=[...read('market/sp500/daily.csv').trim().split(/\r?\n/).slice(1).map(l=>l.slice(0,10))
  .filter(d=>d<nasdaq.data[0].date),...nasdaq.data.map(r=>r.date),nasdaq.next_session]
const ends=dates.filter((d,i)=>i+1<dates.length&&d.slice(0,7)!==dates[i+1].slice(0,7))
write('index',{library,ends,through:nasdaq.through})
console.log('Portfolio Lab histories:',Object.keys(library).length)
