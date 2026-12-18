import { parseSessions, yearEndStory } from '../src/research/annual-returns/sqqqStudy.ts'
import { tniMarkSvg } from '../src/research/market-returns/tniMark.ts'

export function sqqqCard(csv:string) {
  const {balance,turn,high,end,firstReturn,secondReturn,change}=yearEndStory(parseSessions(csv).observations,'total')
  const last=balance.length-1
  const x=(i:number)=>64+1072*i/last
  const y=(n:number)=>495-278*n/Math.max(...balance)
  const ink='#102b49',muted='#425b76',gain='#00765c',loss='#b53738'
  const svg=['<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" font-family="Arial, sans-serif">',
    '<rect width="1200" height="630" fill="white"/><path d="M0 4H1200" stroke="#103972" stroke-width="8"/>',
    tniMarkSvg(949,33,60,1,ink)]
  function text(left:number,top:number,size:number,label:string,color=ink,anchor='start',weight=700){
    svg.push(`<text x="${left}" y="${top}" font-size="${size}" fill="${color}" text-anchor="${anchor}" font-weight="${weight}">${label}</text>`)
  }
  const dollars=(n:number)=>'$'+Math.round(n).toLocaleString('en-US')
  const pct=(n:number)=>(n<0?'−':'+')+Math.abs(n).toFixed(2)+'%'
  text(53,58,22,'NASDAQ-100   /   INVERSE ETF','#174f91')
  text(1148,58,21,'RESEARCH',ink,'end')
  text(51,129,58,'SQQQ total return')
  text(53,173,29,'Growth of $10,000 with distributions reinvested',muted,'start',400)
  text(1147,129,58,pct(change),loss,'end')
  text(1147,171,24,'Dec 2021 – Dec 2023',muted,'end',400)
  svg.push(`<path d="M64 ${y(10000)}H1136" stroke="#7f97b0" stroke-width="2" stroke-dasharray="8 7"/>`)
  for(const [start,stop,color] of [[0,turn,gain],[turn,last,loss]] as const){
    const line='M'+balance.slice(start,stop+1).map((n,i)=>x(start+i).toFixed(1)+' '+y(n).toFixed(1)).join(' L')
    svg.push(`<path d="${line}V505H${x(start)}Z" fill="${color}" fill-opacity=".07"/><path d="${line}" stroke="${color}" fill="none" stroke-width="4.5" stroke-linejoin="round"/>`)
  }
  for(const [i,color] of [[0,ink],[turn,gain],[last,loss]] as const)
    svg.push(`<circle cx="${x(i)}" cy="${y(balance[i])}" r="10" fill="${color}" stroke="white" stroke-width="3"/>`)
  text(52,y(10000)+47,29,'$10,000')
  text(x(turn)+12,y(high)-32,32,dollars(high),gain)
  text(1148,y(end)+48,31,dollars(end),loss,'end')
  text(53,548,24,'Dec 2021',muted)
  text(x(turn),548,24,'Dec 2022',muted,'middle')
  text(1147,548,24,'Dec 2023',muted,'end')
  svg.push('<path d="M52 572H1148" stroke="#cddbea" stroke-width="2"/>')
  text(53,610,26,'2022   '+pct(firstReturn),gain)
  text(361,610,26,'2023   '+pct(secondReturn),loss)
  text(1147,609,23,'TradingNInvestment.com','#103972','end')
  return svg.join('')+'</svg>'
}
