import { useEffect, useState } from 'react'

import fallbackSnapshot from '../data/market-today/snapshot.json'

export type MarketRecord = {
  ticker: string
  yahoo_symbol: string
  company: string
  sector: string
  industry: string
  price: number
  previous_close: number
  change: number
  change_pct: number
  price_source: string
  price_timestamp: string | null
  previous_close_date: string | null
}

export type Benchmark = {
  symbol: string
  name: string
  available: boolean
  price?: number
  previous_close?: number
  change?: number
  change_pct?: number
  price_source?: string
  price_timestamp?: string | null
  error?: string
}

export type SectorRecord = {
  sector: string
  stocks: number
  advancing: number
  declining: number
  unchanged: number
  positive_pct: number
  negative_pct: number
  average_change_pct: number
  median_change_pct: number
  health?: string
}

export type SectorHorizon = {
  label: string
  description: string
  refresh: string
  updated_at_et: string
  sectors: SectorRecord[]
  /** Percent returns keyed by sector and ticker, captured at updated_at_et. */
  returns_by_sector?: Record<string, Record<string, number>>
  listing_snapshot?: {updated_at_et:string;returns_by_sector:Record<string,Record<string,number>>}
}

export type PreviousUpdate = {
  updated_at_et: string
  quotes: Array<{ticker:string; price:number; bar:string|null}>
  replay?: boolean
}

export type PremarketBreadth = {
  previous_update?: PreviousUpdate
  updated_at_et: string
  previous_session: string
  source: string
  constituents?: Array<Pick<MarketRecord,'ticker'|'sector'|'company'|'price'|'previous_close'|'change_pct'> & {bar_start_et:string}>
  sectors: Array<Pick<SectorRecord,'sector'|'advancing'|'declining'|'unchanged'> & {expected:number}>
}

export type MarketTodaySnapshot = {
  previous_update?: PreviousUpdate
  premarket?: PremarketBreadth
  schema_version: number
  index: string
  generated_at_utc: string
  generated_at_et: string
  market_status: string
  source: string
  constituent_source?: string
  coverage: {
    expected: number
    successful: number
    failed: number
    pct: number
  }
  benchmarks: Benchmark[]
  breadth: {
    advancing: number
    declining: number
    unchanged: number
    total: number
    positive_pct: number
    negative_pct: number
  }
  sectors: SectorRecord[]
  sector_horizons: {
    methodology: string
    daily: SectorHorizon
    weekly: SectorHorizon
    monthly: SectorHorizon
    ytd: SectorHorizon
    coverage?: unknown
  }
  gainers: MarketRecord[]
  decliners: MarketRecord[]
  constituents: MarketRecord[]
  failures: unknown[]
}

export const marketApiBase = import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.DEV ? '' : 'https://quant-ai-agent.onrender.com')

const fallback =
  fallbackSnapshot as MarketTodaySnapshot

let cachedSnapshot: MarketTodaySnapshot = fallback
let requestPromise: Promise<MarketTodaySnapshot> | null = null

async function fetchSnapshot() {
  if (!requestPromise) {
    requestPromise = fetch(
      `${marketApiBase}/market/today`,
      { cache: 'no-store' },
    )
      .then((response) => {
        if (!response.ok) {
          throw new Error(
            `Market Today API returned ${response.status}`,
          )
        }

        return response.json()
      })
      .then((data: MarketTodaySnapshot) => {
        cachedSnapshot = data
        return data
      })
      .catch((error) => {
        console.error(
          'Market Today live snapshot fetch failed:',
          error,
        )
        return cachedSnapshot
      })
      .finally(() => {
        requestPromise = null
      })
  }

  return requestPromise
}

export function useMarketTodaySnapshot() {
  const [snapshot, setSnapshot] =
    useState<MarketTodaySnapshot>(cachedSnapshot)

  useEffect(() => {
    let active = true

    const refresh = () => {
      if (document.visibilityState === 'hidden') return

      fetchSnapshot().then((data) => {
        if (active) {
          setSnapshot((current) =>
            current.generated_at_utc === data.generated_at_utc &&
            current.premarket?.updated_at_et === data.premarket?.updated_at_et
              ? current
              : data,
          )
        }
      })
    }

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        refresh()
      }
    }

    refresh()

    const interval = window.setInterval(refresh, 60_000)

    document.addEventListener(
      'visibilitychange',
      onVisibilityChange,
    )

    return () => {
      active = false
      window.clearInterval(interval)
      document.removeEventListener(
        'visibilitychange',
        onVisibilityChange,
      )
    }
  }, [])

  return snapshot
}
