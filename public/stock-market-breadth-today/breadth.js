const root = document.querySelector('.mb')
root.addEventListener('click', async event => {
  const button = event.target.closest('button')
  if (!button) return
  if (button.hasAttribute('data-copy')) {
    const input = button.parentNode.querySelector('textarea')
    input.select()
    try {
      await navigator.clipboard.writeText(input.value)
      button.textContent = 'Copied'
    } catch {
      button.textContent = 'Select and copy the HTML above'
    }
    return
  }
  if (button.hasAttribute('data-period')) {
    const table = button.closest('table')
    const th = button.closest('th')
    const descending = th.getAttribute('aria-sort') !== 'descending'
    const value = row => Number(row.cells[Number(button.dataset.period) + 1].dataset.return)
    const body = table.tBodies[0]
    table.querySelector('[aria-sort]')?.removeAttribute('aria-sort')
    th.setAttribute('aria-sort', descending ? 'descending' : 'ascending')
    body.append(...Array.from(body.rows).sort((a,b) => (value(b) - value(a)) * (descending ? 1 : -1)))
  }
})
document.addEventListener('click', event => {
  for (const open of root.querySelectorAll('.tools details[open]')) {
    if (!open.contains(event.target)) open.open = false
  }
})
root.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return
  const open = root.querySelector('.tools details[open]')
  if (open) {
    open.open = false
    open.querySelector('summary').focus()
  }
})
