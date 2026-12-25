import fs from 'node:fs'
const dir=new URL('../src/pages/sectors/entries/',import.meta.url)
export const sectorEntries=fs.readdirSync(dir).filter(f=>/^xl[a-z]+\.json$/.test(f)).sort().map(f=>{
  const entry=JSON.parse(fs.readFileSync(new URL(f,dir),'utf8'))
  if(entry.publication.symbol.toLowerCase()+'.json'!==f)throw Error('Mismatched sector entry '+f)
  return entry
})
export const sectorPublications=sectorEntries.map(e=>e.publication)

export const dowStocks=JSON.parse(fs.readFileSync(new URL('../dow-catalog.json',dir),'utf8'))

export const indexFunds=JSON.parse(fs.readFileSync(new URL('../index-funds.json',dir),'utf8'))
