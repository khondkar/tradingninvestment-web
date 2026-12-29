import {loadSector} from './pages/sectors/loader'
import {isSectorFund,isDowBoard,isIndexFundBoard} from './research/sectorSymbol'
import {createRoot} from 'react-dom/client'
import {publishedAnnualReturnsResearchRegistry} from './research/annual-returns/registry'
import {loadResearchData,getStockResearchData} from './performance/researchData'
import type {AnnualReturnsPageData} from './research/annual-returns/pageShared'
import './index.css'
import './components/research/ComparePicker.css'
import './SiteShell.css'
import './components/research/ArticleProse.css'
import './components/research/TqqqSections.css'
import './components/research/DowReturnSections.css'

async function comparison(key:string) {
  if(key==='nvda') return (await import('./components/research/NvdaPanels')).NvdaCompare
  if(key==='wmt') return (await import('./components/research/WmtSections')).WmtCompare
  if(key==='ba') return (await import('./components/research/BaSections')).BaCompare
  const studies = import.meta.glob<{default:import('./research/industryStudy').IndustryStudy}>(
    './research/{mu,dis,hd,ko,csco,avgo,meta,unh,cvx,v}Study.ts')
  const [{industrySections},study] = await Promise.all([
    import('./components/research/IndustrySections'), studies['./research/'+key+'Study.ts']()
  ])
  return industrySections(study.default).Compare
}

async function renderChart(key:string,slug:string,id:string) {
  if(key==='xlf') return (await import('./pages/xlf/Page.jsx')).xlfEmbed(id)
  if(isIndexFundBoard(key.toUpperCase())||isSectorFund(key.toUpperCase())||isDowBoard(key.toUpperCase()))return (await loadSector(key)).embed(id)
  const config = publishedAnnualReturnsResearchRegistry.find(row=>row.config.slug===slug)?.config
  if(!config) throw Error('Unknown article')
  if(id==='price') return (await import('./PriceEmbed')).priceEmbed(key,config.symbol)
  if(key==='sp500'||key==='nasdaq'){
    if(id==='annual'||id==='distribution'){
      const {default:Page}=await import('./templates/GenericAnnualReturnsPage')
      const prices=key==='nasdaq'?await import('./data/charts/nasdaqAnnualReturns.json'):await import('./data/charts/sp500AnnualReturns.json')
      if(id==='distribution'){
        const {NasdaqDistribution}=await import('./components/research/NasdaqDistribution')
        await import('./components/research/NasdaqDistribution.css')
        return <NasdaqDistribution method="price" rows={prices.default.data}/>
      }
      return <Page config={config} dataset={prices.default as AnnualReturnsPageData}/>
    }
    if(key==='nasdaq'){
      const {IndexRecovery}=await import('./components/research/IndexRiskSections')
      const {default:series}=await import('virtual:nasdaq-history')
      return <IndexRecovery risk={series.risk} prefix="nasdaq" name="Nasdaq Composite" shortName="Nasdaq" basis={null}/>
    }
    const {ReturnsChart,DrawdownChart}=await import('./components/research/Sp500IndexComparisons')
    return <div className="tni-sp-index-study">{id==='indexes'?<ReturnsChart/>:<DrawdownChart/>}</div>
  }

  if(id==='growth'){
    const Compare=await comparison(key)
    return <Compare/>
  }
  await loadResearchData('stock',config.symbol)
  const data=getStockResearchData(config.symbol)
  if(!data?.study||!data.returnMethods) throw Error('Missing research data')
  if(id==='annual'){
    const [{default:PriceReturns},{default:benchmark}]=await Promise.all([
      import('./components/research/TqqqPriceReturns'),import('./data/charts/sp500AnnualReturns.json')
    ])
    return <PriceReturns config={config} annual={data.annualReturns} benchmark={benchmark as AnnualReturnsPageData} methods={data.returnMethods} downloads={null}/>
  }
  if(id==='drawdown'){
    const {IndexDrawdown}=await import('./components/research/IndexRiskSections')
    return <IndexDrawdown risk={data.study.risk} name={config.name+' ('+config.symbol+')'} shortName={config.name} prefix={key} basis={null}/>
  }
  const {AdjustedSection}=await import('./components/research/StockReturnSections')
  return <AdjustedSection config={config} study={data.study} methods={data.returnMethods} method={id==='real'?'real':'total'}/>
}

const node=document.getElementById('tni-embed')!
const {asset,slug,chart}=node.dataset
renderChart(asset!,slug!,chart!).then(content=>createRoot(node).render(content))
  .catch(()=>{node.textContent='Chart unavailable. Open the full research below.'})
