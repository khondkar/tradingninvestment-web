import {retailRace} from '../src/research/wmtStudy'

// Annual total returns on one shared percentage scale. The connecting lines
// join calendar years, not individual prices or rolling returns.
export function wmtCard(){
  const ink='#10283a', green='#00694e', blue='#244ebb'
  const y=(n:number)=>Math.round(386-2*n)
  const amount=(n:number)=>(n<0?'−':'+')+Math.abs(+n.toFixed(1))+'%'
  function series(label:string,color:string,{crashReturn:a,reboundReturn:b}:typeof retailRace.wmt){
    const left=y(a),right=y(b)
    return `<g fill="${color}">
      <path d="M318 ${left}L882 ${right}" fill="none" stroke="#fbf6ea" stroke-width="18"/>
      <path d="M318 ${left}L882 ${right}" fill="none" stroke="${color}" stroke-width="9"/>
      <circle cx="318" cy="${left}" r="13"/><circle cx="882" cy="${right}" r="13"/>
      <g font-weight="700">
        <text x="283" y="${left-17}" font-size="25" text-anchor="end">${label}</text>
        <text x="283" y="${left+39}" font-size="59" text-anchor="end">${amount(a)}</text>
        <text x="917" y="${right-17}" font-size="25">${label}</text>
        <text x="917" y="${right+39}" font-size="59">${amount(b)}</text>
      </g>
    </g>`
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
    <rect width="1200" height="630" fill="#fbf6ea"/>
    <g font-family="Arial, sans-serif" fill="${ink}">
      <text x="54" y="51" font-weight="700" font-size="23" letter-spacing="2.6" fill="${green}">WMT  /  STOCK RESEARCH</text>
      <text x="1146" y="51" font-size="25" font-weight="700" text-anchor="end">TradingNInvestment</text>
      <text x="600" y="125" font-family="Georgia, serif" font-size="61" font-weight="700" text-anchor="middle">Walmart vs. the retail rebound</text>
      <g text-anchor="middle" font-weight="700" font-size="32">
        <text x="318" y="186">2008</text><text x="882" y="186">2009</text>
      </g>
      <path d="M318 201 V493 M882 201 V493" stroke="#d5d3c5" stroke-width="2"/>
      <path d="M318 ${y(0)}H882" stroke="#9caaac" stroke-dasharray="6 6" stroke-width="2"/>
      <text x="600" y="${y(0)+26}" text-anchor="middle" font-size="20" fill="#556473">0%</text>
      ${series('Walmart',green,retailRace.wmt)}
      ${series('Retail ETF · XRT',blue,retailRace.xrt)}
      <path d="M54 529H1146" stroke="#c8c3b5" stroke-width="2"/>
      <text x="600" y="575" text-anchor="middle" font-weight="700" font-size="35">Which $10,000 investment finished ahead?</text>
      <text x="600" y="609" text-anchor="middle" fill="#4e616b" font-size="21">Annual total returns with dividends reinvested  ·  Yahoo Finance adjusted closes</text>
    </g>
  </svg>`
}
