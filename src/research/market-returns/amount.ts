export const defaultAmount = 10_000
export function parseAmount(text: string) {
  const raw = text.trim().replace(/^\$\s*/, '')
  if (!/^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{0,2})?$/.test(raw)) return null
  const value = Number(raw.replaceAll(',', ''))
  return value >= 1 && value <= 1_000_000_000 ? value : null
}

export const amountLabel = (amount: number) => '$' + amount.toLocaleString('en-US', {
  minimumFractionDigits: Number.isInteger(amount) ? 0 : 2, maximumFractionDigits: 2,
})
