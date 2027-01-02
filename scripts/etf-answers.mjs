import assert from 'node:assert/strict'
import {fees} from '../src/pages/sectors/spy/fees.mjs'
import {fundCosts} from '../src/pages/sectors/study/communication.mjs'

const date=d=>new Date(d+'T12:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'})
const pct=n=>n.toFixed(2)+'%'
const usd=n=>'$'+n.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})
const weight=(stocks,tickers)=>stocks.filter(r=>tickers.includes(r.ticker)).reduce((v,r)=>v+r.weight,0)
const compound=(rows,field='rates')=>rows.reduce((v,r)=>v*(1+r[field][1]/100),1)
const link=(label,url)=>({label,url})

// The article, downloadable answers and structured descriptions share this copy.
// Year-to-date returns and the completed calendar-year windows use separate cutoffs.
export function fundAnswers(data,spy,xlc,years,valuation) {
 const {profile,stocks}=data,{key,symbol,inception,holdDate}=profile
 const broad=symbol==='SPY'
 const rows=broad?data.early.concat(data.SPY):data.XLC
 const [asOf,close]=rows.at(-1)
 const high=rows.reduce((best,r)=>r[1]>best[1]?r:best)
 const full=years.filter(r=>!r.partial)
 const last=full.at(-1),partial=years.at(-1)
 assert.equal(asOf,'2026-12-29')
 assert.equal(last.year,2025)
 assert.equal(partial.through[1],asOf)
 assert.equal(spy.profile.holdDate,xlc.profile.holdDate)
 const exDates=data.dist.filter(([d])=>d>'2025-12-31'&&d<=asOf)
 assert.equal(exDates.length,4)
 const dividends=exDates.reduce((s,[,v])=>s+v,0)
 const issuer=link('State Street',profile.issuer??profile.source)
 const facts=link(symbol+' fact sheet (PDF)','https://www.ssga.com/library-content/products/factsheets/etfs/us/factsheet-us-en-'+key+'.pdf')
 const distribution=link(symbol+' dividend history','https://stockanalysis.com/etf/'+key+'/dividend/')
 const history=link(symbol+' historical prices','https://finance.yahoo.com/quote/'+symbol+'/history/')
 const anchor=(label,section)=>link(label,'#'+key+'-'+section)
 const csv=link('Yearly data (CSV)','/data/'+key+'-yearly-returns.csv')
 const answers=[]
 const add=(topic,name,description,links,table)=>answers.push({topic,id:key+'-answer-'+topic,name,description,links,table})
 const top=stocks.slice().sort((a,b)=>b.weight-a.weight).slice(0,10)
 const total=top.reduce((s,r)=>s+r.weight,0)
 const names=['META','GOOGL','GOOG']
 const sp=weight(spy.stocks,names),xc=weight(xlc.stocks,names)
 const label=date(holdDate)
 add('profile',broad?'Is the SPY ETF the same as the S&P 500?':'What is XLC and which stocks does it track?',
   broad?'SPY is the ticker for State Street’s SPDR S&P 500 ETF Trust, launched on '+inception+'. SPX denotes the S&P 500 index. You can buy shares of SPY, which holds the underlying stocks and seeks to track that index before expenses.':
   'The XLC ETF is State Street’s Communication Services Select Sector SPDR ETF. It launched on '+inception+' and tracks the Communication Services Select Sector Index. Its S&P 500 constituents include media, interactive services and telecom companies.',
   [facts,issuer,...(broad?[link('SPX index','https://www.cboe.com/data/quotes/spx/metrics')]:[])])
 add('ytd','What was the '+symbol+' YTD return with dividends?',
  'Through '+date(asOf)+', the '+symbol+' price return was '+pct(partial.rates[0])+'. Reinvesting distributions brought the total return to '+pct(partial.rates[1])+'. Both measure the change from the Dec 31, 2025 close. The last two trading days of 2026 are outside this snapshot.',
  [anchor(symbol+' returns by year','price-return'),csv,history])
 add('holdings','How concentrated are the '+symbol+' top holdings?',
  'The '+symbol+' top 10 holdings accounted for '+pct(total)+' on '+label+'. The largest position was '+top[0].name+' at '+pct(top[0].weight)+'. '+(broad?'This study lists 25 of the 503 positions. The issuer’s daily file covers the full fund and changes over time.':'All '+stocks.length+' equity positions appear separately in the map. The company view combines share classes, including GOOG and GOOGL.'),
  [anchor(symbol+' holdings list','holdings'),link('Latest State Street holdings (XLSX)',profile.holdings??profile.source)],
  {caption:'Top 10 positions by weight · '+label,columns:['Ticker','Holding','Weight'],rows:top.map(r=>[r.ticker,r.name,pct(r.weight)])})
 add('overlap','XLC vs SPY · How much of each fund was in Meta and Alphabet?',
  'Meta and both Alphabet share classes represented '+pct(xc)+' of XLC and '+pct(sp)+' of SPY on '+label+'. Moving 20% of a SPY investment into XLC would have raised that combined exposure to '+pct(.8*sp+.2*xc)+', or '+usd(100*(.8*sp+.2*xc))+' per $10,000. The historical test uses actual fund returns as weights changed.',
  [anchor('Test a sector allocation','portfolio-impact'),link('SPY weights (XLSX)',spy.profile.source),link('XLC weights (XLSX)',xlc.profile.holdings)])
 add('dividends','What was the '+symbol+' dividend yield and how often did it pay?',
  symbol+' distributes dividends quarterly. The four distributions with 2026 ex-dividend dates totaled $'+dividends.toFixed(broad?5:3)+' per share. Dividing by the '+date(asOf)+' close of '+usd(close)+' gives a trailing distribution yield of '+pct(100*dividends/close)+'. '+(broad?'The Dec 18 ex-dividend date carries a Jan 29, 2027 payment date.':'The Dec 21 distribution was payable Dec 23. Amounts here are rounded to the nearest $0.001.')+' The total return charts assume reinvestment. Future payments may change.',
  [distribution,history,anchor('Annual distributions','video')],
  {caption:symbol+' quarterly dividend dates · 2026 ex-dividends',columns:['Ex-dividend','Payable','USD per share'],rows:exDates.map(([d,v],i)=>[date(d),date((broad?['2026-04-30','2026-07-31','2026-10-30','2027-01-29']:['2026-03-25','2026-06-24','2026-09-23','2026-12-23'])[i]),'$'+v.toFixed(broad?5:3)])})
 add('price','How far was the '+symbol+' stock price below its highest close?',
  symbol+' closed at '+usd(close)+' on '+date(asOf)+', '+pct(100*(1-close/high[1]))+' below its highest closing price of '+usd(high[1])+' on '+date(high[0])+'. This price history starts '+date(rows[0][0])+' and excludes dividends and intraday highs.',
  [history,broad?link('SPY daily prices (CSV)','/data/spy-daily.csv'):anchor('XLC price chart data','price-values')])
 add('costs','What does the '+symbol+' expense ratio cost on $10,000?',
  'At '+parseFloat(profile.fee)+'%, the annual fee on a constant $10,000 balance is '+usd(100*parseFloat(profile.fee))+' as of '+date(asOf)+'. Fund returns already reflect these expenses. Broker charges and taxes depend on the investor.',
  [anchor('Compare annual costs','expense-data'),issuer])
 const val=valuation.funds[symbol]
 add('valuation','What do the '+symbol+' P/E ratios measure?',
  'The trailing P/E was '+val.pe.toFixed(2)+'× on '+date(valuation.peObserved)+' using reported earnings. The forward P/E was '+val.forwardPE.toFixed(2)+'× on '+date(valuation.issuerDate)+' using forecast earnings. The gap depends on estimates that can change.'+(broad?' SPY assets were $'+profile.aum.toFixed(2)+' billion in the '+date(profile.valuationDate)+' fund snapshot.':''),
  [anchor('Compare fundamentals','fundamentals'),link('State Street',val.source),link('Stock Analysis','https://stockanalysis.com/etf/'+key+'/')])
 add('annual','How did inflation change '+symbol+' returns in 2025?',
  'For calendar 2025, the price gain was '+pct(last.rates[0])+'. With dividends reinvested, the gain was '+pct(last.rates[1])+'. Adjusting that total return for US consumer inflation left a gain of '+pct(last.rates[2])+' in purchasing power.',
  [anchor(symbol+' annual returns','price-return'),csv,link('CPI-U','https://fred.stlouisfed.org/series/CPIAUCNS')])
 if(broad){
  add('fees','SPY vs VOO, IVV and SPYM · Which has the lowest fee?',
   'All four track the S&P 500. On '+date(asOf)+', SPYM charged '+fees.SPYM.percent+'%, VOO and IVV charged '+fees.VOO.percent+'%, and SPY charged '+fees.SPY.percent+'%. With a constant $10,000, the SPY fee exceeded VOO’s by '+usd(100*(fees.SPY.percent-fees.VOO.percent))+' a year.',
   [anchor('Fund costs and sources','expense-data'),issuer,link('Vanguard',fees.VOO.source)])
  add('peers','SPY vs VTI · Which fund covers more US stocks?',
   'VTI tracks the broad US stock market, including small and midsize companies outside the S&P 500. SPY concentrates on the large companies in the S&P 500. Owning both still leaves exposure to many of the same large companies.',
   [issuer,link('Vanguard VTI','https://fund-docs.vanguard.com/F0970.pdf')])
  const windows=[1,2,3,4,5,10,15,20,25,30,full.length].map(n=>{
   const sample=full.slice(-n),growth=compound(sample)
   return [n+' yr',sample[0].year+'–'+last.year,pct(100*(growth**(1/n)-1)),pct(100*(growth-1)),pct(sample.reduce((s,r)=>s+r.rates[1],0)/n)]
  })
  add('horizons','What was the SPY average annual return over 5, 10 and 20 years?',
   'Through December 2025, SPY compounded at '+windows[4][2]+' over five years, '+windows[5][2]+' over ten and '+windows[7][2]+' over twenty. These are complete calendar years with dividends reinvested. The arithmetic average gives every year equal weight and ignores compounding.',
   [anchor('Change the years','growth'),csv],{caption:'SPY total returns through 2025',columns:['Period','Years','Annualized','Cumulative','Arithmetic mean'],rows:windows})
  const ten=full.slice(-10),growth=compound(ten)
  add('calculator','What would $10,000 invested in SPY have grown to?',
   'A single $10,000 investment at the end of 2015 grew to '+usd(10000*growth)+' at the end of 2025 with dividends reinvested. Use the SPY returns calculator to change the investment, starting year or ending year.',
   [anchor('Open the calculator','growth'),csv])
  add('qqq','SPY vs QQQ · Which had the higher ten-year return?',
   'From 2016 through 2025, QQQ earned '+pct(100*(compound(ten,'benchmarkRates')**.1-1))+' a year against '+pct(100*(growth**.1-1))+' for SPY with distributions reinvested. The result depends on the starting year and the funds track different indexes.',
   [anchor('Compare rolling periods','versus'),link('QQQ research','/qqq-returns/')])
  add('risk','How did SPY perform in the dot-com crash and since 2008?',
   'SPY lost '+pct(100*(1-compound(full.filter(r=>r.year>=2000&&r.year<=2002))))+' across calendar years 2000–2002. From the end of 2007 through 2025, including the 2008 crisis, it returned '+pct(100*(compound(full.filter(r=>r.year>=2008))-1))+' cumulatively with reinvestment. These are calendar returns. A drawdown measures the fall from a prior peak.',
   [anchor('Replay 2008','stress-2008'),csv])
 }else{
  const [,vox,fcom]=fundCosts(data)
  add('fees','XLC vs VOX and FCOM · How do the alternatives differ?',
   'XLC selects communication services stocks from the S&P 500. VOX and FCOM also include smaller companies. On '+date(asOf)+', a constant $10,000 cost '+usd(parseFloat(profile.fee)*100)+' a year in XLC, '+usd(vox.annual_cost_usd)+' in VOX and '+usd(fcom.annual_cost_usd)+' in FCOM.',
   [anchor('Compare the funds','compare'),link('Vanguard VOX',vox.source),link('Fidelity FCOM',fcom.source)])
  add('peers','XLC vs XLK and VOO · Where does each invest?',
   'XLC holds communication services companies such as Alphabet and Meta. XLK holds information technology companies. Both draw from the S&P 500. VOO tracks the full S&P 500, so adding XLC to VOO increases exposure to a sector already in the portfolio.',
   [anchor('Compare sector returns','compare'),link('State Street XLK',fees.XLK.source),link('Vanguard VOO',fees.VOO.source)])
 }
 return answers
}
