import {rebound} from '../src/research/baStudy'

// One equally spaced point per market close. Both segments use the same
// dollar scale and the same share count, even at the 2020 turning point.
export function baCard(){
  const {peak,low,twice,path,stake,balance,gain,remaining,sessions}=rebound
  const ink='#10283a', green='#006b55', red='#ac342a', muted='#4b616a'
  const stamp=(iso:string)=>new Date(iso+'T12:00Z').toLocaleDateString('en-US',{timeZone:'UTC',month:'short',day:'numeric',year:'numeric'})
  const dollars=(v:number)=>'$'+Math.round(v).toLocaleString('en-US')
  const y=(v:number)=>Math.round(508-300*v/stake)
  const points=path.map(({price},i)=>[70+Math.round(765*i/(path.length-1)),y(balance(price))])
  const split=path.indexOf(low)
  const [lx,ly]=points[split], [tx,ty]=points.at(-1)!
  const segment=(from:number,to:number,color:string)=>{
    const p=points.slice(from,to+1)
    const line='M'+p.map(v=>v.join(' ')).join('L')
    return `<path d="${line} V508 H${p[0][0]} Z" fill="${color}" opacity=".07"/>
      <path d="${line}" fill="none" stroke="${color}" stroke-width="4.6" stroke-linejoin="round" stroke-linecap="round"/>`
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
    <rect width="1200" height="630" fill="#fbf6ea"/>
    <g font-family="Arial, sans-serif" fill="${ink}">
      <text x="54" y="51" font-weight="700" font-size="23" letter-spacing="2.6" fill="${green}">BA  /  STOCK RESEARCH</text>
      <text x="1146" y="51" font-size="25" font-weight="700" text-anchor="end">TradingNInvestment</text>
      <text x="53" y="129" font-family="Georgia, serif" font-size="61" font-weight="700">Boeing rose <tspan fill="${green}">${gain.toFixed(0)}%.</tspan> Still down <tspan fill="${red}">${(-remaining).toFixed(0)}%.</tspan></text>
      <path d="M70 208 H835 M70 358 H835 M70 508 H835" stroke="#b3bbb4" stroke-width="1.6" stroke-dasharray="6 5"/>
      ${segment(0,split,red)}${segment(split,points.length-1,green)}
      <circle cx="70" cy="208" r="8" fill="${red}"/>
      <circle cx="${lx}" cy="${ly}" r="8" fill="${red}"/>
      <circle cx="${tx}" cy="${ty}" r="8" fill="${green}"/>
      <text x="55" y="190" font-size="25"><tspan font-weight="700" font-size="33">${dollars(stake)}</tspan>  ·  ${stamp(peak.date)}</text>
      <text x="70" y="349" font-size="21" fill="${muted}">$5,000</text>
      <path d="M${lx-12} ${ly} h-70" stroke="${red}" stroke-width="2"/>
      <text x="${lx-95}" y="${ly-2}" text-anchor="end" font-weight="700" font-size="38" fill="${red}">${dollars(balance(low.price))}</text>
      <text x="${lx-95}" y="${ly+30}" text-anchor="end" font-size="24">${stamp(low.date)}</text>
      <path d="M${tx+12} ${ty} H887" stroke="${green}" stroke-width="3"/>
      <text x="896" y="${ty-73}" font-size="23" fill="${muted}">${sessions} sessions after low</text>
      <text x="893" y="${ty-11}" font-size="64" font-weight="700" fill="${green}">${dollars(balance(twice.price))}</text>
      <text x="896" y="${ty+26}" font-size="25">${stamp(twice.date)}</text>
      <path d="M54 529H1146" stroke="#c8c3b5" stroke-width="2"/>
      <text x="600" y="574" font-size="32" font-weight="700" text-anchor="middle">What happened to $10,000 invested at the 2019 high?</text>
      <text x="600" y="608" text-anchor="middle" font-size="21" fill="${muted}">Daily closing prices  ·  Excludes dividends, taxes and trading costs  ·  Yahoo Finance</text>
    </g>
  </svg>`
}
