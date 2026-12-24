const stocks=import.meta.glob<{default:unknown}>('./dow/*.json')
const histories=import.meta.glob<{default:unknown}>('./xl*.json')
export async function loadSector(key:string) {
  const stock=stocks['./dow/'+key+'.json']
  if(stock){
    const [{makeStudy},data]=await Promise.all([import('./DowPage.jsx'),stock()])
    return makeStudy(data.default)
  }
  const load=histories['./'+key+'.json']
  if (!load) throw Error('Unknown sector ETF '+key)
  const [{makeStudy}, data]=await Promise.all([import('./Page.jsx'),load()])
  return makeStudy(data.default)
}
