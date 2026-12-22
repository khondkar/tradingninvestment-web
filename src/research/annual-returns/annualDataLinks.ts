import type {AnnualReturnsAssetConfig} from './types'

const site = 'https://tradingninvestment.com'
const download = (path:string) => ({
  '@type':'DataDownload', encodingFormat:'text/csv', contentUrl:site+path,
})

// Use the same identities, dates and files in prerendered HTML and after React loads.
export function annualDataLinks(config:AnnualReturnsAssetConfig, through?:string) {
  const files=config.publicData
  if(!files) return {article:{},dataset:{}}
  if(!through) throw Error('Missing data date for '+config.symbol)
  const url=site+config.canonicalPath
  const articleId=url+'#article', datasetId=url+'#dataset'
  const peer=files.comparison
  const common={
    dateModified:through,
    isAccessibleForFree:true,
    creator:{'@type':'Person',name:config.author.name,url:site+config.author.url},
    license:site+'/research-license/',
  }
  return {
    article:{
      '@id':articleId,
      mainEntity:{'@id':datasetId},
    },
    dataset:{
      dateModified:through,
      '@id':datasetId,
      subjectOf:{'@id':articleId},
      temporalCoverage:config.startYear+'-01-01/'+through,
      description:config.name+' ('+config.symbol+') calendar-year returns from '+config.startYear+' through '+through+'. The CSV includes the closing date for each observation. Inflation-adjusted results use the separate CPI matching date.',
      variableMeasured:files.annualMeasures,
      distribution:download(config.csvPath),
      ...(peer && {hasPart:{
        ...common,
        '@type':'Dataset','@id':url+'#'+peer.section+'-data',url:url+'#'+peer.section,
        name:config.name+' and ETF comparison, daily adjusted closes',
        description:'Daily adjusted closes in USD for '+peer.symbols.join(', ')+'. Rows use matching trading days. Total returns account for splits and reinvested dividends.',
        temporalCoverage:peer.firstDate+'/'+through,
        variableMeasured:peer.symbols.map(s=>s+' adjusted close (USD)'),
        distribution:download(peer.path),
      }}),
    },
  }
}
