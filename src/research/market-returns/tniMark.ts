// Use dark lettering on light charts. Outlines keep the tight
// letter spacing intact in embeds and PNGs without loading a font or image.
export const tniMark = {
  width: 119, height: 63,
  paths: [
    { fill: '#fff', d: 'M0 0H52V10H34V63H20V10H0ZM108 0H119V63H108Z' },
    { fill: '#268cff', d: 'M51 63V0H66L94 48V0H106V63H90L63 15V63Z' },
  ],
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
