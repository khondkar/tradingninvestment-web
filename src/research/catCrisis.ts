import {stock} from './catStudy'

// Fix the entry to the pre-crisis closing high. Use the same dates and
// principal for both paths so only the treatment of distributions differs.
const rows=stock.filter(p=>p.date>='2007-07-19'&&p.date<='2010-12-31')
const first=rows[0]
export const capital=10000
export const path=rows.map(r=>({
  date:r.date,
  price:capital*r.price/first.price,
  total:capital*r.cat/first.cat,
}))
export const bottom=path.reduce((a,b)=>a.price<b.price?a:b)
export const totalRecovery=path.find(r=>r.date>bottom.date&&r.total>=capital)!
export const priceRecovery=path.find(r=>r.date>bottom.date&&r.price>=capital)!
export const earlier=(Date.parse(priceRecovery.date)-Date.parse(totalRecovery.date))/86400000
