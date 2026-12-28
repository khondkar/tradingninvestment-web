import { ticks, tickStep } from 'd3'
import {amountLabel} from './amount'
import {money,pct} from './report'
import type {dividendPath} from './math'
export type Point = ReturnType<typeof dividendPath>[number]
export type PlotProps = {points:Point[];log:boolean;delay:number|null}
export const totalInk='#006653', priceInk='#24559a', ink='#09263c', muted='#354e64'
const fmt=(v:number,d:number)=>v.toLocaleString('en-US',{maximumFractionDigits:d})
export function dollars(v:number){
  if(v<1e6)return v>0&&v<100?'$'+fmt(v,2):money(v)
  const i=Math.min(5,Math.floor(Math.log10(v)/3))
  return '$'+fmt(v/1000**i,2)+['','K','M','B','T','Q'][i]
}
export function mark(v:number){return v>=1000?'$'+v.toLocaleString('en-US',{notation:'compact',maximumFractionDigits:1}):'$'+fmt(v,2)}
export const spoken=(v:number)=>v<100?amountLabel(Math.round(v*100)/100):money(v)
export const rate=(a:number,b:number,n:number)=>pct(100*((b/a)**(1/n)-1))
export function description(points:Point[],log:boolean){
  const first=points[0], end=points.at(-1)!, half=points[Math.floor((points.length-1)/2)]
  return 'U.S. stocks, '+(first.year+1)+'–'+end.year+'. '+amountLabel(first.price)+' grew to '+spoken(end.total)+' with dividends reinvested and '+spoken(end.price)+' from price changes alone. The gap was '+spoken(half.gap)+' at the end of '+half.year+' and '+spoken(end.gap)+' at the end of '+end.year+'. '+(log?'Logarithmic':'Linear')+' scale.'
}
export function geometry(width:number,points:Point[],log:boolean){
  const n=points.length-1,compact=width<630, tiny=width<355
  const H=compact?300:Math.round(Math.min(458,320+width*.133))
  const max=Math.max(...points.map(d=>d.total)), min=Math.min(...points.map(d=>d.price))
  const h=H-(compact?34:42), top=compact?24:32
  const step=tickStep(0,max,compact?4:5)
  const domain=log ? [Math.log10(min)-.07,Math.log10(max)+.08] : [0,max+step*.23]
  const y=(v:number)=>h-((log?Math.log10(v):v)-domain[0])/(domain[1]-domain[0])*(h-top)
  const stride=Math.max(1,Math.ceil((domain[1]-domain[0])/(compact?5:7)))
  const logTicks=!log ? [] : (domain[1]-domain[0]<1.6?[1,2,5]:[1]).flatMap(f=>Array.from(
    {length:Math.ceil(domain[1]-domain[0])+2},(_,i)=>f*10**(Math.floor(domain[0])+i)))
    .filter(v=>y(v)>=top-4&&y(v)<=h+1).sort((a,b)=>a-b)
  const values=log?logTicks.filter((_,i)=>i%stride===0):ticks(0,domain[1],compact?4:5)
  const labelSize=compact?12:15
  const left=Math.max(compact?35:56,Math.max(...values.map(v=>mark(v).length))*labelSize*.57+10)
  const right=width-(compact?9:width>835?194:166)
  const x=(i:number)=>left+i*(right-left)/n
  const segments=compact||n===20?4:6
  const dates=Array.from({length:segments+1},(_,i)=>Math.round(n*i/segments))
  return {n,compact,tiny,H,h,top,x,y,values,dates,labelSize,left,right}
}

// Dividends paid before the selected year are withdrawn. The balance
// compounds at the total-return rate starting in that calendar year.
export function delayedBalance(points:Point[],delay:number,i=points.length-1){
  if(i<=delay)return points[i].price
  if(delay===0)return points[i].total
  return points[delay].price*(points[i].total/points[delay].total)
}
export function multiple(r:number){
  return r.toLocaleString('en-US',{maximumFractionDigits:r<10?2:r<100?1:0})+'×'
}
