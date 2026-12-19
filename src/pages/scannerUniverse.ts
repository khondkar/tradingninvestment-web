import charts from './leveraged-etf-previews.json'
import tqqq from '../data/market/tqqq/session.json'
import directory from './leveraged-etf-candidates.json'
import snapshot from './leveraged-etf-daily-metrics.json'
import saved from './four-etf-metrics.json'
import { scannerResearchProfiles as profiles } from './scannerResearchProfiles'
import { objective, formatTarget } from './leveragedTargets'

export const previews:Record<string,{from:string;to:string;values:(number|null)[]}>=charts.preview
export const archives:Record<string,{kind:string;source:string;notice:string}>=charts.archive
const archivedNames:Record<string,string>={PASS:'Direxion Daily Consumer Discretionary Bear 3X Shares',AMDS:'GraniteShares 1x Short AMD Daily ETF'}
export const session = [tqqq.through,...Object.values(snapshot.funds).map(v => v.sessionDate || '')].sort().at(-1)!
export const dateLabel = (iso?:string|null,year=false) => iso ? new Date(iso.slice(0,10)+'T12:00:00Z').toLocaleDateString('en-US',
  {timeZone:'UTC',month:'short',day:'numeric',year:year?'numeric':undefined}) : '—'
export const snapshotTime = snapshot.updatedAt
const aliases:Record<string,string> = {
  SpaceX:'SPCX Space Exploration Technologies', P:'Everpure Pure Storage',
  NVDA:'NVIDIA', AMD:'Advanced Micro Devices', TSLA:'Tesla', GOOG:'Alphabet Google', GOOGL:'Alphabet Google',
  AMZN:'Amazon', SNDK:'SanDisk', MSFT:'Microsoft', AAPL:'Apple', COIN:'Coinbase', AVGO:'Broadcom', MU:'Micron',
  MSTR:'MicroStrategy', NFLX:'Netflix', INTC:'Intel', PLTR:'Palantir', META:'Facebook', HOOD:'Robinhood',
  'S&P 500':'SP500 SPY', 'Nasdaq-100':'nasdaq100 QQQ', 'Russell 2000':'IWM', 'Dow Jones Industrial Average':'DJIA DIA',
  'NYSE Semiconductors':'chips semis semiconductor SOXX', '20+ year US Treasuries':'treasury TLT', '7–10 year US Treasuries':'treasury'
}
const normalize = (s:string)=>s.toLowerCase().replace(/×/g,'x').replace(/[^a-z0-9.]/g,'')
type Quote = {price:number|null;volume:number|null;changePct:number|null;sessionDate:string|null;aum:number|null;expenseRatioPct:number|null;fundAsOf:string|null}
const prices:Record<string,Quote>={...snapshot.funds}
// The article has its own session check. Keep quote, change and volume on the
// same day when the bulk feed retains an older TQQQ close.
if(tqqq.through>(prices.TQQQ?.sessionDate??'')){
  prices.TQQQ={...prices.TQQQ,sessionDate:tqqq.through,price:tqqq.close,volume:tqqq.volume,
    changePct:(tqqq.close/tqqq.previous-1)*100}
}
const extras:Record<string,{expenseRatioPct:number|null;asOf:string;aumBillion:number|null;lastVolumeMillion:number|null;lastVolumeDate:string|null;avgVolumeMillion:number|null;avgVolumePeriod:string|null;sources:string[]}>=saved

export const universe = directory.map(entry=>{
  const {ticker}=entry
  const fund=objective(ticker)
  const archive=archives[ticker]
  const preview=previews[ticker]
  const research=profiles[ticker]?.canonicalPath ?? (ticker==='SNXX'?'/snxx-etf/':ticker==='QQQM'?'/qqqm-stock/':null)
  const d=prices[ticker], e=extras[ticker]
  const exposure=fund?.exposure || (ticker==='QQQM'?'Nasdaq-100 · 1× benchmark':'Unclassified')
  const issuer=fund?.issuer || ''
  const group=fund?.category || 'Other'
  const target=fund?.target ?? null
  const name=archivedNames[ticker] || profiles[ticker]?.name || (entry.name!==ticker?entry.name:fund?issuer+' '+exposure+' '+formatTarget(fund.target):ticker)
  const search=normalize([ticker, exposure, aliases[exposure],issuer, group,name,archive && ("archived "+archive.kind),entry.name,entry.exposure,
    target && formatTarget(target),target ? target<0?'inverse bear short':'long bull':''].join(' '))
  const end=preview?.values.at(-1),prior=preview?.values.at(-2)
  const useArchive=!!archive&&!!end
  const sameSession=!useArchive||d?.sessionDate===preview.to
  return {ticker, name, exposure, issuer, group, target, source:fund?.url, research, search,archive,preview,
    price:useArchive?end:d?.price??null,
    change:useArchive?(prior?(end/prior-1)*100:null):d?.changePct??null,
    date:useArchive?preview.to:d?.sessionDate??null,
    volume:sameSession?d?.volume??(e?.lastVolumeMillion==null?null:e.lastVolumeMillion*1e6):null,
    volumeAsOf:d?.volume!=null?d.sessionDate:e?.lastVolumeDate,
    aum:d?.aum??(e?.aumBillion==null?null:e.aumBillion*1e9), assetsAsOf:d?.aum!=null?d.fundAsOf:e?.asOf,
    fee:d?.expenseRatioPct??e?.expenseRatioPct??null, feeAsOf:d?.expenseRatioPct!=null?d.fundAsOf:e?.asOf,
    extra:e}
})
export type Fund=typeof universe[number]
export type SortKey='ticker'|'target'|'exposure'|'price'|'volume'|'change'|'aum'|'fee'|'research'|'issuer'|'name'
export const dailyFunds=universe.filter(f=>f.target!=null)
export const filters = {q:'', side:'All',factor:'',group:'',issuer:'',current:false,covered:false,minVol:'',minAssets:'',pool:'daily',sort:'research' as SortKey,desc:true}
export type Screen=typeof filters
export const pinned=['TQQQ','SOXL','SQQQ','QLD','UPRO','NVDL','TSLL','AMDL','SNXX']
export function matches(screen:Screen){
  const terms=screen.q.trim().split(/\s+/).filter(Boolean)
  const found=universe.filter(f=>{
    if(screen.pool==='daily' && !f.target)return false
    if(screen.side==='Inverse' && !(f.target && f.target<0))return false
    if(screen.side==='Long' && !(f.target && f.target>0))return false
    if(screen.group && screen.group!==f.group || screen.issuer && screen.issuer!==f.issuer)return false
    if(screen.factor && Math.abs(f.target??0)!==Number(screen.factor))return false
    if(screen.covered && !f.research || screen.current && (f.date!==session || f.price===null))return false
    if(screen.minVol && (f.volume??-1)<Number(screen.minVol) || screen.minAssets && (f.aum??-1)<Number(screen.minAssets))return false
    return terms.every(t=>/^[-+]?\d+(?:\.\d+)?[x×]$/i.test(t)
      ? (t.startsWith('-')||t.startsWith('+') ? f.target : Math.abs(f.target??0))===Number(t.slice(0,-1))
      : f.search.includes(normalize(t)))
  })
  const key=screen.sort
  const priority=(f:Fund)=>f.research?10-pinned.indexOf(f.ticker):0
  return found.sort((a,b)=>{
    if(screen.q){
      const exact=screen.q.trim().toUpperCase()
      const diff=Number(b.ticker===exact)-Number(a.ticker===exact)
      if(diff)return diff
    }
    const x=key==='research'?priority(a):a[key],y=key==='research'?priority(b):b[key]
    if(x==null||y==null)return Number(x==null)-Number(y==null)||a.ticker.localeCompare(b.ticker)
    const cmp=typeof x==='number'&&typeof y==='number'?x-y:x.toString().localeCompare(y.toString(),'en')
    return cmp*(screen.desc?-1:1)||(key==='research'?(b.volume??-1)-(a.volume??-1):0)||a.ticker.localeCompare(b.ticker)
  })
}
export function toCsv(rows:Fund[]){
  const records=[['Symbol','Issuer','Exposure','Daily multiple','Close USD','Session','Change %','Volume','Volume date','Assets USD','Assets date','Fee %','Fee date','Target source','TNI research','Chart through','Price source','Archived'],
    ...rows.map(f=>[f.ticker,f.issuer,f.exposure,f.target,f.price,f.date,f.change,f.volume,f.volumeAsOf,f.aum,f.assetsAsOf,f.fee,f.feeAsOf,f.source,f.research&&'https://tradingninvestment.com'+f.research,f.preview?.to,f.archive?.source??'https://finance.yahoo.com/quote/'+f.ticker+'/history/',f.archive?'Yes':'No'])]
  return records.map(r=>r.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(',')).join('\r\n')
}
