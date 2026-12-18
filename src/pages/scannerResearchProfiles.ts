import { sqqqAnnualReturnsConfig } from '../research/annual-returns/sqqq'
import { qldAnnualReturnsConfig } from '../research/annual-returns/qld'
import { uproAnnualReturnsConfig } from '../research/annual-returns/upro'
import { tqqqAnnualReturnsConfig } from '../research/annual-returns/tqqq'
import { soxlAnnualReturnsConfig } from '../research/annual-returns/soxl'
import { nvdlAnnualReturnsConfig } from '../research/annual-returns/nvdl'
import { amdlAnnualReturnsConfig } from '../research/annual-returns/amdl'
import { tsllAnnualReturnsConfig } from '../research/annual-returns/tsll'
import type { AnnualReturnsAssetConfig } from '../research/annual-returns/types'

// Reuse editorial metadata; never turn an unverified candidate into a verified listing.
export const scannerResearchProfiles: Record<string, AnnualReturnsAssetConfig> = {
  TQQQ: tqqqAnnualReturnsConfig, SQQQ: sqqqAnnualReturnsConfig, SOXL: soxlAnnualReturnsConfig,
  NVDL: nvdlAnnualReturnsConfig, TSLL: tsllAnnualReturnsConfig,
  AMDL: amdlAnnualReturnsConfig, QLD: qldAnnualReturnsConfig, UPRO: uproAnnualReturnsConfig,
}
