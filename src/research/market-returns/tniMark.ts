// Use dark lettering on light charts. Outlines keep the tight
// letter spacing intact in embeds and PNGs without loading a font or image.
export const tniMark = {
  width: 119, height: 63,
  paths: [
    { fill: '#fff', d: 'M0 0H52V10H34V63H20V10H0ZM108 0H119V63H108Z' },
    { fill: '#268cff', d: 'M51 63V0H66L94 48V0H106V63H90L63 15V63Z' },
  ],
}

// All PNGs in the market returns study use the same two-tone mark and name.
// Coordinates follow the 990-unit newsletter chart. Scale both as one unit.
const brandInk='#0d263b', brandName='TradingNInvestment', markScale=.46
const nameX=68, nameY=21, nameSize=18
export function chartBrandSvg(x:number,y:number,scale=1){
  return '<g transform="translate('+x+' '+y+') scale('+scale+')">'+
    tniMarkSvg(0,0,tniMark.width*markScale,1,brandInk)+
    '<text x="'+nameX+'" y="'+nameY+'" font-family="Arial, sans-serif" font-size="'+nameSize+'" font-weight="700" fill="'+brandInk+'">'+brandName+'</text></g>'
}

// One quiet credit line for PNGs. The article header and social cards keep
// their own layouts. Coordinates are in the chart's design units.
const byline='By Kamal Khondkar'
const rule='#d2dfe5', credit='#44596a'
export function chartFooterSvg(left:number,right:number,top:number,height:number,scale:number,detail=''){
  const middle=top+height/2
  return '<g font-family="Arial,sans-serif" font-size="'+Math.round(19*scale)+'" fill="'+credit+'">'+
    '<path d="M'+left+' '+top+'H'+right+'" stroke="'+rule+'"/>'+
    chartBrandSvg(left,middle-tniMark.height*markScale*scale/2,scale)+
    (detail?'<text x="'+(left+right)/2+'" y="'+(middle+5)+'" font-weight="500" text-anchor="middle">'+detail+'</text>':'')+
    '<text x="'+right+'" y="'+(middle+5)+'" font-weight="600" text-anchor="end">'+byline+'</text></g>'
}

// Use the clearer corner when tall early bars would run into the logo.
// Keep it fixed as the user pans through the years or selects a different bar.
export function markOnRight({ bars }: { bars: ReadonlyArray<{left:number; width:number; top:number}> }) {
  const early = bars.filter(bar => bar.left < 0.08)
  const late = bars.filter(bar => bar.left + bar.width > 0.92)
  const left = Math.min(...early.map(bar => bar.top))
  return left < 0.23 && late.every(bar => bar.top > left)
}

export function tniMarkSvg(x: number, y: number, width: number, opacity = 0.5, foreground = '#fff') {
  const paths = tniMark.paths.map(({ fill, d }) => `<path fill="${fill === '#fff' ? foreground : fill}" d="${d}"/>`).join('')
  return `<g aria-label="TNI" transform="translate(${x} ${y}) scale(${width / tniMark.width})" opacity="${opacity}">${paths}</g>`
}

export const chartStyle = { brandInk, brandName, markScale, nameX, nameY, nameSize, rule, credit, byline }
