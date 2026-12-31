import {createServer} from 'vite'
import {createElement} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {historyLibrary,historyCss,breadthDownloads} from '../market-breadth-charts.mjs'

import {esc,para,table,heading,fold,reference,head,date,sign,pct,num} from './reader-shared.mjs'

// Render the actual dashboard before the first paint. The client reads the
// same dated snapshot, then refreshes quotes after the controls are mounted.
export async function renderMarketPages(root, routes) {
  const server = await createServer({
    root, configFile: false, logLevel: 'error',
    server: {middlewareMode: true, watch: null, hmr: false, ws: false},
    optimizeDeps: {noDiscovery: true},
  })
  try {
    const {readerInput} = await server.ssrLoadModule('/scripts/market-reader/reader-data.ts')
    const {default: App, prepareApp} = await server.ssrLoadModule('/src/App.tsx')
    const pages = new Map()
    for (const [pathname, name] of Object.entries(routes)) {
      await prepareApp(pathname)
      const dashboard = renderToStaticMarkup(createElement(App, {pathname}))
      const {article, meta} = marketHtml(readerInput, name)
      if (!dashboard.includes('class="sh-page') || !dashboard.includes('class="sh-tools') ||
          dashboard.split('</main>').length !== 2 || dashboard.split('<h1>').length !== 2) {
        throw new Error('Incomplete market dashboard for ' + pathname)
      }
      // Match MarketPageLayout. MarketReference reuses this exact DOM node,
      // including the tables and original chart links, when React starts.
      const html = dashboard.replace('</main>', () => '</main><div>' + article + '</div>')
      pages.set(pathname, {html, meta})
    }
    return pages
  } finally {
    await server.close()
  }
}
const byMove=(a,b)=>Math.abs(b.delta)-Math.abs(a.delta)||a.ticker.localeCompare(b.ticker)
const clock=t=>new Date(t).toLocaleTimeString('en-US',{timeZone:'America/New_York',hour:'numeric',minute:'2-digit'})+' ET'
const sessionTable=v=>table(v.label+' participation by sector',['Sector','Quoted','Up','Down','Flat','Mean return'],v.sectors.map(s=>[s.name,s.n,s.up,s.down,s.flat,pct(s.avg)]))
function movers(v){
  const stack=(kind,rows)=>table(v.label+' · '+kind,['Ticker','Company','Price','Change','Sector'],rows.map(r=>[r.ticker,r.company,'$'+num(r.price),pct(r.change_pct),r.sector]))
  const gains=v.stocks.filter(r=>r.change_pct>0).slice(0,10)
  const losses=v.stocks.filter(r=>r.change_pct<0).sort((a,b)=>a.change_pct-b.change_pct||a.ticker.localeCompare(b.ticker)).slice(0,10)
  if(!gains.length || !losses.length)return stack('10 biggest gains',gains)+stack('10 biggest declines',losses)
  return para(`${gains[0].company} (${gains[0].ticker}) led with ${pct(gains[0].change_pct)}. ${losses[0].company} (${losses[0].ticker}) fell ${num(Math.abs(losses[0].change_pct))}%. Both moves use the previous close.`)+stack('10 biggest gains',gains)+stack('10 biggest declines',losses)
}
function moversSince(d,pre,full){
  const c=pre?d.earlyMoves:d.regularMoves
  if(!c?.moves.size){
    const v=pre?d.early:d.daily
    if(!v.n)return {text:'Awaiting quotes for this session.',html:''}
    const text=`Since the previous close, ${v.up} stocks rose, ${v.down} fell and ${v.flat} were unchanged among ${v.n} quoted stocks.`
    const sorted=v.stocks.map(r=>({...r,delta:r.change_pct})).sort(byMove)
    const rows=full?sorted:sorted.filter(r=>r.delta!==0).slice(0,10)
    return {text,html:para(text)+(rows.length?table(v.label+' · Changes since the previous close',
      ['Ticker','Previous close','Price','Change'],rows.map(r=>[r.ticker,'$'+num(r.previous_close,4),'$'+num(r.price,4),pct(r.change_pct)])):'')}
  }
  const sorted=[...c.moves.values()].sort(byMove)
  const up=sorted.filter(s=>s.delta>0).length,down=sorted.filter(s=>s.delta<0).length
  const name=pre?'Premarket':'Regular session'
  const text=`From ${clock(c.start)} to ${clock(c.end)}, ${up} stocks rose, ${down} fell and ${sorted.length-up-down} were unchanged among ${sorted.length} matched stocks.`
  const rows=full?sorted:sorted.slice(0,10)
  const html=para(text)+para(`This comparison uses two prices from the same session. ${c.stale.size} listings had no newer observation. A stock can rise from the last update and still trade below its previous close.`)+table(name+' · Largest changes since the last update',['Ticker','Prior price','Later price','Since update','Vs. previous close'],rows.map(r=>[r.ticker,'$'+num(r.prior,4),'$'+num(r.price,4),pct(r.delta),pct(r.change_pct)]))
  return {text,html}
}
function heat(d,isPre){
  const pairs=d.flow.flatMap(f=>f.rows).length
  const reversals=d.flow[1].rows.length+d.flow[2].rows.length
  const focus=d.maps[isPre?0:1]
  if(!focus.rows.length)return {text:'Awaiting quotes for this period.',html:''}
  const text=!pairs?'Session reversals require matched premarket and regular quotes.':`${reversals} of ${pairs} stocks changed direction between premarket and the regular session. ${d.flow[2].rows.length} turned positive and ${d.flow[1].rows.length} turned negative.`
  const flow=!pairs?para(text):para(text)+table('Premarket to regular session',['Direction','Stocks','Share of matched stocks'],d.flow.map(g=>[g.label,g.rows.length,num(g.rows.length*100/pairs,1)+'%']))+para('Both prices are measured against the same previous close. An unchanged price, a missing session or a different prior close excludes a stock from the comparison.')
  const descriptors=focus.rows.slice(0,3).map(r=>r.ticker+' '+pct(r.change_pct)).join(', ')
  let html=fold('What changed after the open?',flow)
  for(const map of [focus,d.maps[isPre?1:0]]){
    if(!map.rows.length)continue
    html+=fold(map.label+' · Five biggest moves in each sector',para('Ranked by the size of each percentage change, regardless of direction.')+table(map.label+' moves by sector',['Sector','1','2','3','4','5'],map.groups.map(g=>[g.name,...Array.from({length:5},(_,i)=>g.rows[i]?g.rows[i].ticker+' '+pct(g.rows[i].change_pct):'—')])))
  }
  const active=new Set(d.maps.flatMap(m=>m.rows.map(r=>r.ticker)))
  const grid=focus.groups.map(g=>{
    const members=[...active].filter(t=>d.maps.find(m=>m.bySymbol.has(t)).bySymbol.get(t).sector===g.name).sort()
    return fold(g.name+' · '+members.length+' listings',table(g.name+' returns',['Ticker','Company',...d.maps.map(m=>m.label)],members.map(t=>[t,d.daily.listed.get(t)?.company||t,...d.maps.map(m=>pct(m.bySymbol.get(t)?.change_pct))])))
  }).join('')
  html+=fold('Stock returns by ticker and sector',para('Each stock appears once. A dash means the return could not be calculated for that period.')+grid)
  return {text:`${focus.label} covered ${focus.rows.length} stocks. The largest moves were ${descriptors}. ${text}`,html}
}
function sector(d){
  const [day,week,month,year]=d.sectors,keys=day.rows.map(r=>r.sector)
  const text=`${day.winners} of ${day.rows.length} sectors advanced on an equal-weight basis. ${day.rows[0].sector} led for the day at ${pct(day.rows[0].average_change_pct)}. ${year.rows[0].sector} led year to date at ${pct(year.rows[0].average_change_pct)}.`
  const head=['Sector',...d.sectors.map(s=>s.range)]
  const matrix=(title,cell)=>table(title,head,keys.map(k=>[k,...d.sectors.map(s=>cell(s,k,s.byName.get(k)))]))
  let html=fold('How did sector leadership change?',matrix('Rank by mean stock return', (s,k)=>s.ranks.get(k))+matrix('Equal-weight return',(s,k,r)=>pct(r?.average_change_pct)))
  html+=fold('How many stocks participated in each move?',matrix('Advancers as a share of quoted stocks',(s,k,r)=>r?.stocks?num(100*r.advancing/r.stocks,1)+'%':'—')+matrix('Stocks with a valid return',(s,k,r)=>r?.stocks))
  for(const s of [day,week,month,year]){
    html+=fold(s.range+' · Sector returns and dispersion',para(`${s.breadth.up} rose, ${s.breadth.down} fell and ${s.breadth.flat} finished flat. ${s.stamp}.`)+table(s.range+' by sector',['Sector','Average','Median','Up','Down','Flat','Lowest return','Highest return'],s.rows.map(r=>{
      const list=s.stocks.filter(t=>t.sector===r.sector),edge=t=>t?t.ticker+' '+pct(t.change_pct):'—'
      return [r.sector,pct(r.average_change_pct),pct(r.median_change_pct),r.advancing,r.declining,r.unchanged,edge(list[0]),edge(list.at(-1))]
    })))
  }
  return {text,html}
}
function marketHtml(d,name){
  const ov=name==='Overview',sh=name==='Sector-Health',pre=name.includes('Premarket'),updates=name.startsWith('Since-')
  const current=pre?d.early:d.daily,day=date(current.time)
  const baseline=(pre?d.earlyMoves:d.regularMoves)?.moves.size?'the last update':'the previous close'
  const title=ov?'Stock Market Today':sh?'S&P 500 Sector Health':updates?current.label+' moves since '+baseline:pre?'S&P 500 Premarket Heatmap':'S&P 500 Heatmap & Scanner'
  const label=ov?'Session breadth and top movers':sh?'Sector rankings and stock participation':updates?'Stock moves since '+baseline:'Stock returns and changes in direction'
  let info
  if(ov){
    const v=d.daily,p=d.early
    info={text:`${v.up} of ${v.n} stocks advanced in the regular session.${p.n?' In premarket trading, '+p.up+' of '+p.n+' stocks with quotes were higher.':' Premarket quotes are unavailable for this session.'}`,
    html:fold('Premarket and regular-session breadth',table('S&P 500 participation',['Session','Quoted','Up','Down','Flat','Up share'],[p,v].filter(g=>g.n).map(g=>[g.label,g.n,g.up,g.down,g.flat,num(100*g.up/g.n,1)+'%']))+sessionTable(v)+(p.n?sessionTable(p):''))+
    fold('Market benchmarks',table('Daily benchmark prices',['Symbol','Benchmark','Previous close','Price','Change'],d.benchmarks.filter(b=>b.available).map(b=>[b.symbol,b.name,'$'+num(b.previous_close),'$'+num(b.price),pct(b.change_pct)])))+
    fold('Regular session · Top gainers and losers',movers(v))+(p.n?fold('Premarket · Top gainers and losers',movers(p)):'')}
  }else if(sh)info=sector(d)
  else if(updates){info=moversSince(d,pre,true);info.html=fold('Prices and returns since '+baseline,info.html)}
  else{info=heat(d,pre);info.html+=fold('Which stocks moved most since '+baseline+'?',moversSince(d,pre,false).html)}
  const coverage=table('Stocks with valid returns',['Period','Covered','Universe','Updated in New York'],d.maps.map(m=>[m.label,m.rows.length,d.daily.expected,m.date]))
  const methods=para('Premarket and daily changes use the previous trading close. Weekly changes use the most recent close on or before seven calendar days earlier. Month and year to date start from the prior month-end and year-end closes.')+para('Every quoted stock carries equal weight in the sector average. Breadth measures how many rose, fell or were unchanged. A missing price is excluded from the denominator. Multiple share classes can count separately.')+coverage
  const source=`<p>Source · ${esc(d.source)} · ${esc(current.stamp)}. Prices may be delayed.</p><p><a href="/stock-market-breadth-today/">S&amp;P 500 market breadth at the close</a> · <a href="/stock-market-today/market-sentiment/">TNI market sentiment, AAII survey and CNN Fear &amp; Greed Index</a></p>`
  const article=reference(name,label,current.label+" · "+current.stamp+". "+info.text,info.html+fold('Coverage, return periods and calculation methods',methods)+(ov?breadthDownloads():''),source)
    .replace('</aside>',()=> (ov?historyLibrary():'')+'</aside>')
  const path=ov?'':sh?'sector-health/':'heatmap/'
  const meta=head({path,title,desc:day+' · '+info.text,dateFrom:current.time.slice(0,10),dateTo:current.time.slice(0,10),fields:ov?['Price change','Advancers','Decliners','Unchanged']:sh?['Average return','Median return','Sector rank','Breadth']:updates?['Price','Percentage change since '+baseline]:['Session price changes','Stock returns','Reversals'],topics:['S&P 500',label]})
  return {article,meta:meta+(ov?'<style>'+historyCss+'</style>':'')}
}
