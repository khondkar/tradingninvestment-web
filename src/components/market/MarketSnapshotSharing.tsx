import "./MarketSnapshotSharingPanel.css"
import { useState } from 'react'
import * as d3 from 'd3'
import { makeHeatmapLayout } from './marketHeatmapLayout'
import { heatStyle, type HeatRow as MarketRecord, type Interval } from './heatData'
import { percent as pct } from './overviewData'
import { brief } from './sectorData'
import { embedMarketImage } from './marketEmbed'
import { drawMarketLogo } from './downloadSectorPng'

type SectorSummary = { sector: string; average_change_pct: number }
type Kind = 'leaders' | 'top5' | 'heatmap'

type Props = {
  period:Interval
  periodLabel:string
  shareUrl:string
  stocks: MarketRecord[]
  sectors: SectorSummary[]
  sector: string
  timestamp?: string | null
}

const formats: { key: Kind; label: string }[] = [
  { key: 'leaders', label: 'Sector Leaders & Laggards' },
  { key: 'top5', label: 'Top 5 Gainers & Losers' },
  { key: 'heatmap', label: 'Heat Map' },
]


const shortSector = (name: string) =>
  name.replace('Information Technology', 'Technology')
      .replace('Communication Services', 'Communication')

function box(
  c: CanvasRenderingContext2D,
  x: number, y: number, w: number, h: number,
  fill: string, radius = 15
) {
  c.fillStyle = fill
  c.beginPath()
  c.roundRect(x, y, w, h, radius)
  c.fill()
}

function write(
  c: CanvasRenderingContext2D,
  value: string, x: number, y: number,
  size = 28, color = '#16273D',
  align: CanvasTextAlign = 'left'
) {
  c.font = `800 ${size}px Arial, sans-serif`
  c.fillStyle = color
  c.textAlign = align
  c.fillText(value, x, y)
  c.textAlign = 'left'
}



function sectorSummaries(stocks: MarketRecord[]) {
  return [...d3.group(stocks, s => s.sector)].map(
    ([sector, rows]) => ({
      sector,
      average_change_pct: d3.mean(rows, s => s.change_pct) ?? 0
    })
  )
}

function createImage({
  stocks, sectors, sector, timestamp, kind, periodLabel, period
}: Props & { kind: Kind }) {
  const filtered = sector === 'all'
    ? stocks
    : stocks.filter(s => s.sector === sector)

  if (!filtered.length) {
    throw new Error('No market data for this selection.')
  }

  const all = sector === 'all'
  const sectorName = all ? 'S&P 500' : shortSector(sector)
  const title = kind === 'leaders'
    ? `${sectorName} Leaders & Laggards`
    : kind === 'top5'
      ? `${sectorName} Top 5 Gainers & Losers`
      : `${sectorName} Heat Map`

  const width = kind === 'heatmap' || kind === 'top5' || kind === 'leaders' ? 1600 : 1200
  const height = kind === 'heatmap'
    ? (all ? 1600 : 1060)
    : kind === 'top5' ? (all ? 2850 : 2150)
    : kind === 'leaders' ? (all ? 2350 : 1900) : 800

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height

  const c = canvas.getContext('2d')
  if (!c) throw new Error('Canvas export is unavailable.')

  c.fillStyle = '#FFFFFF'
  c.fillRect(0, 0, width, height)

  box(c, 0, 0, width, 218, '#0c293c', 0)
  write(c, 'S&P 500', 55, 82, 36, '#c0f1e2')
  write(c, periodLabel + ' · Price returns', 55, 159, 46, '#FFFFFF')
  const date = timestamp && !Number.isNaN(Date.parse(timestamp))
    ? new Date(timestamp).toLocaleString('en-US', {
        timeZone: 'America/New_York',
        month: 'short', day: 'numeric', year: 'numeric',
        hour: 'numeric', minute: '2-digit'
      }) + ' ET'
    : 'Snapshot time unavailable'

  write(c, title, 55, 290, kind === 'heatmap' ? 44 : 47)
  write(c, `Snapshot · ${date}`, 55, 331, 22, '#39495B')

  if (kind === 'leaders') {
    const rows = all
      ? (sectors.length ? sectors : sectorSummaries(stocks))
          .filter(s => Number.isFinite(s.average_change_pct))
          .map(s => ({
            name: shortSector(s.sector),
            ticker: 'SECTOR',
            value: s.average_change_pct
          }))
      : filtered.map(s => ({
          name: s.company,
          ticker: s.ticker,
          value: s.change_pct
        }))

    rows.sort((a, b) => b.value - a.value)
    const leaders = [
      { data: rows[0], label: all ? 'LEADING SECTOR' : 'LEADING STOCK' },
      { data: rows[rows.length - 1],
        label: all ? 'LAGGING SECTOR' : 'LAGGING STOCK' }
    ]

    leaders.forEach(({ data, label }, i) => {
      const x = i === 0 ? 55 : 610
      box(c, x, 380, 535, 290, data.value>=0 ? '#006552' : '#ab2148', 15)
      write(c, label, x + 25, 431, 23, '#FFFFFF')
      write(c, data.name.slice(0, 30), x + 25, 495, 29, '#FFFFFF')
      if (!all) write(c, data.ticker, x + 25, 541, 24, '#FFFFFF')
      write(c, pct(data.value), x + 25, 625, 61, '#FFFFFF')
    })
  }


  if (kind === 'top5') {
    const lists = [
      {
        title: 'TOP 5 GAINERS',
        color: '#087544',
        background: '#EAF6EE',
        rows: [...filtered]
          .filter(s => s.change_pct > 0)
          .sort((a, b) => b.change_pct - a.change_pct)
          .slice(0, 5)
      },
      {
        title: 'TOP 5 LOSERS',
        color: '#B42332',
        background: '#FCEEEF',
        rows: [...filtered]
          .filter(s => s.change_pct < 0)
          .sort((a, b) => a.change_pct - b.change_pct)
          .slice(0, 5)
      }
    ]

    lists.forEach(({ title, color, background, rows }, column) => {
      const x = column === 0 ? 55 : 610

      box(c, x, 380, 535, 64, color, 12)
      write(c, title, x + 20, 423, 25, '#FFFFFF')

      if (!rows.length) {
        write(c, 'None in this snapshot', x + 18, 500, 20)
      }

      rows.forEach((stock, i) => {
        const y = 462 + i * 112

        box(c, x, y, 535, 100, background, 9)

        write(c, `${i + 1}. ${stock.ticker}`,
          x + 15, y + 35, 26)

        write(c, stock.company.slice(0, 27),
          x + 15, y + 73, 17, '#203047')

        write(c, pct(stock.change_pct),
          x + 518, y + 50, 26, color, 'right')
      })
    })
  }


  if (kind === 'heatmap' || kind === 'top5' || kind === 'leaders') {
    const x0 = 55
    const y0 = kind === 'top5' ? 1110 : kind === 'leaders' ? 760 : 365
    const mapWidth = width - 110
    const mapHeight = height - y0 - 120

    if (kind === 'top5') {
      write(
        c,
        `${sectorName} HEAT MAP`,
        55, 1070, 29, '#14263C'
      )
    }

    if (kind === 'leaders') {
      write(
        c,
        `${sectorName} HEAT MAP`,
        55, 720, 29, '#14263C'
      )
    }

    const tree = makeHeatmapLayout(
      filtered, mapWidth, mapHeight
    )

    for (const group of tree.children ?? []) {
      const x = x0 + group.x0
      const y = y0 + group.y0
      const w = group.x1 - group.x0
      const h = group.y1 - group.y0

      box(c, x, y, w, h, '#f1f6f7', 7)

      if (w >= 95 && h >= 38) {
        write(
          c,
          brief(group.data.name),
          x + 10, y + 26,
          Math.min(20, (w-18)/(.62*brief(group.data.name).length)),
          '#092437'
        )
      }

      for (const leaf of group.leaves()) {
        const stock = leaf.data.stock!
        const lx = x0 + leaf.x0
        const ly = y0 + leaf.y0
        const lw = leaf.x1 - leaf.x0
        const lh = leaf.y1 - leaf.y0

        if (lw <= 0 || lh <= 0) continue

        const {color,background}=heatStyle(stock.change_pct,period)
        box(c, lx, ly, lw, lh,background, 2)

        const highlighted = group.children?.[0]===leaf

        if (highlighted && lw > 26 && lh > 26) {
          c.save()
          c.beginPath()
          c.arc(lx+lw-10,ly+10,5,0,Math.PI*2)
          c.fillStyle='#ffd05a'
          c.fill()
          c.strokeStyle='#705008'
          c.stroke()
          c.restore()
        }

        if (lw >= stock.ticker.length * 12 + 12 &&
            lh >= 28) {
          const cx = lx + lw / 2
          const cy = ly + lh / 2
          const hasReturn = lw >= 92 && lh >= 56

          const size=Math.floor(Math.min(40,(lw-12)/(.82*stock.ticker.length),lh*(hasReturn?.34:.55)))
          write(c, stock.ticker, cx,
            cy + (hasReturn ? -3 : size*.35),
            size, color, 'center')

          if (hasReturn) {
            const amount=Math.min(24,size*.8,(lw-8)/(.62*pct(stock.change_pct).length))
            write(c, pct(stock.change_pct), cx,
              cy + amount+3, amount, color, 'center')
          }
        }
      }
    }
  }

  c.fillStyle = '#14263C'
  c.fillRect(0, height - 78, width, 78)
  write(c, 'TradingNInvestment', 111, height - 28,
    25, '#FFFFFF')
  write(c, 'Data may be delayed · Price returns',
    width - 55, height - 28, 20, '#E2EAF4', 'right')

  const filename = `TNI-${periodLabel.replaceAll(" ","-")}-${kind}-${sector === 'all'
    ? 'sp500' : sector.toLowerCase().replace(/[^a-z0-9]+/g, '-')
  }.png`

  return { canvas, title, filename }
}

export async function fullHeatmapPng(props:Props){
  const {canvas,filename}=createImage({...props,kind:'heatmap'})
  await drawMarketLogo(canvas.getContext('2d')!,55,canvas.height-61)
  const blob=await new Promise<Blob>((ok,fail)=>canvas.toBlob(b=>b?ok(b):fail(new Error('PNG unavailable')),'image/png'))
  return new File([blob],filename,{type:'image/png'})
}

export default function MarketSnapshotSharing(props: Props) {
  const [status, setStatus] = useState('')

  async function exportCard(kind: Kind, share: boolean, embed=false) {
    try {
      setStatus('')
      const { canvas, title, filename } =
        createImage({ ...props, kind })

      await drawMarketLogo(canvas.getContext('2d')!,55,canvas.height-61)
      if(embed){
        const image=await new Promise<Blob>((ok,fail)=>canvas.toBlob(b=>b?ok(b):fail(new Error('PNG unavailable')),'image/png'))
        await embedMarketImage(image, title+' · '+props.periodLabel)
        return
      }
      const dataURL = canvas.toDataURL('image/png')
      const binary = atob(dataURL.split(',')[1])
      const bytes = new Uint8Array(binary.length)
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i)
      }

      const file = new File([bytes], filename, {
        type: 'image/png'
      })

      if (share && navigator.share &&
          navigator.canShare?.({ files: [file] })) {
        await navigator.share({
          files: [file],
          title,
          text: `TradingNInvestment market snapshot: ${title}`
        })
        setStatus('Share action completed.')
        return
      }

      const a = document.createElement('a')
      a.href = dataURL
      a.download = filename
      document.body.appendChild(a)
      a.click()
      a.remove()

      setStatus(share
        ? 'PNG downloaded. You can upload it to your social app.'
        : `Downloaded ${filename}`)
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return
      setStatus(error instanceof Error
        ? error.message
        : 'Unable to generate PNG.')
    }
  }


  function shareSocial(kind: Kind, platform: 'linkedin' | 'x') {
    const sectorName = props.sector === 'all'
      ? 'S&P 500'
      : shortSector(props.sector)

    const description = kind === 'leaders'
      ? 'Leaders & Laggards + Heatmap'
      : kind === 'top5'
        ? 'Top 5 Gainers & Losers + Heatmap'
        : 'Heatmap'

    const title = `${sectorName} ${props.periodLabel} ${description} | TradingNInvestment`
    const pageUrl = props.shareUrl

    const destination = platform === 'linkedin'
      ? `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(pageUrl)}`
      : `https://x.com/intent/tweet?text=${encodeURIComponent(title)}&url=${encodeURIComponent(pageUrl)}`

    // Open the composer directly from the user click.
    window.open(destination, '_blank', 'noopener,noreferrer')

    // Download the matching selected-sector PNG.
    void exportCard(kind, false)
  }

  return (
    <section
      className="tni-snapshot-share-panel"
      aria-label="Download and share market snapshots"
    >
      <span className="tni-snapshot-share-eyebrow">TAKE THE MARKET PICTURE WITH YOU</span>
      <h2>Share this market snapshot</h2>
      <p className="tni-snapshot-share-intro">
        Download a chart or share it with your network.
        Each card uses your selected sector and the displayed market data.
      </p>

      <div className="tni-snapshot-share-formats">
        {formats.map(format => (
          <div key={format.key} className="tni-snapshot-share-format">
            <strong>{format.label}</strong>
            <div className="tni-snapshot-share-actions">
              <button type="button"
                className="tni-snapshot-share-primary"
                disabled={!props.stocks.length}
                onClick={() => void exportCard(format.key, true)}>
                Share snapshot ↗
              </button>
              <button type="button"
                className="tni-snapshot-share-download"
                disabled={!props.stocks.length}
                onClick={() => void exportCard(format.key, false)}>
                Download PNG ↓
              </button>
              <button type="button"
                disabled={!props.stocks.length}
                onClick={() => shareSocial(format.key, 'linkedin')}>
                LinkedIn ↗
              </button>
              <button type="button"
                disabled={!props.stocks.length}
                onClick={() => shareSocial(format.key, 'x')}>
                Post to X ↗
              </button>
              <button type="button" data-market-embed={format.key} disabled={!props.stocks.length}
                onClick={()=>void exportCard(format.key,false,true)}>Embed</button>
            </div>
          </div>
        ))}
      </div>

      <p className="tni-snapshot-share-help">
        LinkedIn and X open a sharing window and download
        the selected PNG. Attach the PNG before posting.
      </p>
      <p role="status" className="tni-snapshot-share-status">{status}</p>
    </section>
  )
}
