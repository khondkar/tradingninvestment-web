import type results from './results.json'

// The content and SVG charts render on the server. Only the controls need JavaScript.
export function attachCharts(root: HTMLElement, D: typeof results) {
  const listeners = new AbortController()
  const listen = <K extends keyof HTMLElementEventMap>(
    element: HTMLElement,
    event: K,
    handler: (event: HTMLElementEventMap[K]) => void,
  ) => element.addEventListener(event, handler, { signal: listeners.signal })

  const by = <T extends HTMLElement = HTMLElement>(id: string) => root.querySelector<T>('#' + id)!,
    funds = ['QQQ', 'QLD', 'TQQQ'],
    rules = ['Monthly', '20% dip', '200-day SMA'],
    who = ['Alex', 'Sam', 'Jordan'],
    colors = ['#82c5ff', '#ffb46e', '#c9b1ff'],
    cur = (v: number, places = 0) =>
      '$' +
      Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: places, maximumFractionDigits: places }),
    delta = (v: number) => (Math.abs(v) < 0.5 ? '' : v < 0 ? '−' : '+') + cur(v)
  const date = (s: string, monthly = false) =>
    new Date(s + 'T12:00:00Z').toLocaleDateString('en-US', {
      month: 'short',
      year: 'numeric',
      day: monthly ? undefined : 'numeric',
      timeZone: 'UTC',
    })
  const win = (nums: number[]) => nums.indexOf(Math.max(...nums))
  function stats(f: number, t = 0) {
    const rows = D.tests[t].map((m) => m[f]),
      counts = [0, 0, 0],
      med = [0, 0, 0]
    rows.forEach((r) => counts[win(r)]++)
    for (let j = 1; j < 3; j++) {
      const a = rows.map((r) => r[j] - r[0]).sort((a, b) => a - b)
      med[j] = (a[40] + a[41]) / 2
    }
    return [rows[81], counts, med]
  }
  function selectButton(list: HTMLElement[], check: (button: HTMLElement) => boolean) {
    list.forEach((b) => b.setAttribute('aria-pressed', check(b) ? 'true' : 'false'))
  }
  const covers = [...root.querySelectorAll<HTMLElement>('[data-card]')]
  const title = ['Where did $500 a month finish?', 'Who won most often?', 'How did waiting compare?']
  const subtitle = [
    'December 2016 – November 2026  ·  $60,000 deposited per account',
    '82 overlapping ten-year tests per fund  ·  March 2010 – November 2026',
    'Median difference in final balances versus monthly buying  ·  82 starts',
  ]
  const captions = [
    'Read down each column. The highlighted balance won that fund’s three-way comparison. All balances include unspent cash.',
    'Each column totals 82. A win means the highest ending balance among the three buying rules for that fund.',
    'Monthly investing is the baseline. A negative gap means the rule typically finished behind monthly buying.',
  ]
  covers.forEach((b) =>
    listen(b, 'click', () => {
      const m = +b.dataset.card!
      selectButton(covers, (x) => x === b)
      by('covertitle').textContent = title[m]
      by('covertip').textContent = subtitle[m]
      by('covercap').textContent = captions[m]
      const a = funds.map((_, j) => stats(j)[m])
      by('coverrows').innerHTML = rules
        .map(
          (rule, k) =>
            '<tr><th scope="row">' +
            rule +
            '</th>' +
            a
              .map(
                (values) =>
                  '<td><span class="' +
                  (win(values) === k ? 'best' : '') +
                  '">' +
                  (m === 0 ? cur(values[k]) : m === 1 ? values[k] : k ? delta(values[k]) : '$0') +
                  '</span></td>',
              )
              .join('') +
            '</tr>',
        )
        .join('')
    }),
  )
  function balances(wrap: HTMLElement, labels: string[], col: string[]) {
    wrap.innerHTML = labels
      .map(
        (l, i) =>
          '<div><span><i style="background:' +
          col[i] +
          '"></i>' +
          l +
          '</span><b style="color:' +
          col[i] +
          '"></b></div>',
      )
      .join('')
    return [...wrap.querySelectorAll('b')]
  }
  const active: Array<() => void> = []
  root.querySelectorAll<HTMLElement>('.trend').forEach((el) => {
    const $ = <T extends Element = HTMLElement>(q: string) => el.querySelector<T>(q)!,
      start = D.days.indexOf(el.dataset.from!),
      end = D.days.indexOf(el.dataset.to!),
      mode = el.dataset.type,
      isSignal = mode === 'signal',
      col = isSignal ? ['#f6f9fb', '#c9b1ff', '#81dfc3'] : colors,
      labels = isSignal ? ['QQQ', '200-day SMA', 'Dip threshold'] : ['Alex', 'Sam', 'Jordan'],
      values = isSignal ? D.sigs : D.balances,
      outputs = balances($('.reading'), labels, col),
      slider = $<HTMLInputElement>('input'),
      btn = $('.play'),
      clip = $<SVGRectElement>('clipPath rect'),
      time = $<HTMLTimeElement>('time'),
      line = $('.cursorline'),
      plot = $('.plot'),
      dots = [...el.querySelectorAll<HTMLElement>('.dots i')],
      stops = [...el.querySelectorAll<HTMLElement>('[data-stop]')]
    const low = +el.dataset.low!,
      high = +el.dataset.high!
    const showCash = mode === 'crash' || mode === 'all' || mode === 'finish'
    const ledger = showCash
      ? [...el.querySelectorAll('.reading>div')].map((cell) => {
          const detail = document.createElement('small')
          detail.className = 'holding'
          cell.append(detail)
          return detail
        })
      : []
    let frame = 0,
      k = end
    function stop() {
      cancelAnimationFrame(frame)
      frame = 0
      btn.textContent = 'Replay chart'
    }
    active.push(stop)
    function show(i: number) {
      i = Math.round(Math.max(start, Math.min(end, i)))
      k = i
      const x = (i - start) / (end - start),
        s = D.days[i]
      clip.setAttribute('width', (1000 * x + 0.05).toFixed(3))
      line.style.left = 100 * x + '%'
      time.dateTime = s
      time.textContent = date(s)
      slider.value = String(i)
      slider.setAttribute('aria-valuetext', date(s))
      for (let n = 0; n < 3; n++) {
        const val = values[i][n]
        outputs[n].textContent = cur(val, isSignal ? 2 : 0)
        if (showCash) ledger[n].textContent = cur(D.cash[i][n]) + ' cash'
        dots[n].style.cssText =
          'background:' + col[n] + ';left:' + x * 100 + '%;top:' + ((high - val) * 100) / (high - low) + '%;'
      }
      selectButton(stops, (q) => q.dataset.stop! === s)
    }
    function goto(i: number) {
      stop()
      show(i)
    }
    listen(slider, 'input', () => goto(+slider.value))
    stops.forEach((b) => listen(b, 'click', () => goto(D.days.indexOf(b.dataset.stop!))))
    listen(btn, 'click', () => {
      if (frame) {
        stop()
        btn.textContent = 'Resume'
        return
      }
      if (btn.textContent !== 'Resume' || k >= end) k = start
      const at = k
      active.forEach((fn) => fn())
      btn.textContent = 'Pause'
      let begin: number | undefined
      function roll(t: number) {
        if (begin === undefined) begin = t
        const n = at + ((t - begin) * (end - start)) / (end - start > 1000 ? 9200 : 6000)
        show(n)
        if (n >= end) stop()
        else frame = requestAnimationFrame(roll)
      }
      frame = requestAnimationFrame(roll)
    })
    function pick(e: PointerEvent) {
      const a = plot.getBoundingClientRect()
      goto(start + ((e.clientX - a.left) * (end - start)) / a.width)
    }
    listen(plot, 'pointerdown', (e) => {
      plot.setPointerCapture(e.pointerId)
      pick(e)
    })
    listen(plot, 'pointermove', (e) => {
      if (e.buttons === 1 || (!frame && e.pointerType === 'mouse' && e.movementX !== 0)) pick(e)
    })
    show(end)
  })
  let index = 81,
    rows: number[][],
    picks: Element[] = []
  const strip = by('strip'),
    barbuttons = [...by('breaks').querySelectorAll('button')],
    scores = balances(by('rollbal'), ['Alex', 'Sam', 'Jordan'], colors)
  const configs = [
    '3% annual cash yield, QQQ high since 1999',
    '0% cash yield, QQQ high since 1999',
    '3% annual cash yield, QQQ high since the first deposit',
  ]
  function point(i: number) {
    index = Math.min(81, Math.max(0, Math.round(i)))
    const a = rows[index],
      w = win(a),
      gap = a[1] - a[0]
    by('which').textContent = date(D.start[index], true) + ' – ' + date(D.end[index], true)
    by('diff').textContent = delta(gap)
    by('diff').style.color = gap < 0 ? '#82c5ff' : '#ffb46e'
    by('first').textContent = who[w] + ' · ' + rules[w]
    by('first').style.color = colors[w]
    by<HTMLInputElement>('slide').value = String(index)
    by('slide').setAttribute('aria-valuetext', by('which').textContent + ', dip minus monthly ' + delta(gap))
    by<HTMLButtonElement>('prev').disabled = !index
    by<HTMLButtonElement>('next').disabled = index === 81
    picks.forEach((b, j) => b.classList.toggle('pick', j === index))
    selectButton(barbuttons, (x) => +x.dataset.i! === index)
    scores.forEach((v, j) => (v.textContent = cur(a[j])))
  }
  function compute() {
    const f = +by<HTMLSelectElement>('fund').value,
      h = +by<HTMLSelectElement>('test').value
    rows = D.tests[h].map((m) => m[f])
    const gaps = rows.map((r) => r[1] - r[0]),
      max = Math.max(...gaps.map(Math.abs))
    const top =
      [
        10000, 15000, 20000, 25000, 50000, 60000, 80000, 100000, 125000, 150000, 250000, 500000, 750000,
        1000000,
      ].find((x) => x >= max) || Math.ceil(max / 100000) * 100000
    const upper = Math.max(0, ...gaps),
      high = upper <= 0 ? 0 : Math.max(top * 0.2, Math.ceil(upper / (top * 0.2)) * 0.2 * top)
    const lo = -top,
      py = (v: number) => ((high - v) * 100) / (high - lo)
    const fmt = (v: number) =>
      (v < 0 ? '−' : '') + '$' + (v === 0 ? '0' : Math.abs(Math.round(v / 1000)) + 'k')
    by('rollaxis').className = 'hgrid'
    by('rollaxis').innerHTML = (high === 0 ? [0, lo / 2, lo] : [high, 0, lo])
      .map(
        (t) =>
          '<b style="top:' +
          py(t) +
          '%;' +
          (t === 0 ? 'border-color:#7795a5' : '') +
          '"><span>' +
          fmt(t) +
          '</span></b>',
      )
      .join('')
    strip.innerHTML = gaps
      .map(
        (v, i) =>
          '<b class="' +
          (v > 0 ? 'plus' : '') +
          '" style="left:' +
          (100 * i) / 82 +
          '%;top:' +
          Math.min(py(v), py(0)) +
          '%;height:' +
          Math.abs(py(v) - py(0)) +
          '%"></b>',
      )
      .join('')
    picks = [...strip.children]
    const [, c, med] = stats(f, h)
    by('rollfact').textContent =
      funds[f] +
      ' · ' +
      configs[h] +
      '. Monthly investing won ' +
      c[0] +
      ' times, the dip rule won ' +
      c[1] +
      ' and the 200-day rule won ' +
      c[2] +
      '. The median dip gap was ' +
      delta(med[1]) +
      '.'
    by('auditLabel').textContent =
      funds[f] + ' · ' + configs[h] + '. All values include cash. Each account received $60,000.'
    by('audit').innerHTML = rows
      .map(
        (r, i) =>
          '<tr><th scope="row">' +
          date(D.start[i]) +
          '</th><td>' +
          date(D.end[i]) +
          '</td>' +
          r.map((v, j) => '<td class="' + (j === win(r) ? 'win' : '') + '">' + cur(v) + '</td>').join('') +
          '<td>' +
          rules[win(r)] +
          '</td></tr>',
      )
      .join('')
    point(index)
  }
  listen(by('prev'), 'click', () => point(index - 1))
  listen(by('next'), 'click', () => point(index + 1))
  for (const id of ['fund', 'test']) listen(by(id), 'change', compute)
  listen(by('slide'), 'input', () => point(+by<HTMLInputElement>('slide').value))
  for (const b of barbuttons) listen(b, 'click', () => point(+b.dataset.i!))
  function pickMonth(e: PointerEvent) {
    const rect = strip.getBoundingClientRect()
    point(Math.floor((rows.length * (e.clientX - rect.left)) / rect.width))
  }
  listen(strip, 'pointerdown', (e) => {
    strip.setPointerCapture(e.pointerId)
    pickMonth(e)
  })
  listen(strip, 'pointermove', (e) => {
    if (e.buttons === 1 || (e.pointerType === 'mouse' && e.movementX !== 0)) pickMonth(e)
  })
  function switchTest(test: number) {
    by<HTMLSelectElement>('test').value = String(test)
    by<HTMLSelectElement>('fund').value = '2'
    index = 81
    compute()
  }
  listen(by('zeroTest'), 'click', () => switchTest(1))
  listen(by('resetTest'), 'click', () => switchTest(2))
  compute()
  return () => {
    listeners.abort()
    active.forEach((stop) => stop())
  }
}
