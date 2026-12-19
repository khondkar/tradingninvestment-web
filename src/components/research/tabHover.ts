// Count time at rest, not time spent crossing a tab on the way to its panel.
// Allow one pixel of pointer jitter without making intentional hovers feel slow.
export function createTabHover() {
  let pending: HTMLElement | null = null
  let timer: ReturnType<typeof setTimeout> | undefined
  let x = 0, y = 0

  function cancel() {
    clearTimeout(timer)
    timer = undefined
    pending = null
  }

  function move(target: HTMLElement, clientX: number, clientY: number, choose: () => void, crossing = false) {
    if (pending === target && (timer === undefined ||
      (Math.abs(clientX - x) <= 1 && Math.abs(clientY - y) <= 1))) return
    cancel()
    pending = target
    x = clientX
    y = clientY
    timer = setTimeout(() => {
      timer = undefined
      if (target.isConnected && target.matches(':hover')) choose()
      else cancel()
    }, crossing ? 650 : 180)
  }

  function leave(next: EventTarget | null) {
    if (pending && (!(next instanceof Node) || !pending.contains(next))) cancel()
  }

  return {move, leave, cancel}
}
