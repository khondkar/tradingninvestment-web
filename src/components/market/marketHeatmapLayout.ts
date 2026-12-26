import * as d3 from 'd3'
import type { MarketRecord } from '../../hooks/useMarketTodaySnapshot'

export type HeatNode = {
  name: string
  stock?: MarketRecord
  weight?: number
  children?: HeatNode[]
}

export function makeHeatmapLayout(
  stocks: MarketRecord[],
  width: number,
  height: number,
  screen = false
) {
  const groups = [...d3.group(stocks, s => s.sector)]

  const strongest = (rows: MarketRecord[]) =>
    Math.max(0, ...rows.map(s => Math.abs(s.change_pct)))

  groups.sort((a, b) =>
    strongest(b[1]) - strongest(a[1]) ||
    a[0].localeCompare(b[0])
  )

  const children: HeatNode[] = groups.map(([name, rows]) => {
    const weights = rows.map(s =>
      Math.pow(
        Math.min(12, Math.max(.20, Math.abs(s.change_pct))),
        2.2
      )
    )

    // Global stock weights: identical daily moves receive
    // identical area weights, regardless of sector.
    // Sector area is the sum of its constituent stock weights.
    return {
      name,
      children: rows.map((stock, i) => ({
        name: stock.ticker,
        stock,
        weight: weights[i]
      }))
    }
  })

  const root = d3.hierarchy<HeatNode>({
    name: 'S&P 500',
    children
  })
    .sum(node => node.weight ?? 0)
    .sort((a, b) => {
      if (a.depth === 1 && b.depth === 1) {
        const peak = (node: HeatNode) =>
          Math.max(0, ...(node.children ?? []).map(
            child => Math.abs(child.stock?.change_pct ?? 0)
          ))
        return peak(b.data) - peak(a.data) ||
          a.data.name.localeCompare(b.data.name)
      }
      return (b.value ?? 0) - (a.value ?? 0)
    })

  if (screen) {
    // The screen needs room for each sector heading and a usable plot. Keep
    // the same sector order and stock weights as the exported chart.
    const tree = root as d3.HierarchyRectangularNode<HeatNode>
    const groups = tree.children ?? []
    const gap = 14
    const sum = (nodes: typeof groups) => d3.sum(nodes, n=> n.value ?? 0)
    function place(nodes: typeof groups, x: number, y: number, w: number, h: number) {
      if (!nodes.length) return
      if (nodes.length === 1) {
        const group = nodes[0]
        Object.assign(group, {x0:x, y0:y, x1:x+w, y1:y+h})
        d3.treemapSquarify(group, x, y + 36, x+w, y+h)
        return
      }
      // Split near half the activity. Constrain only the outer rectangles
      // so quiet sectors do not collapse below their heading.
      const total = sum(nodes)
      let split = 1
      while (split < nodes.length - 1 &&
        Math.abs(sum(nodes.slice(0,split+1))-total/2) < Math.abs(sum(nodes.slice(0,split))-total/2)) split++
      const a = nodes.slice(0,split), b = nodes.slice(split)
      const horizontal = w / 158 > h / 116
      const length = (horizontal ? w : h)-gap
      const perLine = Math.max(1,Math.floor(((horizontal?h:w)+gap)/(horizontal?130:172)))
      const room = (count:number) => Math.ceil(count / perLine) * (horizontal ? 172 : 130) - gap
      const minA=room(a.length), minB=room(b.length)
      const cut = Math.round(minA+minB>length ? length*minA/(minA+minB) :
        Math.max(minA, Math.min(length-minB, length*sum(a)/total)))
      if (horizontal) {
        place(a,x,y,cut,h)
        place(b,x+cut+gap,y,length-cut,h)
      } else {
        place(a,x,y,w,cut)
        place(b,x,y+cut+gap,w,length-cut)
      }
    }
    if (width < 630 && groups.length > 1) {
      // The phone view reads one sector at a time, in the same ranked order.
      let y=0
      const extra = Math.max(0,height-(groups.length-1)*gap-groups.length*172)
      for(const group of groups){
        const h = 172 + extra*(group.value ?? 0)/sum(groups)
        place([group],0,y,width,h)
        y+=h+gap
      }
    } else place(groups,0,0,width,height)
    return tree
  }

  return d3.treemap<HeatNode>()
    .size([width, height])
    .paddingOuter(7)
    .paddingInner(node => node.depth === 0 ? 9 : 3)
    .paddingTop(node => node.depth === 1 ? 38 : 0)
    .round(true)(root)
}
