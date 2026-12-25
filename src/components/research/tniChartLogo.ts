import brand from '../../pages/xlf/mc-meta.json' with {type:'json'}

export async function tniChartLogo(){
  const icon=new Image()
  const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="96" height="96">'+brand.logo+'</svg>'
  icon.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)
  await icon.decode()
  return icon
}
