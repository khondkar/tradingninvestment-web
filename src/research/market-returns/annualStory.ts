import { date, pct, rows } from './report'
import { median, summarize, type Measure } from './math'

export type AnnualRow=typeof rows[number]
export const annualModes={
  total_return: 'With dividends',
  real_total_return: 'After inflation',
  price_return: 'Price only',
}
export const metric={
  total_return:'U.S. stock returns',
  real_total_return:'Real U.S. stock returns',
  price_return:'U.S. stock price returns',
}
export const signed=(v:number)=>!Number.isFinite(v)?'Pending':(v>0?'+':'')+pct(v)
export const thru=(r:AnnualRow,m:Measure)=>m==='real_total_return'?r.real_return_through:r.data_through
export const plural=(n:number)=>n===1?'year':'years'
export function annualStory(from:number,to:number,mode:Measure,sign:string,target:number){
  const selected=rows.filter(r=>r.year>=from&&r.year<=to&&Number.isFinite(r[mode])
    &&(sign==='All'||(sign==='Positive'?r[mode]>0:r[mode]<0)))
  const full=selected.filter(r=>!r.is_ytd)
  const ytd=selected.find(r=>r.is_ytd)
  const v=full.map(r=>r[mode]),n=v.length
  const hits=v.filter(x=>x>=target).length,down=v.filter(x=>x<0).length,up=v.filter(x=>x>0).length
  const middle=n-hits-down
  const best=full[v.indexOf(Math.max(...v))],worst=full[v.indexOf(Math.min(...v))]
  const span=from===to?String(to):from+'–'+to
  const period=span+(ytd?' YTD':'')
  const summary=n?{...summarize(full,mode),median:median(v)}:null
  const partial=ytd?ytd.year+' YTD '+signed(ytd[mode])+' through '+date(thru(ytd,mode)):''
  const range=n+' full '+plural(n)
  const headline=!n?partial||'No years match these filters.':
    sign!=='All'?n+' '+sign.toLowerCase()+' '+plural(n)+' averaged '+signed(summary!.mean)+'.':
    n===1?full[0].year+' finished '+signed(v[0])+'.':
    n<6?up+' of '+range+' finished higher. The average return was '+signed(summary!.mean)+'.':
    (mode==='total_return'?'With dividends reinvested, stocks':mode==='real_total_return'?'After inflation, stocks':'Stock prices')+' gained at least '+target+'% in '+hits+' '+plural(hits)+' and fell in '+down+'.'
  const sources=[from<1928&&'Shiller',from<=2022&&to>=1928&&(mode==='price_return'?'author’s annual price series':'NYU Stern'),
    to>=2023&&'Yahoo Finance',mode==='real_total_return'&&to>=1928&&'BLS / FRED'].filter(Boolean).join(', ')
  const basis=mode==='price_return'?'Excludes dividends.':mode==='real_total_return'?'Reinvested dividends, adjusted for inflation.':'Includes reinvested dividends.'
  const note=[basis,from<1957?'Pre-1957 history includes reconstructed returns and predecessor indexes.':'',
    ytd&&n?'YTD is excluded from full-year figures.':'','Sources · '+sources+'.'].filter(Boolean).join(' ')
  const description=[headline,n?'Of '+range+', '+hits+' gained at least '+target+'%, '+middle+' returned 0% to under '+target+'%, and '+down+' lost money.':'',
    n>1?'Best year '+best.year+' ('+signed(best[mode])+'). Worst year '+worst.year+' ('+signed(worst[mode])+').':'',n&&partial?partial+'.':''].filter(Boolean).join(' ')
  const csv='data:text/csv;charset=utf-8,'+encodeURIComponent(['year,measure,return_pct,period,through,threshold_pct,group',
    ...selected.map(r=>[r.year,mode,r[mode],r.is_ytd?'YTD':'Full year',thru(r,mode),target,
      r.is_ytd?'Partial':r[mode]>=target?'At or above target':r[mode]<0?'Loss':'Nonnegative below target'].join(','))].join('\r\n'))
  return {from,to,mode,sign,target,selected,full,ytd,n,up,down,hits,middle,best,worst,span,period,summary,partial,headline,note,description,csv}
}
export type AnnualStory=ReturnType<typeof annualStory>
