import test, {after} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createServer} from 'vite'
import {createElement} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'

const server=await createServer({configFile:false,appType:'custom',server:{middlewareMode:true,hmr:false,watch:null,ws:false},optimizeDeps:{noDiscovery:true},logLevel:'error'})
after(()=>server.close())
const {ProgramComparison}=await server.ssrLoadModule('/src/components/trading/ProgramComparison.tsx')
const {CostComparison}=await server.ssrLoadModule('/src/components/trading/CostComparison.tsx')
const programs=JSON.parse(readFileSync('src/components/trading/funded-programs.json','utf8'))
const pair=['topstep','tradeify']
const compare=(ids=pair,opts={})=>renderToStaticMarkup(createElement(ProgramComparison,{
  chosen:ids.map(id=>programs.find(p=>p.id===id)),start:{section:'Overview',...opts},change:()=>{},close:()=>{}
}))
test('quick comparison shows two separate purchase scenarios and uses a single activation',()=>{
  const html=compare()
  assert.match(html,/Tradeify costs \$24 less/)
  assert.match(html,/Topstep costs \$101 less/)
  for(const [name,totals] of [['Topstep',[198,247]],['Tradeify',[174,348]]]){
    totals.forEach((total,i)=>assert(html.includes(name+', $'+total+' after '+(i+1)+' purchase')))
    assert(html.includes('Change '+name))
  }
  assert(html.includes('Both plans'))
  assert(html.includes('initial loss limit'))
  assert(html.includes('Checked '))
  assert(!compare(pair,{size:'$100K'}).includes('class="cx-match"'))
  assert(compare([],{section:'Payouts'}).includes('class="cx-story"'))
  const payout=compare(pair,{section:'Payouts'})
  assert(payout.indexOf('When can I request')<payout.indexOf('On-chain transfers'))
})
test('incompatible plans never produce a dollar winner, and one choice offers matching plans',()=>{
  for(const html of [compare(pair,{size:'$2K'}),compare(['topstep','fundednext']),compare(pair,{selections:{topstep:{size:'$100K',alternate:false}}})]){
    assert.doesNotMatch(html,/class="cx-story"|costs \$[\d,.]+ less/)
  }
  assert.match(compare(['topstep']),/Compare another \$50K plan/)
})
test('ties, small differences and multiple programs use the next-lowest total',()=>{
  const render=(quotes)=>renderToStaticMarkup(createElement(CostComparison,{
    first:1,size:'$50K',edit:()=>{},lines:quotes.map(([fee,activation],i)=>({
      plan:programs[i],cost:{fee,activation},totals:[fee+activation,fee*2+activation]
    }))
  }))
  assert.match(render([[20,30],[40,10]]),/Both cost \$50/)
  const three=render([[46.25,0],[45,1.26],[67,0]])
  assert(three.includes('costs $0.01 less than the next plan'))
  assert(!three.includes('NaN'))
})

test('Rules shows actual limits, stage-specific consequences and links in the four-plan view',()=>{
  const ids=[...pair,'take-profit-trader','apex-trader-funding']
  const html=compare(ids,{section:'Rules'})
  assert(html.includes('4 of 4'))
  assert(!html.includes('+ Add<span> program'))
  const brief=html.split('class="rb-story')[1].split('</section>')[0]
  for(const text of ['Maximum loss','Daily loss','Best day','Optional at checkout','None','in evaluation',
    'Reset required','Attempt fails','At or above start → Pause','Below start → Reset','55%','40%','Trading Combine','Express Funded']){
    assert(brief.includes(text),text)
  }
  assert.equal((brief.match(/class="rb-dots"/g)||[]).length,4)
  assert(brief.includes('Source · '))
  assert(!brief.includes('cb-matrix'))
})
test('every stored trigger has one detailed explanation in the rules comparison',()=>{
  const data=JSON.parse(readFileSync('src/components/trading/funded-outcomes.json','utf8'))
  const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#x27;')
  for(let j=0;j<programs.length;j+=4){
    const ids=programs.slice(j,j+4).map(p=>p.id)
    const html=compare(ids,{section:'Rules'}).split('class="rb-story')[1].split('</section>')[0]
    const events=ids.flatMap(id=>data[id]||[])
    assert.equal((html.match(/class="rb-event"/g)||[]).length,events.length,ids.join(','))
    for(const r of events){
      assert(html.includes('<b>'+escape(r.trigger)+'</b>'),r.trigger)
      assert(html.includes('<p>'+escape(r.result)+'</p>'),r.result)
      assert(html.includes(escape(r.source)),r.source)
    }
  }
})
test('conditional percentages stay qualified and missing information is explicit',async()=>{
  const {ruleFigure}=await server.ssrLoadModule('/src/components/trading/RulesBrief.tsx')
  for(const term of ['50% evaluation; 40% funded','8% or 10%, depending on purchased configuration','None in evaluation, 40% on simulated funded account']){
    assert.equal(ruleFigure(term,'consistency').main,term)
  }
  assert.equal(ruleFigure('','dailyLoss').main,'Unconfirmed')
  assert.equal(ruleFigure('None in evaluation','dailyLoss').caption,'in evaluation')
})
test('cost, budget, risk and payout summaries preserve the published distinctions',async()=>{
  const {firstShare}=await server.ssrLoadModule('/src/components/trading/CompareBrief.tsx')
  assert.equal(firstShare('80% to start'),80)
  for(const term of ['up to 90%','110%','', 'first $5,000'])assert.equal(firstShare(term),null)
  assert.match(compare(pair,{section:'Risk'}),/1\.50×/)
  const budget=compare(pair,{section:'Budget',budget:'300',attempts:2})
  assert(budget.includes('$53 left')&&budget.includes('$48 over'))
  assert.match(compare(pair,{section:'Costs'}),/Activation once/)
})
