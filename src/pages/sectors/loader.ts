const histories=import.meta.glob<{default:unknown}>('./xl*.json')
export async function loadSector(key:string) {
  const load=histories['./'+key+'.json']
  if (!load) throw Error('Unknown sector ETF '+key)
  const [{makeStudy}, data]=await Promise.all([import('./Page.jsx'),load()])
  return makeStudy(data.default)
}
