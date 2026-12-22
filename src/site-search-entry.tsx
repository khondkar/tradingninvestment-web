import './components/research/articleViewButtons'
import { createRoot } from 'react-dom/client'
import HomeSearch from './components/home/HomeSearch'
import './site-search-entry.css'

let host = document.getElementById('tni-site-search')
if (!host) {
  host = document.createElement('aside')
  host.id = 'tni-site-search'
  document.body.prepend(host)
}
createRoot(host).render(<HomeSearch />)

// A new article can scroll several times while it opens a tab. Only restore
// the search bar on an upward reading gesture, never on those layout shifts.
const bar = host
let touchY = 0
let previous = window.scrollY
function reveal(event: Event, up: boolean) {
  if (bar.contains(event.target as Node)) return
  bar.toggleAttribute('data-reveal', up && window.scrollY > 60)
}
window.addEventListener('touchstart', event => {
  touchY = event.touches[0].clientY
}, {passive:true})
window.addEventListener('touchmove', event => {
  if (event.touches.length !== 1) return
  const y = event.touches[0].clientY
  if (Math.abs(y-touchY) < 12) return
  reveal(event,y > touchY)
  touchY = y
}, {passive:true})
window.addEventListener('wheel', event => {
  if (!event.ctrlKey && event.deltaY) reveal(event,event.deltaY < 0)
}, {passive:true})
window.addEventListener('keydown', event => {
  if (event.key === 'PageUp' && !event.defaultPrevented) reveal(event,true)
})
window.addEventListener('hashchange', () => bar.removeAttribute('data-reveal'))
window.addEventListener('scroll', () => {
  const y = Math.max(0,window.scrollY)
  if (y <= 60 || y > previous + 12) bar.removeAttribute('data-reveal')
  if (Math.abs(y-previous) >= 12) previous = y
}, {passive:true})
