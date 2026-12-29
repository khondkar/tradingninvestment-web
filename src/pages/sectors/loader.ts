import {hasStudy} from './study/registry'
const volumes=import.meta.glob<{default:unknown}>('./study/*-volume.json')
const indexHistories=import.meta.glob<{default:unknown}>('./indexdata/{qqq,spy}.json')
const stocks=import.meta.glob<{default:unknown}>('./dow/*.json')
const histories=import.meta.glob<{default:unknown}>('./xl*.json')
export async function loadSector(key:string) {
  const fund=indexHistories['./indexdata/'+key+'.json']
  if(fund){
    const [{makeStudy},data]=await Promise.all([import('./IndexPage.jsx'),fund()])
    return makeStudy(data.default)
  }
  const stock=stocks['./dow/'+key+'.json']
  if(stock){
    const [{makeStudy},data]=await Promise.all([import('./DowPage.jsx'),stock()])
    return makeStudy(data.default)
  }
  const load=histories['./'+key+'.json']
  if (!load) throw Error('Unknown sector ETF '+key)
  const studyEnabled=hasStudy(key)
  const [{makeStudy}, data, study, volume]=await Promise.all([
    import('./Page.jsx'), load(), studyEnabled?import('./SectorDashboard.jsx'):undefined,
    studyEnabled?volumes['./study/'+key+'-volume.json']():undefined
  ])
  return makeStudy(data.default,study?options=>study.dashboard({...options,volume:volume?.default}):undefined)
}
