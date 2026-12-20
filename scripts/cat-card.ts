import {bottom,earlier,path,priceRecovery,totalRecovery} from '../src/research/catCrisis'
import {money} from '../src/research/leveraged-etf/tqqqStrategies'

export function catCard(){
  const rows=path.filter(row=>row.date<=priceRecovery.date)
  const x=(i:number)=>148+978*i/(rows.length-1)
  const y=(n:number)=>482-0.029*(n-2000)
  const line=(key:'total'|'price',color:string)=>'<polyline fill="none" stroke="'+color+'" stroke-linejoin="round" stroke-width="3.8" points="'+
    rows.map((r,i)=>x(i).toFixed(1)+','+y(r[key]).toFixed(1)).join(' ')+'"/>'
  const marker=(r:typeof bottom,k:'price'|'total',color:string)=>'<circle cx="'+x(rows.indexOf(r))+'" cy="'+y(r[k])+'" r="8" fill="'+color+'" stroke="#0c2237" stroke-width="3"/>'
  return `<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
    <rect width="1200" height="630" fill="#0c2237"/>
    <g font-family="Arial, sans-serif" fill="#f8fbff">
      <text x="54" y="60" font-weight="700" font-size="26" fill="#ffd166" letter-spacing="2">CAT   /   CATERPILLAR</text>
      <text x="1146" y="60" text-anchor="end" fill="#d0deef" font-size="25" font-weight="700">TradingNInvestment</text>
      <text x="52" y="122" font-size="47" font-weight="700">Dividends cut the recovery by ${earlier} days</text>
      <text x="54" y="172" font-size="25" fill="#d0deef">$10,000 invested at the July 2007 peak</text>
      <g font-size="23" font-weight="700"><text x="618" y="172" fill="#ffd166">● Dividends reinvested</text><text x="948" y="172" fill="#5ed7ef">● Price only</text></g>
      ${[2000,4000,6000,8000,10000].map(v=>`<path d="M148 ${y(v)}H1126" stroke="${v===10000?'#99aec1':'#2b485e'}" stroke-dasharray="${v===10000?'8 6':'none'}"/>
       <text x="129" y="${y(v)+7}" text-anchor="end" font-size="21" fill="#c9deee">${money(v)}</text>`).join('')}
      ${line('price','#5ed7ef')}${line('total','#ffd166')}
      ${marker(bottom,'total','#ffd166')}${marker(totalRecovery,'total','#ffd166')}${marker(priceRecovery,'price','#5ed7ef')}
      <g font-size="21" fill="#c9deee"><text x="148" y="518">Jul 2007</text><text x="${x(rows.indexOf(bottom))}" y="518" text-anchor="middle">Mar 2009</text><text x="1126" y="518" text-anchor="end">Dec 2010</text></g>
      <path d="M54 546H1146" stroke="#39556c"/>
      <text x="54" y="593" font-size="25" font-weight="700" fill="#ffd166">Back to $10,000 by Sep 24, 2010</text>
      <text x="1146" y="593" text-anchor="end" font-size="25" fill="#5ed7ef">Price recovered Dec 1, 2010</text>
    </g>
  </svg>`
}
