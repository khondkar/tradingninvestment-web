export async function copyChartEmbed(button: HTMLButtonElement) {
  const panel = button.closest('.tower-embed-panel')
  const field = panel?.querySelector('textarea')
  const status = panel?.querySelector('[role="status"]')
  if (!field || !status) return
  try {
    await navigator.clipboard.writeText(field.value)
    status.textContent = 'Embed code copied.'
  } catch {
    field.focus()
    field.select()
    status.textContent = 'Code selected. Use your device’s Copy command.'
  }
}
