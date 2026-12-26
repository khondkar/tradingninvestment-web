import { useState } from 'react'
import { drawReport, sourceCsv, type CsvRows, type ExportReport } from '../../research/leveraged-etf/soxlDownloads'

type DownloadProps = {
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

export default function SoxlDownloads({filename, report, data, tableCsv, page, logo}: DownloadProps) {
  const [failed,setFailed]=useState(false)
  const png = async () => {
    setFailed(false)
    try {
      const canvas=document.createElement('canvas')
      const context=canvas.getContext('2d')
      if (!context) throw Error('Canvas unavailable')
      const mark=(logo||page==='mmm-stock-price-returns-risk-backtests')?await (await import('./tniChartLogo')).tniChartLogo():undefined
      drawReport(context,report(),page,mark)
      canvas.toBlob(blob => {
        if (blob) save(blob,filename+'.png')
        else setFailed(true)
      },'image/png')
    } catch {
      setFailed(true)
    }
  }
  const csv = (rows:CsvRows, suffix='') =>
    save(new Blob([sourceCsv(rows,page)],{type:'text/csv;charset=utf-8'}),filename+suffix+'.csv')
  const icon=<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4" /></svg>
  return <div className="soxl-downloads" role="group" aria-label="Download TNI research">
    <button type="button" onClick={png}>{icon}Download PNG</button>
    <button type="button" onClick={() => csv(data ? data() : report().table)}>{icon}{tableCsv ? 'Daily CSV' : 'Download CSV'}</button>
    {tableCsv && <button type="button" onClick={() => csv(tableCsv(),'-summary')}>{icon}Table CSV</button>}
    {failed && <span role="alert">The image could not be saved. Please try the CSV download.</span>}
  </div>
}
