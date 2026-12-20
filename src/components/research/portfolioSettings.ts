export const fmt=(v:number|null)=>v===null?'—':(100*v).toFixed(Math.abs(v)>.999 && Math.abs(v)<1?3:2)+'%'
export const choices=[{label:'Monthly',value:1},{label:'Quarterly',value:3},{label:'Yearly',value:12},{label:'Never',value:0}]
