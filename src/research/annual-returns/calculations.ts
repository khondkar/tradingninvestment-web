// ============================================================================
// TNI ANNUAL RETURNS — GENERIC PERIOD RETURN CALCULATIONS
// ============================================================================

export type AnnualReturnRow = {
  year: number
  value: number
}

export type AnnualReturnsCalculationDataset = {
  current_year: {
    year: number
    label: string
    return_pct: number
    through_date?: string
  } | null
  data: AnnualReturnRow[]
  summary?: { end_year: number }
  latest_close?: { date: string }
}

// Between the final close and the first new trading session there is no YTD row.
export function lastCompletedYear(dataset: AnnualReturnsCalculationDataset) {
  if (dataset.current_year) return dataset.current_year.year - 1
  return dataset.summary?.end_year ?? Math.max(...dataset.data.map(row => row.year))
}

export function annualThrough(dataset: AnnualReturnsCalculationDataset) {
  return dataset.current_year?.through_date ?? dataset.latest_close?.date
}

// A benchmark can already have a full December close while an asset is still YTD.
export function matchingBenchmarkReturns(
  asset: AnnualReturnsCalculationDataset,
  benchmark: AnnualReturnsCalculationDataset,
) {
  const end = Math.min(lastCompletedYear(asset), lastCompletedYear(benchmark))
  const matches = new Map(benchmark.data.filter(row => row.year <= end).map(row => [row.year, row.value]))
  const current = asset.current_year
  const peer = benchmark.current_year
  if (current?.through_date && current.year === peer?.year && current.through_date === peer.through_date) {
    matches.set(current.year, peer.return_pct)
  }
  return matches
}

export type CompletedPeriodReturn = {
  years: number
  startYear: number
  endYear: number
  cumulativeReturnPct: number
  annualizedReturnPct: number
  arithmeticMeanPct: number
}

export function calculateCompletedPeriodReturn(
  dataset: AnnualReturnsCalculationDataset,
  years: number,
): CompletedPeriodReturn | null {
  if (
    !Number.isInteger(years) ||
    years < 1
  ) {
    return null
  }

  // ==========================================================================
  // TNI ANNUAL RETURNS — COMPLETED PERIOD CALENDAR CONTINUITY
  //
  // Require the exact N completed calendar years ending at the last full year.
  // Missing years or duplicate years invalidate the period.
  // ==========================================================================

  const expectedEndYear = lastCompletedYear(dataset)
  const expectedStartYear = expectedEndYear - years + 1

  const selectedYears =
    dataset.data
      .filter(
        (row) =>
          row.year >=
            expectedStartYear &&
          row.year <=
            expectedEndYear,
      )
      .sort(
        (a, b) =>
          a.year - b.year,
      )

  const hasContinuousYears =
    selectedYears.length ===
      years &&
    selectedYears.every(
      (row, index) =>
        row.year ===
        expectedStartYear +
          index,
    )

  if (!hasContinuousYears) {
    return null
  }

  const growthFactor =
    selectedYears.reduce(
      (growth, row) =>
        growth *
        (1 + row.value / 100),
      1,
    )

  const cumulativeReturnPct =
    (growthFactor - 1) * 100

  const annualizedReturnPct =
    (
      Math.pow(
        growthFactor,
        1 / years,
      ) - 1
    ) * 100

  return {
    years,
    startYear:
      selectedYears[0].year,
    endYear:
      selectedYears[
        selectedYears.length - 1
      ].year,
    cumulativeReturnPct,
    annualizedReturnPct,
    arithmeticMeanPct: selectedYears.reduce((sum, row) => sum + row.value, 0) / years,
  }
}
