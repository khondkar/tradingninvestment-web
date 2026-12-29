import ChartEmbedAction from './ChartEmbedAction'
import {useState} from 'react'
import {cash,day,change} from '../../research/industryCase'
import type {IndustryStudy} from '../../research/industryStudy'
import nasdaq from '../../data/market/nasdaq/holdings.json'
import dow from '../../data/market/dow/holdings.json'
import {marketCapVideoUrl,marketCapEmbedUrl,marketCapPublication} from '../../research/market-cap-towers/publication'
import {createStockPanels} from './StockBoardPanels'
import PerformanceComparison from './PerformanceComparison'

export function industrySections(r:IndustryStudy){
  const {profile,key,symbol,market,stock,comparison,benchmarks}=r
  const image='/images/social/'+key+'-study-og.png'
  const funds=Object.entries(profile.weights).filter((p):p is [string,number]=>typeof p[1]==='number')
  const index=symbol==='AVGO'||symbol==='MU'||symbol==='META'?nasdaq:dow
  const indexRow=index.holdings.find(row=>row.ticker===symbol)
  if(!indexRow&&symbol!=='MU')throw Error('Missing index holding for '+symbol)
  const holdings=[
    ...funds.map(([name,weight])=>({name,weight,date:profile.weightsAsOf,
      path:'https://www.ssga.com/us/en/intermediary/library-content/products/fund-data/etfs/us/holdings-daily-us-en-'+name.toLowerCase()+'.xlsx'})),
    ...(indexRow?[{name:index===nasdaq?'Nasdaq Composite':'Dow Jones',weight:indexRow.weight,date:index.asOf,
      path:index===nasdaq?'/nasdaq-historical-annual-returns/#nasdaq-holdings':'/stock-market-historical-returns/#dow-holdings'}]:[]),
  ]
  const {Holdings}=createStockPanels({
    assets:[key,profile.peers[1].toLowerCase(),'spy'],company:profile.name,market,stock,holdings,funds:funds.map(([name])=>name),
    holdingNote:'The 10 ETF weights come from State Street. Each fund link downloads its latest holdings, which may differ from this snapshot.',
    videos:[],comparisonNote:'',
  })
  const films=[
    ...profile.films.map(([id,title,detail])=>({title,detail,url:'https://youtu.be/'+id,embed:'https://www.youtube-nocookie.com/embed/'+id})),
    {title:'The ten largest U.S. companies by decade',detail:'TNI follows market leaders across decades.',url:marketCapVideoUrl,embed:marketCapEmbedUrl},
  ]
  function Videos({visible}:{visible:boolean}){
    const [selected,select]=useState(0)
    const film=films[selected]
    return <section id={key+'-video'} className="tq-content">
      <h2>{profile.name} video research</h2>
      {visible&&<iframe className="tq-player" title={film.title} src={film.embed} referrerPolicy="strict-origin-when-cross-origin" allowFullScreen/>}
      {films.map((f,i)=><article key={f.url} className="tq-film">
        <button type="button" aria-pressed={i===selected} onClick={()=>select(i)}>▶ {f.title}</button>
        <p>{f.detail}</p><a href={i===films.length-1?marketCapPublication.path:profile.issuer}>{i===films.length-1?'Read the study':symbol+' stock information'} →</a> · <a href={f.url} target="_blank" rel="noopener">YouTube ↗</a>
      </article>)}
    </section>
  }
  function Compare(){
    return <section id={key+'-compare'} aria-label={profile.name+' and six ETFs'}>
      <PerformanceComparison dataset={comparison} defaults={benchmarks} id={key+'-etfs'} prefix={key} symbol={symbol}
        title={profile.name+' vs. six ETFs'}
        introduction={'Start with the S&P 500 (SPY) and '+(profile.peers[1]==='QQQ'?'Nasdaq-100 (QQQ). ':'Dow (DIA). ')+profile.angle}
        growthNote={'Prices reflect reinvested dividends. Some funds also own '+profile.name+' shares.'}
        downloads={(custom,through)=><>
          <div className="tni-nasdaq-downloads">
            <a className="tni-nasdaq-download" href={'/data/'+key+'-comparison.csv'} download>Download {symbol} and six ETFs (CSV)</a>
            <a className="tni-nasdaq-download" href={image} download>Download study chart (PNG)</a>
          </div>
          <p className="tni-nasdaq-note">Yahoo Finance adjusted closes through {through}. {custom?'The CSV covers the original seven tickers. ':''}All seven share trading dates from {day(comparison.first_date)}.</p>
        </>}/>
    </section>
  }
  return {Holdings,Videos,Compare,videoCount:films.length}
}

export function IndustryStory({research:r}:{research:IndustryStudy}){
  const {symbol,profile,story,key}=r
  const {first,pivot,last,path}=story
  const compareFunds=symbol!=='KO'&&symbol!=='CVX'&&symbol!=='CSCO'&&symbol!=='MU'
  const [index,pick]=useState(symbol==='CVX'||symbol==='UNH'?path.findIndex(p=>p===pivot):path.length-1)
  const selected=path[index]
  const columns=symbol==='CSCO'?['Price only','Total','Real']:compareFunds?[symbol,profile.peers[2],'SPY']:['Price only','Reinvested']
  const values=(row:typeof first)=>'realValue' in row?[cash(row.priceValue),cash(row.totalValue),row.realValue==null?'—':cash(row.realValue)]:
    compareFunds&&'sectorValue' in row?[cash(row.totalValue),cash(row.sectorValue),cash(row.marketValue)]:
    [cash(row.priceValue),cash(row.totalValue)]
  const recoveries='recoveries' in story?story.recoveries??[]:[]
  const labels={
    MU:['2000 peak','2008 low','Total recovery','Price recovery','Next session','2022 low','Back above'],
    CSCO:['2000 peak','2002 low','Total recovery','Price recovery','Real recovery','Nov 2026'],
    AVGO:['Merger close','2020 peak','2020 low','Recovery','Five years','Ten years'],
    META:['2021 peak','2022 low','End of 2022','End of 2023','Recovery'],
    V:['First close','One year','Five years','Ten years'],
    HD:['2007 peak','2009 low',...recoveries.map(({asset})=>asset+' recovery'),'Five years'],
    KO:['1998 high','Reinvested recovery','Price recovery','20 years'],
    DIS:['2021 high','2023 low','Five years'],
    UNH:['2024 high','2025 low','Year-end'],
    CVX:['2014 high','Reinvested','Price recovery'],
  }[symbol]
  const points='milestones' in story&&story.milestones?story.milestones:'fifth' in story&&story.fifth?[first,pivot,story.fifth,last]:symbol==='KO'?[first,pivot,story.recovered,last]:[first,pivot,...recoveries.map(r=>r.point),last]
  const anchor=key+'-study'
  return <section className="tq-library" id={anchor}>
    <h2>{profile.question}</h2>
    <p>{story.summary}</p>
    <figure style={{margin:'1rem 0'}}>
      <img className={symbol==='META'?'storyimage':undefined} data-tni-chart={profile.question} src={'/images/social/'+key+'-study-og.png'} width="1200" height="630" loading="lazy" alt={profile.alt} style={{width:'100%',height:'auto'}}/>
      <ChartEmbedAction asset={symbol} chart="study"/>
      <table style={{width:'100%',textAlign:'right',fontVariantNumeric:'tabular-nums',borderSpacing:'0 10px',fontSize:'clamp(13px,3.6vw,17px)'}}>
        <caption style={{textAlign:'left',fontWeight:700}}>One $10,000 purchase on {day(first.date)}{compareFunds?' per investment':''}</caption>
        <thead><tr><th scope="col" style={{textAlign:'left'}}>Date</th>{columns.map(col=><th scope="col" key={col}>{col}</th>)}</tr></thead>
        <tbody>{points.map(row=><tr key={row.date}>
          <th scope="row" style={{textAlign:'left'}}><time dateTime={row.date}>{day(row.date)}</time></th>
          {values(row).map((v,i)=><td key={columns[i]}>{v}</td>)}
        </tr>)}</tbody>
      </table>
      <figcaption className="tq-muted">{symbol==='CSCO'?'Price only excludes dividends. Total reinvests dividends. Real shows the reinvested balance in March 2000 dollars.':compareFunds?'All balances reinvest dividends.':'Price only excludes dividends. Reinvested uses the dividend-adjusted close.'} Fractional shares, no new deposits, taxes or trading costs. {symbol==='AVGO'?'The 2020 dates mark the largest AVGO drawdown in this period and the first close back at its previous high.':symbol==='V'?'All three investments start at the market close. The IPO offer price was available only to investors who received an allocation.':symbol==='HD'?'The peak and low refer to the S&P 500 and were chosen in hindsight. Each recovery marks the first close back at $10,000 or more after the index low.':'We selected the highs and lows in hindsight.'}</figcaption>
    </figure>
    <p>{story.insight}</p>
    {symbol==='META'&&<>
      <h3>How we measured Meta’s recovery</h3>
      <p>We followed one purchase at the highest closing price of 2021. The low is the lowest close of 2022. Recovery means the first subsequent close at or above the starting price. The 2023 calendar return starts at the final close of 2022, after the November low. The ETF balances use the same dates and reinvest distributions.</p>
      <p>Facebook’s <a href="https://investor.atmeta.com/investor-news/press-release-details/2012/Facebook-Announces-Pricing-of-Initial-Public-Offering/default.aspx">IPO price was $38</a>. The stock series starts at the first public close of $38.23 on May 18, 2012. The <a href="https://investor.atmeta.com/investor-news/press-release-details/2022/Meta-Platforms-Inc.-to-Change-Ticker-Symbol-to-META-on-June-9/default.aspx">ticker changed from FB to META</a> during this decline. Shareholders kept the same shares.</p>
      <p>Meta’s <a href="https://investor.atmeta.com/investor-news/press-release-details/2024/Meta-Reports-Fourth-Quarter-and-Full-Year-2023-Results-Initiates-Quarterly-Dividend/default.aspx">first dividend of $0.50 per share</a> was payable in March 2024, after the recovery. That is why the share price and reinvested balance recovered on the same day. Compare <a href="#meta-dividend-adjusted-return">price and total returns since 2024</a>.</p>
    </>}
    {symbol==='MU'&&<p className="tq-muted">Micron <a href="https://investors.micron.com/news/press-release/2021/Micron-Initiates-a-Quarterly-Cash-Dividend-08-02-2021/default.aspx">introduced its quarterly dividend in 2021</a>. With dividends reinvested, the balance first regained $10,000 on {day(story.total.date)}, when the shares alone were worth {cash(story.total.priceValue)}. We count closing prices, so intraday moves do not qualify.</p>}
    {symbol==='CSCO'&&<p className="tq-muted">Each recovery is the first close back at or above $10,000 after the 2002 low. For purchasing power we apply the <a href="https://fred.stlouisfed.org/series/CPIAUCNS">monthly U.S. CPI-U</a> to every close in its month. This uses data released later, so the date is a retrospective estimate. A dash marks the <a href="https://www.bls.gov/cpi/additional-resources/2025-federal-government-shutdown-impact-cpi-faq.htm">missing October 2025 CPI</a>. We end the study in November 2026.</p>}
    {symbol==='AVGO'&&<p className="tq-muted">The AVGO series starts with <a href="https://www.sec.gov/Archives/edgar/data/1441634/000119312509253349/d10k.htm">Avago Technologies in August 2009</a>. At the <a href="https://www.sec.gov/Archives/edgar/data/1649338/000164933816000151/avgo-10302016x10k.htm">2016 merger</a>, Avago investors received one Broadcom share for each Avago share. The former Broadcom Corporation traded separately as BRCM. The six-fund comparison begins with <a href="https://www.vaneck.com/us/en/investments/semiconductor-etf-smh/overview/">SMH’s inception</a>.</p>}
    <div style={{borderBlock:'1px solid #cad8dc',paddingBlock:'1rem'}}>
      <label htmlFor={anchor+'-date'}><strong>Move the end date</strong></label>
      <p>The purchase stays fixed at {day(first.date)}. See the balance on each trading day.</p>
      <input type="range" id={anchor+'-date'} min={0} max={path.length-1} value={index} aria-valuetext={day(selected.date)}
        style={{display:'block',width:'100%',minHeight:44,accentColor:'#006b55',cursor:'pointer',margin:0}} onChange={e=>pick(+e.target.value)}/>
      <div style={{display:'flex',gap:8,flexWrap:'wrap'}}>
        {points.map((p,i)=><button type="button" key={p.date} aria-pressed={selected===p}
          style={{background:selected===p?'#0d486a':'white',color:selected===p?'white':'#0d486a',border:'1px solid #0d486a',borderRadius:8,padding:'8px 12px',minHeight:44,cursor:'pointer'}} onClick={()=>pick(path.findIndex(row=>row===p))}>{labels[i]}</button>)}
      </div>
      <output htmlFor={anchor+'-date'} style={{display:'block',marginTop:16}}>
        <strong>{day(selected.date)} · {symbol} {symbol==='KO'||symbol==='CSCO'||symbol==='MU'?<>{change(selected.priceValue)} price return · {change(selected.totalValue)} total return</>:<>{change(compareFunds?selected.totalValue:selected.priceValue)} {compareFunds?'total return':'price return'}</>}</strong>
        <span style={{display:'flex',gap:'10px 24px',flexWrap:'wrap',marginTop:6}}>
          {values(selected).map((v,i)=><span key={columns[i]}>{columns[i]} <b>{v}</b></span>)}
        </span>
      </output>
    </div>
    <p>We use <a href={'https://finance.yahoo.com/quote/'+symbol+'/history/'}>Yahoo Finance closing prices</a> adjusted for splits. See <a href={profile.issuer}>{profile.name} investor information</a> for distributions.</p>
    <a href={'#'+key+'-period-returns'}>Compare annual returns for {profile.name} and six ETFs →</a>
  </section>
}
