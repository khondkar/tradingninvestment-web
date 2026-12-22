import {after, test} from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {createElement} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {backtest, labDefaults, monthFactors, optimize, simulate} from '../../src/research/leveraged-etf/tqqqStrategies.ts'

const vite = await createServer({appType:'custom', logLevel:'error',
  server:{middlewareMode:true, hmr:false, ws:false, watch:null}, optimizeDeps:{noDiscovery:true}})
after(() => vite.close())
const load = path => vite.ssrLoadModule('/src/'+path)
const {common:{prices,rates}} = await load('research/annual-returns/indexHistory.ts')
const {sessions, earlyInvestment, default:Lab} = await load('components/research/NasdaqStrategyLab.tsx')
const near = (a,b) => assert.ok(Math.abs(a-b)<1e-7, a+' vs '+b)

test('Nasdaq alone adds one strategy tab and uses the four NVDA tools', async () => {
  const {IndexNavigation} = await load('components/research/IndexReturnControls.tsx')
  const nav = prefix => renderToStaticMarkup(createElement(IndexNavigation,{prefix,name:prefix,holdings:true,risk:true,compare:'Indexes'}))
  const links = [...nav('nasdaq').matchAll(/href="#nasdaq-([^"]+)"/g)].map(m=>m[1])
  assert.deepEqual(links,['holdings','price-return','dividend-adjusted-return','inflation-adjusted-return','risk','drawdown','recovery','compare','strategy-lab'])
  assert.doesNotMatch(nav('dow'),/href="#dow-strategy-lab"/)
  const html = renderToStaticMarkup(createElement(Lab))
  for (const title of ['Pre-2010','Backtest','Monte Carlo','Optimizer','Dot-com crash','2008 crisis','Full period'])
    assert.ok(html.includes('>'+title+'</button>'),title)
})

test('Pre-2010 Nasdaq example uses the daily price series and its actual peak and trough', () => {
  const result=earlyInvestment({from:'1999-12-31',to:'2002-12-31'},10000)
  near(result.balance,10000*1335.51001/4069.310059)
  assert.equal(result.low,'2002-10-09')
  near(result.worst,prices.find(p=>p.date===result.low).nasdaq/prices.find(p=>p.date==='2000-03-10').nasdaq-1)
})

test('Presets match each index, use the prior Treasury rate and only confirmed month ends', () => {
  assert.equal(sessions.length,prices.length)
  const from = sessions.findIndex(d=>d.date===labDefaults.from)
  const data = sessions.slice(from)
  const {results} = backtest(data,{start:10000,deposit:0,every:0,mix:[0,100,0,0]})
  for (const [i,key] of ['dow','nasdaq','sp500'].entries())
    near(results[i].balance,10000*prices.at(-1)[key]/prices[from][key])
  const weekend = sessions.findIndex((r,i)=>i>0 && Date.parse(r.date)-Date.parse(sessions[i-1].date)===3*86400000)
  near(sessions[weekend].gross[3],1+rates[weekend-1][1]*3/36500)
  assert.equal(sessions.at(-1).monthEnd,false)
  const report = backtest(data,labDefaults.plan)
  const months = new Set(data.map(r=>r.date.slice(0,7))).size-1
  near(report.results[0].paid,10000+500*(months-1))
})

test('Monte Carlo and Optimizer use full Nasdaq history and keep the later test separate', () => {
  const months = monthFactors(sessions)
  assert.ok(months.length>600)
  const result = simulate(months,labDefaults.plan,5,6,43210,100)
  assert.equal(result.count,100)
  assert.ok(result.final.every(n=>Number.isFinite(n)&&n>0))
  const fit = optimize(sessions,'2020-12-31',50)
  assert.equal(fit.split,'2020-12-31')
  assert.ok(fit.winner.worst>=-0.50000001)
  assert.equal(fit.winner.mix.reduce((a,b)=>a+b),100)
})

test('Nasdaq strategy exports use the article URL for preset and custom results', async () => {
  const {strategyCsv} = await load('components/research/StrategyChart.tsx')
  const sample = [{label:'2000-01-03',values:[10000]}]
  for (const symbol of ['Nasdaq','XCMP']) {
    const csv = strategyCsv(sample,['Start'],'',symbol)
    assert.ok(csv.includes('TradingNInvestment.com/nasdaq-historical-annual-returns/'))
  }
  assert.ok(strategyCsv(sample,['Start'],'','NVDA').includes('TradingNInvestment.com/nvda-returns/'))
})
