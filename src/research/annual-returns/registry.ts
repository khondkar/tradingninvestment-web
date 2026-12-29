import { spyAnnualReturnsConfig } from "./spy"
import { sqqqAnnualReturnsConfig } from './sqqq'
import { qldAnnualReturnsConfig } from "./qld"
import { uproAnnualReturnsConfig } from "./upro"
// ============================================================================
// TNI ANNUAL RETURNS — PUBLISHED RESEARCH REGISTRY
//
// This registry is the canonical publication list for annual-return research.
// A research asset must be registered here before it is considered published.
// Research listings, article listings, routes, and future sitemap generation
// should derive from this registry.
// ============================================================================

import { aaplAnnualReturnsConfig } from "./aapl"
import { brkbAnnualReturnsConfig } from "./brkb"
import { gsAnnualReturnsConfig } from "./gs"
import { googlAnnualReturnsConfig } from "./googl"
import { nkeAnnualReturnsConfig } from "./nke"
import { ibmAnnualReturnsConfig } from "./ibm"
import { jpmAnnualReturnsConfig } from "./jpm"
import { msAnnualReturnsConfig } from "./ms"
import { jnjAnnualReturnsConfig } from "./jnj"
import { amznAnnualReturnsConfig } from "./amzn"
import { crmAnnualReturnsConfig } from "./crm"
import { tqqqAnnualReturnsConfig } from "./tqqq"
import { qqqAnnualReturnsConfig } from "./qqq"
import { qqqmAnnualReturnsConfig } from "./qqqm"
import { iwmAnnualReturnsConfig } from "./iwm"
import { nvdlAnnualReturnsConfig } from "./nvdl"
import { amdlAnnualReturnsConfig } from "./amdl"
import { tsllAnnualReturnsConfig } from "./tsll"
import { soxlAnnualReturnsConfig } from "./soxl"
import { tslaAnnualReturnsConfig } from "./tsla"
import { dowAnnualReturnsConfig } from "./dow"
import { msftAnnualReturnsConfig } from "./msft"
import { nasdaqAnnualReturnsConfig } from "./nasdaq"
import { amdAnnualReturnsConfig } from "./amd"
import { industryConfig } from './industryStocks'
import { baAnnualReturnsConfig } from "./ba"
import { wmtAnnualReturnsConfig } from "./wmt"
import { catAnnualReturnsConfig } from "./cat"
import { nvdaAnnualReturnsConfig } from "./nvda"
import { sp500AnnualReturnsConfig } from "./sp500"
import type { AnnualReturnsAssetConfig } from "./types"

type AnnualReturnsResearchRegistryBase = {
  config: AnnualReturnsAssetConfig
  featured: boolean
  previewImage?: string
  additionalEtfSymbols?: string[]
}

type LegacyPublishedAnnualReturnsResearch = {
  legacyPublished: true
  publishAt?: never
}

type ScheduledAnnualReturnsResearch = {
  legacyPublished?: false
  publishAt: string
}

export type AnnualReturnsResearchRegistryEntry =
  AnnualReturnsResearchRegistryBase &
    (
      | LegacyPublishedAnnualReturnsResearch
      | ScheduledAnnualReturnsResearch
    )

// ============================================================================
// TNI ANNUAL RETURNS — PUBLISHED ASSETS
// ============================================================================

export const annualReturnsResearchRegistry:
  AnnualReturnsResearchRegistryEntry[] = [
    {
      config: sp500AnnualReturnsConfig,
      legacyPublished: true,
      featured: false,
      previewImage:
        "/images/sp500-annual-returns-preview.svg",
    },
    {
      config: dowAnnualReturnsConfig,
      legacyPublished: true,
      featured: true,
    },
    {
      config: nasdaqAnnualReturnsConfig,
      legacyPublished: true,
      featured: false,
      previewImage:
        nasdaqAnnualReturnsConfig.seo.socialImage,
    },
    {
      config: amdAnnualReturnsConfig, legacyPublished: true, featured: false,
    },
    { config: industryConfig("V"), publishAt: "2026-12-22T00:00:00-05:00", featured: false },
    { config: industryConfig("META"), publishAt: "2026-12-29T00:00:00-05:00", featured: false },
    { config: industryConfig("AVGO"), publishAt: "2026-12-22T00:00:00-05:00", featured: false },
    { config: industryConfig("MU"), publishAt: "2026-12-22T00:00:00-05:00", featured: false },
    { config: industryConfig("CSCO"), publishAt: "2026-12-22T00:00:00-05:00", featured: false },
    { config: industryConfig("HD"), publishAt: "2026-12-22T00:00:00-05:00", featured: false },
    { config: industryConfig("KO"), publishAt: "2026-12-22T00:00:00-05:00", featured: false },
    { config: industryConfig("DIS"), publishAt: "2026-12-22T00:00:00-05:00", featured: false },
    { config: industryConfig("CVX"), publishAt: "2026-12-22T00:00:00-05:00", featured: false },
    { config: industryConfig("UNH"), publishAt: "2026-12-22T00:00:00-05:00", featured: false },
    { config: baAnnualReturnsConfig, publishAt: "2026-12-22T00:00:00-05:00", featured: false },
    { config: wmtAnnualReturnsConfig, publishAt: "2026-12-22T00:00:00-05:00", featured: false },
    { config: catAnnualReturnsConfig, publishAt: "2026-12-20T00:00:00-05:00", featured: false },
    {
      config: nvdaAnnualReturnsConfig,
      legacyPublished: true,
      featured: false,
    },
    {
      config: msftAnnualReturnsConfig,
      legacyPublished: true,
      featured: false,
    },
    {
      config: aaplAnnualReturnsConfig,
      legacyPublished: true,
      featured: false,
    },
    {
      config: brkbAnnualReturnsConfig,
      legacyPublished: true,
      featured: false,
    },
    {
      config: gsAnnualReturnsConfig,
      legacyPublished: true,
      featured: false,
    },
    {
      config: googlAnnualReturnsConfig,
      legacyPublished: true,
      featured: false,
    },
    {
      config: ibmAnnualReturnsConfig,
      legacyPublished: true,
      featured: false,
    },
    {
      config: nkeAnnualReturnsConfig,
      legacyPublished: true,
      featured: false,
    },
    {
      config: jpmAnnualReturnsConfig,
      legacyPublished: true,
      featured: false,
    },
    {
      config: msAnnualReturnsConfig,
      legacyPublished: true,
      featured: false,
    },
    {
      config: jnjAnnualReturnsConfig,
      legacyPublished: true,
      featured: false,
    },
    {
      config: amznAnnualReturnsConfig,
      publishAt: "2026-10-06T17:00:00-04:00",
      featured: false,
    },
    {
      config: crmAnnualReturnsConfig,
      publishAt: "2026-10-08T17:00:00-04:00",
      featured: false,
    },
    {
      config: tslaAnnualReturnsConfig,
      legacyPublished: true,
      featured: false,
    },
    {
      config: tqqqAnnualReturnsConfig,
      legacyPublished: true,
      featured: false,
    },
    {
      config: qqqmAnnualReturnsConfig,
      additionalEtfSymbols: ['QQQ', 'IQQQ', 'VUG', 'SCHG'],
      publishAt: "2026-12-17T00:00:00-05:00",
      featured: false,
    },
    {
      config: qqqAnnualReturnsConfig,
      legacyPublished: true,
      featured: false,
    },
    {
      config: iwmAnnualReturnsConfig,
      legacyPublished: true,
      featured: false,
      previewImage:
        "/images/social/research/iwm-returns-tni-og.png",
    },
    {
      config: nvdlAnnualReturnsConfig,
      legacyPublished: true,
      featured: false,
    },
    {
      config: amdlAnnualReturnsConfig,
      legacyPublished: true,
      featured: false,
      previewImage:
        "/images/social/research/amdl-return-drawdown-and-recovery-tni-og.png",
    },
    { config: spyAnnualReturnsConfig, publishAt: "2026-12-04T00:00:00-05:00", featured: false },
    { config: sqqqAnnualReturnsConfig, publishAt: "2026-12-18T00:00:00-05:00", featured: false },
    { config: qldAnnualReturnsConfig, publishAt: "2026-12-02T00:00:00-05:00", featured: false, previewImage: "/images/social/qld-drawdown-recovery.png" },
    { config: uproAnnualReturnsConfig, legacyPublished: true, featured: false, previewImage: "/images/social/upro-tqqq-spy-drawdown-og.png" },
    {
      config: tsllAnnualReturnsConfig,
      legacyPublished: true,
      featured: false,
    },
    {
      config: soxlAnnualReturnsConfig,
      legacyPublished: true,
      featured: false,
    },
  ]

// ============================================================================
// TNI ANNUAL RETURNS — PUBLICATION SCHEDULING
// ============================================================================

export const isAnnualReturnsResearchPublished = (
  entry: AnnualReturnsResearchRegistryEntry,
  now = new Date(),
) => {
  if (entry.legacyPublished) return true

  const publishTime = new Date(entry.publishAt)

  return (
    !Number.isNaN(publishTime.getTime()) &&
    now.getTime() >= publishTime.getTime()
  )
}

export const publishedAnnualReturnsResearchRegistry =
  annualReturnsResearchRegistry.filter(
    (entry) => isAnnualReturnsResearchPublished(entry),
  )
