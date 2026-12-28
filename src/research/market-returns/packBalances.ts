// Ending balances keep their exact vertical position. Pack ties and close neighbors horizontally.
export function pack(ys:number[],available:number,radius:number) {
  const order=ys.map((y,i)=>({y,i})).sort((a,b)=>a.y-b.y)
  const xs=new Array<number>(ys.length)
  let r=radius
  for(let tries=0;tries<60;tries++){
    const step=r*2.35
    const columns:number[]=[]
    for(const {y,i} of order){
      let col=columns.findIndex(last=>y-last>=step)
      if(col===-1)col=columns.length
      columns[col]=y
      xs[i]=r+col*step
    }
    if(columns.length*step<=available) break
    r*=.94
  }
  return {xs,r}
}
