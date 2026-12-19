import { createTabHover } from './tabHover'

// The standalone entry runs on legacy HTML studies as well as React pages.
// Restrict activation to mutually exclusive display controls. Never hover a
// download, a multi-select legend, calculator inputs, a form or a URL.
const groups=[
  '.ap-periods', '.spy-research-tabs', '[role="tablist"][aria-label="Return comparison period"]',
  '.tni-filter-button-row', '.tni-dividend-explorer__periods', '.tni-iphone-tabs',
  '.tni-nasdaq-controls', '.upro-pair-buttons', '.soxl-recovery-controls',
  '.tni-brkb-events__controls', '.mr-segments', '.sq-horizons', '.jpm-tabs',
  '#tqqq-risk .tr-toggle', '#tqqq-risk [role="group"][aria-label="Risk period"]',
  '#tqqq-holdings .tq-switch', '#tqqq-price-return .tq-switch', '.tni-compare-tabs', '.ed-fund-tabs', '.pc-switch', '.pc-options',
  '.panel > .tabs[aria-label="Metric"]', '.panel > .frequency', '#returnBasis',
  '#periods[aria-label="Explore a historical period"]', '#presets[aria-label="Calendar year range"]',
  '#bases[aria-label="Measure the decline from a closing high"]',
  '.switch[aria-label="Scorecard measure"]', '.switch[aria-label="Chart view"]',
  '[role="group"][aria-label="Comparison period"]', '[role="group"][aria-label="Rolling trading days"]',
  '[role="group"][aria-label="Chart measure"]', '[role="group"][aria-label="Risk return type"]',
].join(',')
const style=document.createElement('style')
style.textContent=':is('+groups+') > button {touch-action:manipulation;cursor:pointer;min-height:48px;user-select:none}'
document.head.append(style)

function view(target:EventTarget|null) {
  const button=target instanceof Element?target.closest('button'):null
  if(!button||button.disabled||button.form||button.closest('a,form,[inert]')||
    !button.parentElement?.matches(groups))return null
  return button
}
function activate(button:HTMLButtonElement) {
  if(button.isConnected&&!button.matches('[aria-pressed="true"],[aria-selected="true"],.is-active,.active'))
    button.click()
}
const {move,leave,cancel}=createTabHover()
document.addEventListener('pointermove',event=>{
  if(event.pointerType!=='mouse'||event.buttons||event.ctrlKey||event.altKey||event.shiftKey||event.metaKey)return cancel()
  const button=view(event.target)
  if(button)move(button,event.clientX,event.clientY,()=>activate(button))
},{passive:true})
document.addEventListener('pointerout',event=>leave(event.relatedTarget),{passive:true})
document.addEventListener('pointercancel',cancel)
window.addEventListener('wheel',cancel,{passive:true})
window.addEventListener('keydown',cancel)
document.addEventListener('pointerdown',event=>{
  cancel()
  if(event.pointerType==='touch'||event.button!==0||event.ctrlKey||event.altKey||event.shiftKey||event.metaKey)return
  const button=view(event.target)
  if(button)activate(button)
},{passive:true})
window.addEventListener('blur',cancel)
// Scrolling a partly visible button into view can itself dispatch scroll
// after pointermove. The :hover check and pointerout guard the actual target.
