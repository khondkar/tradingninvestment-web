export const dowSorts = [
  { metric: 'weight', ascending: false, label: 'Index weight · High to low' },
  { metric: 'weight', ascending: true, label: 'Index weight · Low to high' },
  { metric: 'gain', ascending: false, label: 'Gain to peak · High to low' },
  { metric: 'gain', ascending: true, label: 'Gain to peak · Low to high' },
  { metric: 'dd', ascending: true, label: 'Loss from peak · Largest loss first' },
  { metric: 'dd', ascending: false, label: 'Loss from peak · Smallest loss first' },
  { metric: 'ytd', ascending: false, label: 'YTD return · High to low' },
  { metric: 'ytd', ascending: true, label: 'YTD return · Low to high' },
] as const

type Measure = typeof dowSorts[number]['metric']

// Keep the source in index-weight order for concentration figures and tied ranks.
export function rankDowHoldings<T extends Record<Measure, number | null>>(
  holdings: readonly T[], metric: Measure, ascending: boolean,
) {
  return [...holdings].sort((a, b) => {
    const left = a[metric], right = b[metric]
    if (left == null || right == null) return Number(left == null) - Number(right == null)
    return ascending ? left - right : right - left
  })
}
