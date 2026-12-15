(() => {
  'use strict'
  const root = document.getElementById('history')
  if (!root || root.dataset.enhanced) return
  root.dataset.enhanced = 'true'
  const byId = id => root.querySelector('#'+id)
  const data = JSON.parse(byId('sessions').textContent)
  const events = JSON.parse(byId('landmarks').textContent)
  const day = 86400000
  const dateOf = i => new Date(data[i][0] * day)
  const yearOf = i => dateOf(i).getUTCFullYear()
  const dateFormat = new Intl.DateTimeFormat('en-US', {timeZone:'UTC',month:'short',day:'numeric',year:'numeric'})
  const price = new Intl.NumberFormat('en-US', {minimumFractionDigits:2,maximumFractionDigits:2})
  const percent = n => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n).toFixed(2) + '%'
  const ends = new Map()
  const indices = new Map()
  for (let i = 0; i < data.length; i++) {
    ends.set(yearOf(i), i)
    indices.set(data[i][0], i)
  }
  const final = data.length - 1
  const lastYear = yearOf(final)
  const years = [...ends.keys()].slice(1)
  const firstYear = years[0]
  const previous = year => data[ends.get(year - 1)][1]
  const change = (i, y) => (data[i][1] / previous(y) - 1) * 100
  const openYear = byId('annual').querySelector('tbody tr').hasAttribute('data-ytd')
  const ytd = i => i !== ends.get(yearOf(i)) || (i === final && openYear)
  const values = years.map(year => change(ends.get(year), year))
  const plot = byId('plot'), chart = byId('chart'), pins = byId('markers')
  const yearPick = byId('pick'), start = byId('from'), end = byId('to'), log = byId('log')
  const table = byId('annual')
  const eventAt = new Map()
  for (const event of events) {
    event.i = indices.get(Date.parse(event.date) / day)
    eventAt.set(event.i, event)
  }
  // Keep the chart pin, comparison and shared image on the same closing date.
  const correctionDate = byId('pullback').dataset.through
  const highlighted = ['1929-09-03','1987-10-19','2020-03-23',correctionDate]
  // Each note stays attached to its trading session at any scale. Rates with
  // a comparison date are drawdowns, and "day" uses the preceding session.
  const notes = {
    '1929-09-03':['1929 peak','peak'],
    '1932-07-08':['Depression low','low'],
    '1987-10-19':['Black Monday','low','day'],
    '2009-03-09':['Financial crisis low','low'],
    '2020-03-23':['COVID low','low','2020-02-12'],
    [correctionDate]:['Correction low','low','2026-08-05'],
    '1954-11-23':['1929 high regained','rally'],
    '1972-11-14':['First close over 1,000','rally'],
    '1999-03-29':['Dow breaks 10,000','rally'],
    '1929-10-28':['October crash','low','day'],
    '1929-11-13':['November low','low'],
    '1933-03-15':['Trading resumes','rally','day'],
    '1937-03-10':['1937 peak','peak'],
    '1929-10-24':['Black Thursday','low','day'],
    '1923-10-30':['1923 low','low'],
    '1942-04-28':['Wartime low','low'],
    '1946-05-29':['1946 peak','peak'],
    '1949-06-13':['Postwar low','low'],
    '1956-04-06':['1956 peak','peak'],
    '1962-06-26':['1962 low','low'],
    '1966-02-09':['Just short of 1,000','peak'],
    '1970-05-26':['1970 low','low'],
    '1974-12-06':['1974 low','low','1973-01-11'],
    '1982-08-12':['1982 low','low'],
    '1987-08-25':['Pre-crash peak','peak'],
    '1990-10-11':['1990 low','low'],
    '1995-11-21':['Dow breaks 5,000','rally'],
    '2000-01-14':['Dot-com era peak','peak'],
    '2002-10-09':['Dot-com bust low','low'],
    '2007-10-09':['Pre-crisis peak','peak'],
    '2015-05-19':['2015 high','peak'],
    '2026-08-05':['August record','peak'],
    '2022-09-30':['2022 low','low','2022-01-04'],
    '2017-01-25':['Dow breaks 20,000','rally'],
    '2024-05-17':['Dow breaks 40,000','rally'],
    '2025-04-08':['April low','low','2024-12-04'],
    '2026-02-06':['Dow breaks 50,000','rally'],
    '2018-12-24':['Christmas Eve low','low'],
    '2020-02-12':['Pre-COVID high','peak'],
    '2022-01-04':['2022 high','peak'],
  }
  const indexOfDate = date => indices.get(Date.parse(date) / day)
  const phases = JSON.parse(byId('phases').textContent).map(([start,end,kind,title]) => {
    const a = indexOfDate(start), b = indexOfDate(end)
    return {a,b,kind,title,pct: (data[b][1]/data[a][1]-1)*100}
  })
  const shading = byId('shading')
  const periodButtons = [...root.querySelectorAll('[data-period]')]

  function showPhase(i) {
    if (annual) return
    const p = shading.checked && phases.find(p => p.a <= i && i <= p.b)
    const detail = byId('phase-text')
    if (p) {
      detail.className = p.kind
      detail.textContent = p.title + ' · ' + dateFormat.format(dateOf(p.a)) + ' – ' +
        dateFormat.format(dateOf(p.b)) + ' · ' + percent(p.pct)
    } else {
      detail.className = ''
      detail.textContent = shading.checked && phases.some(p => yearOf(p.a)<=hi && yearOf(p.b)>=lo) ?
        'Explore a shaded period to see its full price change.' : 'Use the arrow keys to step through daily closes.'
    }
  }

  // Reserve space for the daily path and for each placed annotation. At small
  // widths the highest-priority milestones stay visible. All are searchable.
  function annotate(svg, bounds, visible) {
    const {left,right,begin,finish,compact} = bounds
    const width = right-left, height = bottom-top
    const occupied = []
    const pixels = Array.from({length: Math.ceil(width)+1}, () => [Infinity,-Infinity])
    for (let i = begin; i <= finish; ++i) {
      const [px,py] = xy(i)
      const bin = pixels[Math.round(px-left)]
      bin[0] = Math.min(bin[0],py)
      bin[1] = Math.max(bin[1],py)
    }
    function fits(x,y,w,h) {
      if (x-w < left || x+w > right || y-h < top || y+h > bottom) return false
      if (occupied.some(o => Math.abs(x-o.x) < o.w+w+5 && Math.abs(y-o.y)<o.h+h+4)) return false
      for (let k = Math.max(0,Math.floor(x-w-left-4)); k <= Math.min(pixels.length-1,Math.ceil(x+w-left+4)); k++) {
        if (y+h+5 > pixels[k][0] && y-h-5 < pixels[k][1]) return false
      }
      return true
    }
    const full = hi-lo > 45
    const classic = lo===1920 && hi===1940 && !log.checked
    const fixed = !classic ? {} : width >= 805 ? {
      '1929-09-03':[.433,.061], '1929-10-28':[.675,.30],
      '1929-11-13':[.20,.463], '1932-07-08':[.423,.918],
      '1933-03-15':[.80,.916], '1937-03-10':[.847,.425],
      '1923-10-30':[.124,.918]
    } : {
      '1929-09-03':[.412,.065],'1932-07-08':[.391,.92],
      '1929-10-28':[.789,.145],'1933-03-15':[.838,.934]
    }
    let focus = []
    if (full) {
      focus = ['1929-09-03','1932-07-08','1987-10-19','2009-03-09','2026-08-05','2020-03-23','1954-11-23','1972-11-14','1999-03-29']
    } else if (lo >= 2016) {
      focus = ['2026-08-05',correctionDate,'2020-03-23','2022-09-30','2017-01-25','2025-04-08','2024-05-17']
    } else if (lo === 1920 && hi <= 1940) {
      focus = ['1929-09-03','1932-07-08','1933-03-15','1929-10-28','1929-11-13','1937-03-10','1923-10-30']
    }
    const priority = full && lo === firstYear && hi === lastYear ? focus : [...new Set([...focus,...Object.keys(notes)])]
    // Full history needs less detail per label. Each period gets more space.
    const maxNotes = classic && width<805 ? 4 : compact ? (width<260 ? 3 : 4) : width<800 ? 6 : full ? 9 : 7
    let n = 0
    for (const date of priority) {
      if (n >= maxNotes) break
      const i = indexOfDate(date)
      if (i == null || i < begin || i > finish) continue
      const [px,py] = xy(i)
      const [title,tone,base] = notes[date]
      const button = document.createElement('button')
      button.className = tone
      button.dataset.event = i
      button.dataset.date = date
      const d = dateOf(i)
      const stamp = dateFormat.format(d)
      const terse = compact || (classic && width<805)
      const label = terse ? title.replace('Financial crisis low','2009 low').replace('Depression low','1932 low')
        .replace('Dow breaks ','').replace('First close over ','').replace('Trading resumes','Mar 1933').replace('October crash','Oct 1929').replace('August record','Aug 2026') :
        full ? ({'1932-07-08':'1932 low','2026-08-05':'2026 high','1954-11-23':'1954 recovery','2009-03-09':'2009 low','1987-10-19':'Black Monday, 1987','1972-11-14':'1972 · First 1,000','1999-03-29':'1999 · First 10,000'}[date] || title) : title
      const start = base === 'day' ? i-1 : base && indexOfDate(base)
      const amount = base ? percent((data[i][1]/data[start][1]-1)*100) : price.format(data[i][1])
      const value = document.createElement('span')
      value.textContent = (terse || full ? '' : stamp + ' · ') + amount + (base === 'day' ? (terse ? ' 1D' : ' in a day') : '')
      button.append(label, value)
      button.title = stamp + ' · ' + eventAt.get(i).title + ' · ' + price.format(data[i][1])
      button.setAttribute('aria-label',button.title + (base ? ' · ' + amount + (base==='day' ? ' for the day' : ' from ' + base) : ''))
      button.onclick = () => select(i)
      pins.append(button)
      const w = button.offsetWidth/2 + 1, h = button.offsetHeight/2 + 1
      let pos
      if (fixed[date]) {
        const [a,b] = fixed[date]
        pos = [Math.max(left+w+1,Math.min(right-w-1,left+a*width)),Math.max(top+h,Math.min(bottom-h,top+b*height))]
      }
      if (!pos) {
        const below = tone==='low' && base!=='day' && py > top + height*.4
        const dx = [0,-w*.65,w*.65,-w,w,-w-12,w+12]
        // Leave the next correction's label clear of the April leader line.
        if (date === '2025-04-08' && hi >= 2026 && !compact) dx.unshift(-w-22)
        const gaps = [22,30,38,47,56,65,74,83,92,101,110,119,128,137,17,12,8]
        if (py-top < 60 || bottom-py < 60) gaps.unshift(13,8)
        outer: for (const gap of gaps) {
          for (const sign of below ? [1,-1] : [-1,1]) {
            for (const shift of dx) {
              const ax = Math.min(right-w-1,Math.max(left+w+1,px+shift)), ay = py+sign*(h+gap)
              if (fits(ax,ay,w,h)) { pos=[ax,ay]; break outer }
            }
          }
        }
      }
      if (!pos) { button.remove(); continue }
      const [ax,ay] = pos
      button.style.left = ax+'px'
      button.style.top = ay+'px'
      occupied.push({x:ax,y:ay,w,h})
      const dx=px-ax, dy=py-ay
      const edge = Math.min(1,w/Math.abs(dx),h/Math.abs(dy))
      svg.push(`<g class="note ${tone}"><line x1="${px}" y1="${py}" x2="${ax+dx*edge}" y2="${ay+dy*edge}"/><circle cx="${px}" cy="${py}" r="4"/></g>`)
      n++
    }
    // Angled names echo the original 1920–1940 illustration and follow the
    // direction of the trend. Skip a title when it would obscure a closing price.
    if (!shading.checked) return
    for (const p of visible) {
      const x1 = xy(Math.max(p.a,begin))[0], x2 = xy(Math.min(p.b,finish))[0]
      const size = compact ? 13 : width<820 || full ? 15 : 19
      if (full && !['Roaring Twenties','Great Depression','Postwar boom','Dot-com boom','Financial crisis','Post-crisis rally'].includes(p.title)) continue
      const tilt = classic ? (width >= 805 ? 62 : 71) : x2-x1 < 145 ? 78 : 62
      const angle = (p.kind === 'bull' ? -1 : 1) * tilt
      const length = p.title.length * size * .55
      const hw = Math.abs(Math.cos(angle*Math.PI/180))*length*.5+size*.48
      const hh = Math.abs(Math.sin(angle*Math.PI/180))*length*.5+size*.32
      const narrow = x2-x1 < 2*hw
      if (!classic && (p.a<begin || p.b>finish || (narrow && (x2-x1<13 || p.kind==='bull')))) continue
      let point
      if (classic) {
        const wide = width>=805
        point = p.kind==='bull' ? [left+(wide ? .272 : .228)*width,top+(wide ? .241 : .345)*height] :
          [left+(wide ? .582 : .664)*width,top+(wide ? .536 : .49)*height]
      }
      if (!point) {
        for (const f of [.5,.3,.7,.15,.85]) {
          const ax = narrow ? (x1+x2)/2 : x1 + hw + (x2-x1-2*hw)*f
          for (const frac of [.28,.72,.47,.18,.82,.36,.64]) {
            const ay=top+height*frac
            if (fits(ax,ay,hw,hh)) {point=[ax,ay];break}
          }
          if (point) break
        }
      }
      if (!point) continue
      const [ax,ay]=point
      occupied.push({x:ax,y:ay,w:hw,h:hh})
      svg.push(`<text class="phase-name ${p.kind}" text-anchor="middle" dominant-baseline="central" transform="translate(${ax} ${ay}) rotate(${angle})" style="font-size:${size}px">${p.title}</text>`)
    }
  }

  const inFrame = document.documentElement.hasAttribute('data-chart-only')
  const initialPeriod = !inFrame && periodButtons.find(button => button.getAttribute('aria-pressed') === 'true')
  let lo = initialPeriod ? Number(initialPeriod.dataset.period.split('-')[0]) : firstYear
  let hi = lastYear, active = final, annual = false
  let hitTest, xy, top, bottom
  let shown = -1

  for (const y of years) {
    for (const menu of [start, end, yearPick]) menu.add(new Option(String(y), String(y)))
  }

  function display(i) {
    if (i === shown) return
    shown = i
    showPhase(i)
    const y = yearOf(i), pct = change(i, y)
    const d = dateOf(i)
    const date = dateFormat.format(d)
    byId('active-date').textContent = matchMedia('(max-width:720px)').matches ?
      [d.getUTCMonth()+1, d.getUTCDate(), y].join('/') : date
    byId('close').textContent = price.format(data[i][1])
    byId('change-label').textContent = ytd(i) ? y + ' YTD' : y + ' return'
    byId('change').textContent = percent(pct)
    byId('change').className = pct < 0 ? 'loss' : 'gain'
    byId('prior').textContent = price.format(previous(y))
    byId('base-label').textContent = (y - 1) + ' close'
    yearPick.value = String(y)
    byId('prev').disabled = y === lo
    byId('next').disabled = y === hi
    const [x, py] = xy(i)
    const cursor = byId('cursor')
    cursor.setAttribute('transform', 'translate(' + x + ' 0)')
    cursor.querySelector('circle').setAttribute('cy', py)
    cursor.querySelector('circle').setAttribute('fill', annual && pct < 0 ? '#be3b2b' : annual ? '#087b63' : '#125fc7')
    chart.setAttribute('aria-valuenow', annual ? y : i)
    chart.setAttribute('aria-valuetext', date + ', DJIA ' + price.format(data[i][1]) + ', ' +
      (ytd(i) ? 'year to date ' : 'annual return ') + percent(pct))
  }

  function select(i) {
    active = i
    display(i)
    const event = annual ? undefined : eventAt.get(i)
    const context = byId('context')
    context.hidden = !event
    if (event) {
      const title = document.createElement('strong')
      title.textContent = event.title + '. '
      context.replaceChildren(title, event.description)
    }
    for (const card of root.querySelectorAll('[data-event]')) {
      card.classList.toggle('selected', !!event && Number(card.dataset.event) === i)
    }
    table.querySelector('tr.selected')?.classList.remove('selected')
    table.querySelector('[data-year="' + yearOf(i) + '"]')?.classList.add('selected')
  }

  function summary() {
    const stats = byId('stats')
    const full = years.filter(y => y >= lo && y <= hi && !ytd(ends.get(y)))
    stats.hidden = !annual || full.length < 2
    stats.replaceChildren()
    if (stats.hidden) return
    const sorted = full.sort((a,b) => values[a - firstYear] - values[b - firstYear])
    for (const [title, year] of [['Best',sorted.at(-1)],['Worst',sorted[0]]]) {
      const rate = values[year-firstYear]
      const button = document.createElement('button')
      const value = document.createElement('strong')
      value.className = rate < 0 ? 'loss' : 'gain'
      value.textContent = percent(rate)
      button.append(title + ' · ' + year + ' ', value)
      button.onclick = () => select(ends.get(year))
      stats.append(button)
    }
    const count = document.createElement('span')
    count.textContent = full.filter(y=>values[y-firstYear] > 0).length + ' of ' + full.length + ' full years rose'
    stats.append(count)
  }

  function draw() {
    const w = plot.clientWidth, h = plot.clientHeight
    if (!w || !h) return
    const compact = w < 620
    const left = compact ? 47 : 67, right = w - (compact ? 12 : 26)
    top = 20
    bottom = h - 38
    const width = right - left, height = bottom - top
    const begin = ends.get(lo - 1) + 1, finish = ends.get(hi)
    const count = hi - lo + 1, band = width / count
    const sessions = data.slice(begin, finish + 1)
    const nums = annual ? values.slice(lo - firstYear, hi - firstYear + 1) : sessions.map(p => p[1])
    const useLog = !annual && log.checked
    const min = Math.min(...nums), max = Math.max(...nums)
    const transform = n => useLog ? Math.log(n) : n
    let low = transform(annual ? Math.min(0, min) : min)
    let high = transform(annual ? Math.max(0, max) : max)
    const pad = (high - low || 1) * (annual ? .09 : Math.min(.28,Math.max(.14, 56/(height-112))))
    high += pad
    low -= pad
    if (!annual && !useLog) {
      low = Math.max(0,low)
      if (lo === 1920 && hi === 1940) {low = 0; high = 435}
    }
    const y = n => top + (high - transform(n)) * height / (high - low)
    const dayStart = data[begin][0], span = data[finish][0] - dayStart || 1
    const x = dayNum => left + width * (dayNum - dayStart) / span
    const barX = year => left + (year - lo + .5) * band
    xy = i => annual ? [barX(yearOf(i)), y(values[yearOf(i) - firstYear])] : [x(data[i][0]), y(data[i][1])]
    hitTest = mouseX => {
      const t = Math.max(0, Math.min(1, (mouseX - left) / width))
      if (annual) return ends.get(lo + Math.min(count - 1, Math.floor(t * count)))
      const target = dayStart + span * t
      let a = begin, b = finish
      while (a < b) {
        const mid = (a + b) >> 1
        if (data[mid][0] < target) a = mid + 1
        else b = mid
      }
      return a > begin && data[a][0] - target > target - data[a-1][0] ? a - 1 : a
    }
    const svg = []
    function line(x1, y1, x2, y2, cls) {
      svg.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="${cls}"/>`)
    }
    const visible = annual ? [] : phases.filter(p => p.b >= begin && p.a <= finish)
    if (!annual) {
      svg.push(`<rect x="${left}" y="${top}" width="${width}" height="${height}" fill="#f8f9fc"/>`)
      if (shading.checked) {
        for (const p of visible) {
          const x1 = xy(Math.max(begin,p.a))[0], x2 = xy(Math.min(finish,p.b))[0]
          svg.push(`<rect class="shade ${p.kind}" x="${x1}" y="${top}" width="${x2-x1}" height="${height}"/>`)
        }
      }
    }
    const desired = compact ? 5 : annual ? 7 : 9
    let ticks = []
    if (useLog && max / min > 5) {
      const multiples = max / min > 400 ? [1, 5] : [1, 2, 5]
      for (let k = Math.floor(low / Math.LN10); k <= Math.ceil(high / Math.LN10); k++) {
        for (const mult of multiples) ticks.push(mult * 10 ** k)
      }
    } else {
      const a = useLog ? Math.exp(low) : low, b = useLog ? Math.exp(high) : high
      const raw = (b - a) / desired, power = 10 ** Math.floor(Math.log10(raw))
      const step = [1,1.5,2,2.5,3,4,5,7.5,10].find(m => m * power >= raw) * power
      for (let t = Math.ceil(a / step); t <= Math.floor(b / step); t++) ticks.push(t * step)
    }
    let lastY = Infinity
    for (const tick of ticks) {
      const py = y(tick)
      if (py > bottom || py < top || lastY - py < (compact ? 30 : 32)) continue
      lastY = py
      line(left,py,right,py,tick === 0 ? 'zero' : 'grid')
      const label = tick.toLocaleString('en-US',{maximumFractionDigits:2}) + (annual ? '%' : '')
      svg.push(`<text text-anchor="end" x="${left-8}" y="${py+4}">${label}</text>`)
    }
    // End labels always belong to the actual visible range.
    const step = [1,2,5,10,20,25,50].find(v => width * v / count > (compact ? 53 : 83)) || 50
    const ticksX = [[lo, annual ? barX(lo) : left], [hi, annual ? barX(hi) : right]]
    let labels = []
    if (count === 1 && annual) labels = [[lo,barX(lo)]]
    else if (count === 1) {
      const months = new Set()
      for (const [d] of sessions) {
        const month = new Date(d * day).toLocaleString('en-US',{month:'short',timeZone:'UTC'})
        if (!months.has(month) && (!labels.length || x(d) > labels.at(-1)[1] + 50)) labels.push([month,x(d)])
        months.add(month)
      }
    } else {
      labels = ticksX.slice(0,1)
      for (let yr = Math.ceil((lo + 1) / step) * step; yr < hi; yr += step) {
        const px = annual ? barX(yr) : x(Date.UTC(yr,0,1)/day)
        if (px - labels.at(-1)[1] > 48 && ticksX[1][1] - px > 48) labels.push([yr,px])
      }
      labels.push(ticksX[1])
    }
    for (const [name,px] of labels) {
      if (!annual) line(px,top,px,bottom,'vertical-grid')
      const tx=Math.min(w-19,px)
      svg.push(`<text class="${annual?'':'year-tick'}" text-anchor="middle" transform="translate(${tx} ${bottom+22}) rotate(${annual || compact ? 0 : -19})">${name}</text>`)
    }
    pins.replaceChildren()
    if (annual) {
      const bw = Math.min(74, band * (band > 6 ? .75 : .83))
      nums.forEach((n, j) => {
        const cx = barX(lo + j), py = Math.min(y(0),y(n))
        svg.push(`<rect class="bar" x="${cx-bw/2}" y="${py}" width="${bw}" height="${Math.max(.65,Math.abs(y(n)-y(0)))}" rx="${Math.min(2,bw/6)}" fill="${n >= 0 ? '#09836b' : '#d75440'}"/>`)
        if (band > 68) svg.push(`<text text-anchor="middle" x="${cx}" y="${y(n)+(n >= 0 ? -7 : 16)}">${percent(n)}</text>`)
      })
    } else {
      // Keep lows and highs in chronological order within each screen pixel.
      // Hit testing always uses the complete daily series.
      const vertices = []
      for (let i = begin; i <= finish;) {
        let minI = i, maxI = i, endI = i
        const pixel = Math.floor(x(data[i][0]))
        while (endI < finish && Math.floor(x(data[endI+1][0])) === pixel) {
          ++endI
          if (data[endI][1] < data[minI][1]) minI = endI
          if (data[endI][1] > data[maxI][1]) maxI = endI
        }
        const keep = new Set([i,Math.min(minI,maxI),Math.max(minI,maxI),endI])
        for (const j of keep) vertices.push(x(data[j][0]).toFixed(2) + ',' + y(data[j][1]).toFixed(2))
        i = endI + 1
      }
      const path = 'M' + vertices.join('L')
      svg.push(`<path d="${path}" stroke="#152e65" stroke-width="${compact ? 1.55 : 1.8}" stroke-linejoin="round" fill="none"/>`)
      annotate(svg, {left,right,begin,finish,compact}, visible)
    }
    svg.push(`<g id="cursor" pointer-events="none"><line y1="${top}" y2="${bottom}" stroke="#6384ab" stroke-dasharray="4 4"/>
      <circle r="5.5" stroke="#fff" stroke-width="2"/></g>`)
    chart.innerHTML = svg.join('')
    chart.setAttribute('aria-valuemin', annual ? lo : begin)
    chart.setAttribute('aria-valuemax', annual ? hi : finish)
    shown = -1
    select(active)
  }

  // A date is attached to the original paragraph, never inferred from numbers
  // in its text. A slash denotes an interval that may cross a range boundary.
  function timelineEntries() {
    const entries = new Map(events.map(event => [event.date, {
      start:event.date, end:event.date, title:event.title, description:event.description, notes:[]
    }]))
    const clean = text => text.replace(/\s+/g, ' ').trim()
    for (const source of root.querySelectorAll('#original-research [data-dow-when]')) {
      const when = source.dataset.dowWhen
      const [start, end = start] = when.split('/')
      const copy = source.cloneNode(true)
      const inline = copy.querySelector('strong')
      const heading = inline || source.previousElementSibling
      const title = source.dataset.dowLabel ||
        clean(heading.textContent).replace(/^\d*\.|:$/g, '').trim()
      if (inline) inline.remove()
      // Acknowledge the 2008/2009 typo only in the excerpt. The archive stays verbatim.
      const corrections = copy.querySelectorAll('[data-dow-year-fix]')
      for (const fix of corrections) {
        fix.textContent = '[' + fix.dataset.dowYearFix + ']'
      }
      const text = clean(copy.textContent).replace(/^(?:\d\.?:?|:)\s*(?=[A-Za-z])/, '')
      if (!entries.has(when)) entries.set(when, {start,end,title,notes:[]})
      entries.get(when).notes.push({title,text,corrected:corrections.length > 0})
    }
    return [...entries.values()].sort((a,b) => a.start.localeCompare(b.start))
  }

  function inRange(entries, from, to) {
    return entries.filter(item => Number(item.start.slice(0,4)) <= to && Number(item.end.slice(0,4)) >= from)
  }

  function connectTimeline() {
    const panel = byId('range-events')
    if (!panel || inFrame) return () => {}
    const entries = timelineEntries()
    const list = byId('range-list'), toggle = byId('range-toggle'), body = byId('range-body')
    const month = new Intl.DateTimeFormat('en-US', {month:'short', year:'numeric', timeZone:'UTC'})
    const label = date => date.length === 4 ? date : date.length === 7
      ? month.format(new Date(date + '-01T00:00:00Z'))
      : dateFormat.format(new Date(date + 'T00:00:00Z'))
    const add = (parent, tag, text, style) => {
      const child = document.createElement(tag)
      if (style) child.className = style
      if (text) child.textContent = text
      parent.append(child)
      return child
    }

    const sessionIndex = item => item.start === item.end && item.start.length === 10
      ? indexOfDate(item.start) : undefined
    function row(item) {
      const li = document.createElement('li')
      const dates = item.start === item.end ? label(item.start) : label(item.start) + ' – ' + label(item.end)
      const index = sessionIndex(item)
      const stamp = add(li,'div',null,'range-stamp')
      if (index !== undefined) {
        const button = add(stamp,'button',dates)
        button.type = 'button'
        button.setAttribute('aria-label','Show ' + dates + ' on the Dow chart')
        button.onclick = () => { annual = false; jump(index) }
      } else add(stamp,'span',dates)
      const content = add(li,'div',null,'range-text')
      add(content,'h3',item.title)
      if (item.description) add(content,'p',item.description)
      if (item.notes.length) {
        const archive = add(content,item.description ? 'details' : 'div',null,'range-archive')
        add(archive,item.description ? 'summary' : 'span','2016 archive')
        for (const note of item.notes) {
          if (note.title !== item.title && !item.description) add(archive,'strong',note.title)
          add(archive,'p',note.text)
        }
      }
      return li
    }

    let lastRange = '', matches = []
    function expand(open) {
      if (open && !list.childElementCount) list.replaceChildren(...matches.map(row))
      body.hidden = !open
      toggle.setAttribute('aria-expanded',String(open))
      toggle.textContent = open ? 'Hide events' : 'Show events'
    }
    toggle.onclick = () => expand(body.hidden)
    return () => {
      const range = lo === hi ? String(lo) : lo + '–' + hi
      if (range === lastRange) return
      lastRange = range
      const all = lo === firstYear && hi === lastYear
      matches = inRange(entries,lo,hi)
      list.replaceChildren()
      panel.hidden = false
      byId('range-heading').textContent = 'Market events, ' + range
      const count = matches.length === 1 ? '1 event' : matches.length + ' events'
      const hint = matches.some(item => sessionIndex(item) !== undefined)
        ? ' Select an underlined date to see it on the chart.' : ''
      byId('range-status').textContent = !matches.length
        ? 'No events in this article match ' + range + '. Try a wider year range.'
        : all ? count + ' in the article. Choose a period above to see its events here.'
        : count + ' in this period.' + hint
      byId('range-note').hidden = !matches.some(item => item.notes.length)
      byId('range-correction').hidden = !matches.some(item => item.notes.some(note => note.corrected))
      toggle.hidden = !matches.length
      expand(!all && matches.length > 0)
    }
  }
  const updateTimeline = connectTimeline()

  function refresh() {
    updateTimeline()
    start.value = String(lo)
    end.value = String(hi)
    for (const option of yearPick.options) option.disabled = Number(option.value) < lo || Number(option.value) > hi
    for (const button of root.querySelectorAll('[data-span]')) {
      const span = button.dataset.span
      button.setAttribute('aria-pressed', hi === lastYear && (span === 'all' ? lo === firstYear : hi-lo+1 === Number(span)))
    }
    for (const button of root.querySelectorAll('[data-mode]')) {
      button.setAttribute('aria-pressed', (button.dataset.mode === 'annual') === annual)
    }
    for (const button of periodButtons) button.setAttribute('aria-pressed', button.dataset.period === lo+'-'+hi)
    const yearRange = document.createElement('span')
    yearRange.textContent = lo + (hi === lo ? '' : '–' + hi)
    byId('figure-title').replaceChildren(annual ? 'Annual price returns ' : 'Dow Jones Industrial Average ', yearRange)
    byId('phase-info').hidden = annual
    byId('phase-key').hidden = annual || !shading.checked
    for (const key of byId('phase-key').children) {
      key.hidden = !phases.some(p => p.kind === key.className && yearOf(p.a)<=hi && yearOf(p.b)>=lo)
    }
    byId('scale-label').hidden = annual
    byId('legend').hidden = !annual
    root.querySelector('.asof').textContent = 'Through ' + dateFormat.format(dateOf(ends.get(hi)))
    byId('units').textContent = annual ? 'Calendar years' : 'Daily closing levels'
    byId('hint').textContent = annual ? 'Select a bar or step through the years.' : 'Tap or hover to inspect. Arrow keys step by day.'
    if (yearOf(active) < lo || yearOf(active) > hi) active = ends.get(hi)
    if (annual) active = ends.get(yearOf(active))
    summary()
    draw()
  }

  function jump(i) {
    if (yearOf(i) < lo || yearOf(i) > hi) { lo = firstYear; hi = lastYear; log.checked = true }
    active = i
    refresh()
    chart.focus({preventScroll:true})
    root.querySelector('.explorer').scrollIntoView({block:'start'})
  }
  for (const button of root.querySelectorAll('[data-mode]')) {
    button.onclick = () => {
      annual = button.dataset.mode === 'annual'
      refresh()
    }
  }
  for (const button of root.querySelectorAll('[data-span]')) {
    button.onclick = () => {
      hi = lastYear
      lo = button.dataset.span === 'all' ? firstYear : Math.max(firstYear,hi-Number(button.dataset.span)+1)
      log.checked = hi-lo>=40
      active = ends.get(hi)
      refresh()
    }
  }
  start.onchange = () => { lo = Number(start.value); hi = Math.max(lo,hi); log.checked = hi-lo>=40; refresh() }
  end.onchange = () => { hi = Number(end.value); lo = Math.min(lo,hi); log.checked = hi-lo>=40; refresh() }
  log.onchange = draw
  shading.onchange = refresh
  function choosePeriod(button) {
    const range = button.dataset.period.split('-').map(Number)
    lo = range[0]
    hi = range[1]
    log.checked = false
    active = ends.get(hi)
    refresh()
  }
  for (const button of periodButtons) button.onclick = () => choosePeriod(button)
  yearPick.onchange = () => select(ends.get(Number(yearPick.value)))
  byId('prev').onclick = () => select(ends.get(yearOf(active)-1))
  byId('next').onclick = () => select(ends.get(yearOf(active)+1))
  const hit = e => hitTest(e.clientX - chart.getBoundingClientRect().left)
  chart.addEventListener('pointermove', e => {
    if (e.pointerType === 'mouse' || e.buttons) display(hit(e))
  })
  chart.addEventListener('pointerleave', () => display(active))
  chart.addEventListener('pointercancel', () => display(active))
  chart.addEventListener('pointerup', e => { if (e.button === 0) select(hit(e)) })
  chart.addEventListener('keydown', e => {
    const direction = {ArrowLeft:-1,ArrowDown:-1,ArrowRight:1,ArrowUp:1}[e.key]
    const first = ends.get(lo-1) + 1, last = ends.get(hi)
    if (direction) {
      const next = annual || e.shiftKey ? ends.get(Math.max(lo, Math.min(hi, yearOf(active)+direction))) : active + direction
      select(Math.max(first, Math.min(last,next)))
    } else if (e.key === 'Home') select(annual ? ends.get(lo) : first)
    else if (e.key === 'End') select(last)
    else return
    e.preventDefault()
  })
  table.addEventListener('click', e => {
    const row = e.target.closest('tr[data-year]')
    if (row) jump(ends.get(Number(row.dataset.year)))
  })
  byId('table-link').onclick = () => {
    table.open = true
    const pane = table.querySelector('.scroll-table'), row = table.querySelector('tr.selected')
    pane.scrollTop = row.getBoundingClientRect().top - pane.getBoundingClientRect().top + pane.scrollTop - pane.clientHeight / 2
  }
  const filter = byId('filter'), search = byId('search'), more = byId('more')
  for (const category of [...new Set(events.map(e=>e.category))].sort()) filter.add(new Option(category,category))
  let expanded = false
  function showEvents() {
    const q = search.value.trim().toLowerCase(), cat = filter.value
    const matched = events.filter(e => {
      if (cat === 'recent' ? e.date < '2016' : cat && cat !== e.category) return false
      return [e.title,e.date,e.category,e.description].join(' ').toLowerCase().includes(q)
    })
    const filtered = Boolean(q || cat)
    const items = filtered || expanded ? matched : matched.filter(e=>highlighted.includes(e.date))
    const cards = byId('events')
    cards.replaceChildren()
    for (const event of items) {
      const button = document.createElement('button')
      button.dataset.event = event.i
      button.classList.toggle('selected', !annual && event.i === active)
      for (const [tag,text] of [['small',dateFormat.format(dateOf(event.i))],['strong',event.title],['span',event.description]]) {
        const label = document.createElement(tag)
        label.textContent = text
        button.append(label)
      }
      button.onclick = () => { annual = false; jump(event.i) }
      cards.append(button)
    }
    more.textContent = filtered ? 'Clear filters' : expanded ? 'Show highlights' : 'Show all ' + events.length + ' events'
    byId('count').textContent = items.length ? items.length + (items.length === 1 ? ' event' : ' events') : 'No matching events'
  }
  search.oninput = filter.onchange = showEvents
  more.onclick = () => {
    const collapse = expanded || filter.value || search.value
    expanded = !collapse
    filter.value = search.value = ''
    showEvents()
    if (collapse) byId('decade').scrollIntoView({block:'start'})
  }
  // Fixed chapter of the timeline. Later market updates should not move its end date.
  const decline = byId('decline')
  const monthDay = new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',timeZone:'UTC'})
  const correctionEnd = indexOfDate(correctionDate)
  const endLabel = monthDay.format(dateOf(correctionEnd))
  function comparison() {
    if (!decline.isConnected) return
    const date = byId('bases').querySelector('[aria-pressed="true"]').dataset.base
    const a = indices.get(Date.parse(date) / day)
    const b = correctionEnd
    const base = data[a][1], threshold = base * .9
    let low = a
    for (let j = a; j <= b; j++) if (data[j][1] < data[low][1]) low = j
    const move = j => 100 * (data[j][1] / base - 1)
    const name = j => monthDay.format(dateOf(j))
    const crossed = data[low][1] <= threshold
    byId('threshold').innerHTML = 'Starting close <b>' + price.format(base) + '</b><br>10% below <b>' + price.format(threshold) + '</b>'
    const metric = (label,j) => '<div>' + label + '<strong>' + percent(move(j)) + '</strong>' + price.format(data[j][1]) + '</div>'
    byId('moves').innerHTML = (low === b ? metric('Starting high · ' + name(a),a) : metric('Low · ' + name(low),low)) + metric(endLabel + ' close',b)
    const gap = data[b][1] - threshold
    const distance = Math.abs(gap) < .005 ? 'on' : price.format(Math.abs(gap)) + ' points ' + (gap < 0 ? 'below' : 'above')
    byId('finding').textContent = 'On ' + endLabel + ', the Dow closed ' + distance + ' the 10% line for the ' + name(a) + ' high.'
    decline.setAttribute('aria-label', 'Dow from ' + name(a) + ', 2026. Lowest close ' + percent(move(low)) + ' on ' + name(low) + '. ' + endLabel + ' close ' + price.format(data[b][1]) + ', ' + percent(move(b)) + '.')
    const w = decline.clientWidth, h = decline.clientHeight
    if (w < 65 || !h) return
    const x = j => 41 + (w-64) * (data[j][0]-data[a][0]) / (data[b][0]-data[a][0])
    const depth = Math.max(12, Math.ceil(-move(low)) + 1)
    const y = pct => 12 - pct * (h-44)/depth
    const parts = [`<rect x="41" y="${y(-10)}" width="${w-64}" height="${y(-depth)-y(-10)}" fill="#fff0ec"/>`]
    for (let tick = 0; tick >= -depth; tick -= 5) {
      const py = y(tick)
      parts.push(`<line x1="41" y1="${py}" x2="${w-23}" y2="${py}" stroke="${tick === -10 ? '#bc462c' : '#ccdae8'}" stroke-dasharray="${tick === -10 ? '5 3' : 'none'}"/>
        <text text-anchor="end" x="36" y="${py+4}">${tick}%</text>`)
    }
    const line = data.slice(a,b+1).map((_,j) => x(a+j).toFixed(2)+','+y(move(a+j)).toFixed(2)).join(' ')
    parts.push(`<polyline points="${line}" fill="none" stroke="#135fba" stroke-linejoin="round" stroke-linecap="round" stroke-width="2.6"/>`)
    const mid = low === b ? Math.floor((a+b)/2) : low
    for (const j of [a,mid,b]) {
      if (j === low || j === a || j === b) parts.push(`<circle cx="${x(j)}" cy="${y(move(j))}" r="5" fill="${j === low && crossed ? '#ba372a' : '#115bbc'}" stroke="white" stroke-width="1.7"/>`)
      if (j !== mid || (x(b)-x(mid)>54 && x(mid)-x(a)>54)) parts.push(`<text x="${x(j)}" y="${h-10}" text-anchor="middle">${name(j)}</text>`)
    }
    decline.innerHTML = parts.join('')
  }
  const bases = byId('bases').querySelectorAll('button')
  for (const button of bases) button.onclick = () => {
    for (const other of bases) other.setAttribute('aria-pressed', other === button)
    comparison()
  }
  new ResizeObserver(comparison).observe(decline)
  comparison()

  if (inFrame) {
    const params = new URLSearchParams(location.search)
    const view = params.get('view')
    if (view === 'pullback') {
      document.documentElement.classList.add('show-pullback')
      const base = [...bases].find(b => b.dataset.base === params.get('base'))
      if (base) base.click()
      comparison()
    } else {
      annual = view === 'annual'
      const first = Number(params.get('from')), last = Number(params.get('to'))
      if (years.includes(first) && years.includes(last) && first <= last) {
        lo = first
        hi = last
      }
      log.checked = params.get('log') !== '0'
      shading.checked = params.get('shade') !== '0'
      const index = indexOfDate(params.get('date'))
      active = index > ends.get(lo - 1) && index <= ends.get(hi) ? index : ends.get(hi)
    }
  } else {
    window.setupDowSharing({
      history() {
        const view = annual ? 'annual' : 'level'
        const date = dateOf(active).toISOString().slice(0,10)
        const params = {view, from:lo, to:hi, log:+log.checked, shade:+shading.checked, date}
        const title = (annual ? 'Dow Jones yearly price returns' : 'Dow Jones Industrial Average') +
          '   ' + lo + (lo === hi ? '' : '–' + hi)
        const detail = dateFormat.format(dateOf(active)) + '   ·   Close  ' + price.format(data[active][1]) +
          '   ·   ' + yearOf(active) + (ytd(active) ? ' YTD  ' : ' return  ') + percent(change(active,yearOf(active)))
        return {params,title,detail,through:dateFormat.format(dateOf(ends.get(hi))),draw,svg:chart,box:plot,filename:'Dow-'+(annual?'Returns':'History')+'-'+lo+'-'+hi}
      },
      pullback() {
        const base = [...bases].find(b => b.getAttribute('aria-pressed') === 'true').dataset.base
        const start = indexOfDate(base), end = correctionEnd
        const ref = data[start][1], low = Math.min(...data.slice(start,end+1).map(p=>p[1]))
        const title = 'Dow Jones decline from ' + dateFormat.format(dateOf(start))
        const detail = (low < data[end][1] ? 'Low  ' + percent((low/ref-1)*100) : 'Close  ' + price.format(data[end][1])) +
          '   ·   ' + endLabel + '  ' + percent((data[end][1]/ref-1)*100) + '   ·   10% line  ' + price.format(.9*ref)
        return {params:{view:'pullback',base},title,detail,through:dateFormat.format(dateOf(end)),draw:comparison,svg:decline,box:decline,filename:'Dow-Pullback-'+base}
      }
    })
  }

  function openAnchor() {
    const period = periodButtons.find(b => location.hash === '#era-' + b.dataset.period.slice(0,4))
    if (period) {
      annual = false
      choosePeriod(period)
      byId('interactive-dow').scrollIntoView({block:'start'})
      return
    }
    const el = document.getElementById(location.hash.slice(1))
    if (el?.tagName === 'DETAILS') el.open = true
  }
  document.querySelectorAll('a[href^="#era-"]').forEach(link => link.onclick = () => {
    if (location.hash === link.hash) openAnchor()
  })
  window.addEventListener('hashchange', openAnchor)
  openAnchor()
  showEvents()
  refresh()
  new ResizeObserver(draw).observe(plot)
})()
