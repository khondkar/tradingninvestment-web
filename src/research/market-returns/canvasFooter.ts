import { chartStyle, tniMark } from './tniMark.ts'
const { brandInk, brandName, markScale, nameX, nameY, nameSize, rule, credit, byline } = chartStyle

export function drawChartBrand(c:CanvasRenderingContext2D,x:number,y:number,scale=1){
  c.save()
  c.translate(x,y)
  c.scale(scale,scale)
  c.save()
  c.scale(markScale,markScale)
  for(const path of tniMark.paths){
    c.fillStyle=path.fill==='#fff'?brandInk:path.fill
    c.fill(new Path2D(path.d))
  }
  c.restore()
  c.font='bold '+nameSize+'px Arial, sans-serif'
  c.textBaseline='alphabetic'
  c.textAlign='left'
  c.fillStyle=brandInk
  c.fillText(brandName,nameX,nameY)
  c.restore()
}

export function drawChartFooter(c:CanvasRenderingContext2D,left:number,right:number,top:number,height:number,scale:number){
  c.save()
  c.fillStyle='#fff'
  c.fillRect(left,top,right-left,height)
  c.fillStyle=rule
  c.fillRect(left,top,right-left,Math.max(1,scale))
  drawChartBrand(c,left,top+(height-tniMark.height*markScale*scale)/2,scale)
  c.fillStyle=credit
  c.font='600 '+Math.round(19*scale)+'px Arial, sans-serif'
  c.textBaseline='middle'
  c.textAlign='right'
  c.fillText(byline,right,top+height/2+1)
  c.restore()
}
