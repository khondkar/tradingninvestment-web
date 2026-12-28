import ChartActions from '../../chart-sharing/ChartActions'
import type { ReactNode } from 'react'
import { drawReport, sourceCsv, type CsvRows, type ExportReport } from '../../research/leveraged-etf/soxlDownloads'

type DownloadProps = {
  embedButton?: ReactNode
  logo?: boolean
  page?: string
  filename: string
  report: () => ExportReport
  data?: () => CsvRows
  tableCsv?: () => CsvRows
}

function save(file:Blob, filename:string) {
  const url=URL.createObjectURL(file)
  const link=document.createElement('a')
  link.href=url
  link.download='TNI-'+filename
  document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(()=>URL.revokeObjectURL(url),60000)
}

export default function SoxlDownloads({filename, report, data, tableCsv, page, embedButton}: DownloadProps) {
  const file = async () => {
      const canvas=document.createElement('canvas')
      const context=canvas.getContext('2d')
      if (!context) throw Error('Canvas unavailable')
      const mark=await (await import('./tniChartLogo')).tniChartLogo()
      drawReport(context,report(),page,mark)
      const blob=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,'image/png'))
      if(!blob)throw Error('PNG unavailable')
      return new File([blob],'TNI-'+filename+'.png',{type:'image/png'})
  }
  const csv = (rows:CsvRows, suffix='') =>
    save(new Blob([sourceCsv(rows,page)],{type:'text/csv;charset=utf-8'}),filename+suffix+'.csv')
  const icon=<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4" /></svg>
  return <div className="soxl-downloads" role="group" aria-label="Download TNI research">
    <ChartActions source={file} title={filename.replaceAll('-',' ')} download embed={!embedButton}/>
    {embedButton}
    <button type="button" onClick={() => csv(data ? data() : report().table)}>{icon}{tableCsv ? 'Daily CSV' : 'Download CSV'}</button>
    {tableCsv && <button type="button" onClick={() => csv(tableCsv(),'-summary')}>{icon}Table CSV</button>}
  </div>
}
