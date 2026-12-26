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
  const phaseDates = JSON.parse(byId('phases').textContent)
  const correctionDate = phaseDates.find(([start]) => start === '2026-08-05')[1]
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
    '2026-03-27':['Spring low','low','2026-02-10'],
    '2023-12-13':['Back above 2022','rally'],
    '2018-12-24':['Christmas Eve low','low'],
    '2020-02-12':['Pre-COVID high','peak'],
    '2022-01-04':['2022 high','peak'],
  }
  const indexOfDate = date => indices.get(Date.parse(date) / day)
  const phases = phaseDates.map(([start,end,kind,title]) => {
    const a = indexOfDate(start), b = indexOfDate(end)
    return {a,b,kind,title,pct: (data[b][1]/data[a][1]-1)*100}
  })
  const shading = byId('shading')
  const periodButtons = [...root.querySelectorAll('[data-period]')]

  // Use a single set of range controls across screen sizes and embeds.
  const narrow = matchMedia('(max-width: 760px)')
  function placePresets() {
    const options = byId('short-ranges')
    if (narrow.matches) byId('quick-ranges').append(options)
    else byId('presets').prepend(options)
  }
  narrow.addEventListener('change',placePresets)
  placePresets()

  const menus = [...root.querySelectorAll('details.dow-menu')]
  const hover = matchMedia('(hover: hover) and (pointer: fine)')
  for (const menu of menus) {
    const summary = menu.querySelector('summary')
    let leave, preview = false
    function dismiss(restoreFocus=false) {
      clearTimeout(leave)
      menu.open = false
      preview = false
      if (restoreFocus) summary.focus({preventScroll:true})
    }
    function closeOthers() {
      for (const other of menus) if (other!==menu) other.open = false
    }
    summary.addEventListener('pointerenter', e=>{
      clearTimeout(leave)
      if (e.pointerType!=='mouse' || !hover.matches || menu.open) return
      closeOthers()
      preview = true
      menu.open = true
    })
    menu.addEventListener('pointerenter',()=>clearTimeout(leave))
    menu.addEventListener('pointerleave',()=>{
      if (preview) leave=setTimeout(()=>dismiss(),220)
    })
    summary.addEventListener('click', e=>{
      closeOthers()
      if (preview && e.detail) e.preventDefault()
      clearTimeout(leave)
      preview = false
    })
    menu.addEventListener('keydown', e=>{
      if (e.key==='Escape' && menu.open) {
        e.preventDefault()
        dismiss(true)
      }
    })
    menu.addEventListener('focusout',e=>{
      if (e.relatedTarget && !menu.contains(e.relatedTarget)) dismiss()
    })
    menu.addEventListener('pointerdown', e=>{
      if (!summary.contains(e.target)) {
        clearTimeout(leave)
        preview = false
      }
    })
    menu.addEventListener('click',e=>{
      if (e.target.closest('a')) dismiss()
      if (menu.open && e.target.closest('button')) dismiss(true)
    })
    document.addEventListener('pointerdown',e=>{
      if (menu.open && !menu.contains(e.target)) dismiss()
    })
  }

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
        'Explore a colored band to see the market move.' : 'Daily closing levels · Price returns exclude dividends.'
    }
  }

  // The guide joins the closing high to its first recovery. Intervening
  // closes and the depth of the decline come from the plotted series.
  const peak1929 = indexOfDate('1929-09-03')
  const recovery = data.findIndex((p,i) => i > peak1929 && p[1] >= data[peak1929][1])
  function recoveryGuide(svg, bounds, occupied) {
    if (!bounds.century || recovery < 0 || !log.checked) return
    const {left,right,compact} = bounds
    const [a,pa] = xy(peak1929), [b,pb] = xy(recovery)
    const w = right-left
    const narrow = w < 760
    const mid = Math.max(left+(compact ? 71 : 98), (a+b)/2)
    const yearCount = yearOf(recovery)-yearOf(peak1929)
    const size = compact ? 26 : narrow ? 33 : 42
    const base = top + (compact ? 7 : 24) + size
    const guide = base + (compact ? 32 : 45)
    if (guide + (compact ? 44 : 58) > Math.min(pa,pb)) return
    const spread = compact ? 70 : 97
    // Both endpoints remain visible even when labels have to be shortened.
    const stemsEnd = pa - (compact ? 61 : 89)
    const stems = Math.max(guide+6,stemsEnd)
    occupied.push({x:mid,y:(guide+top)/2,w:spread,h:(guide-top)/2+4})
    svg.push(`<g class="recovery-guide" text-anchor="middle">
      <text class="duration" x="${mid}" y="${base}" style="font-size:${size}px">${yearCount} years</text>
      <text class="duration-caption" x="${mid}" y="${base+(compact?18:24)}" style="font-size:${compact?12:16}px">to regain the 1929 high</text>
      <path d="M${a} ${guide+5}v-5H${b}v5" fill="none" stroke="#708eb9" stroke-width="1.4"/>
      <path d="M${a} ${guide+6}V${stems} M${b} ${guide+6}V${stems}" fill="none" stroke="#8198b7" stroke-dasharray="3 4"/>
    </g>`)
  }

  // Reserve space for the daily path and for each placed annotation. At small
  // widths the highest-priority milestones stay visible. All are searchable.
  function annotate(svg, bounds, visible) {
    const {left,right,begin,finish,compact} = bounds
    const width = right-left, height = bottom-top
    const occupied = []
    recoveryGuide(svg, bounds, occupied)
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
    } else if (lo === 2021 && hi === 2026) {
      focus = ['2022-09-30','2026-08-05','2025-04-08','2024-05-17','2026-03-27','2022-01-04',correctionDate,'2023-12-13']
    } else if (lo >= 2016) {
      focus = ['2026-08-05',correctionDate,'2020-03-23','2022-09-30','2017-01-25','2025-04-08','2024-05-17']
    } else if (lo === 1920 && hi <= 1940) {
      focus = ['1929-09-03','1932-07-08','1933-03-15','1929-10-28','1929-11-13','1937-03-10','1923-10-30']
    }
    const guide = bounds.century && log.checked && recovery > peak1929
    if (guide) focus = [...new Set(['1929-09-03','1954-11-23',...focus])]
    const priority = full && lo === firstYear && hi === lastYear ? focus : [...new Set([...focus,...Object.keys(notes)])]
    // Full history needs less detail per label. Each period gets more space.
    let maxNotes = width < 800 ? 6 : full ? 9 : 7
    if (compact) maxNotes = width < 260 ? 3 : 4
    if (classic && width<805) maxNotes = 4
    if (guide) {
      maxNotes = width<235 ? 4 : width<420 ? 5 : width<560 ? 6 : width<770 ? 7 : 9
    }
    let n = 0
    for (const date of priority) {
      if (n >= maxNotes) break
      const i = indexOfDate(date)
      if (i == null || i < begin || i > finish || !notes[date]) continue
      const [px,py] = xy(i)
      const [title,tone,base] = notes[date]
      const button = document.createElement('button')
      button.className = tone
      button.dataset.event = i
      button.dataset.date = date
      const d = dateOf(i)
      const stamp = dateFormat.format(d)
      const terse = compact || (classic && width<805)
      const anchorYear = guide && compact && (i === peak1929 || i === recovery)
      let label = title
      if (anchorYear) label = date.slice(0,4)
      else if (bounds.century && compact && date === '1987-10-19') label = '1987 crash'
      else if (terse) {
        label = title.replace('Financial crisis low','2009 low').replace('Depression low','1932 low')
          .replace('Dow breaks ','').replace('First close over ','').replace('Trading resumes','Mar 1933')
          .replace('October crash','Oct 1929').replace('August record','Aug 2026')
      } else if (full) {
        label = ({
          '1932-07-08':'1932 low', '2026-08-05':'2026 high', '1954-11-23':'1954 recovery',
          '2009-03-09':'2009 crisis low', '1987-10-19':'Black Monday, 1987',
          '1972-11-14':'1972 · First 1,000', '1999-03-29':'1999 · First 10,000'
        })[date] || title
      }
      const start = base === 'day' ? i-1 : base && indexOfDate(base)
      const amount = base ? percent((data[i][1]/data[start][1]-1)*100) : price.format(data[i][1])
      const value = document.createElement('span')
      value.textContent = (terse || full ? '' : stamp + ' · ') + amount + (base === 'day' ? (terse ? ' 1D' : ' in a day') : '')
      let description = base ? ' · ' + amount + (base==='day' ? ' for the day' : ' from ' + base) : ''
      if (bounds.century && date === '1932-07-08') {
        const loss = percent((data[i][1]/data[peak1929][1]-1)*100)
        value.textContent = compact ? loss : amount + '  ·  ' + loss
        description = ' · ' + loss + ' from the 1929 peak'
      }
      if (anchorYear) button.classList.add('guide-year')
      button.append(label, value)
      button.title = stamp + ' · ' + eventAt.get(i).title + ' · ' + price.format(data[i][1])
      button.setAttribute('aria-label',button.title + description)
      button.onclick = () => select(i)
      pins.append(button)
      const w = button.offsetWidth/2 + 1, h = button.offsetHeight/2 + 1
      let pos
      if (guide && (i === peak1929 || i === recovery)) {
        const ax = Math.max(px,left+w)
        const ay = py-(compact ? 41 : 58)
        if (compact) {
          const end = i === recovery ? Math.max(ax, xy(peak1929)[0]+w*2+3) : ax
          pos = [end,ay]
        } else if (fits(ax,ay,w,h)) pos = [ax,ay]
      }
      // On narrow screens keep the 1987 and 2009 labels on opposite sides of the line.
      if (guide && compact && date === '1987-10-19') {
        const ax = Math.max(px-w*.73,xy(recovery)[0]+w+5)
        for (const offset of [41,48,55,62]) {
          if (fits(ax,py-offset,w,h)) { pos = [ax,py-offset]; break }
        }
      }
      if (fixed[date]) {
        const [a,b] = fixed[date]
        pos = [Math.max(left+w+1,Math.min(right-w-1,left+a*width)),Math.max(top+h,Math.min(bottom-h,top+b*height))]
      }
      if (!pos) {
        const below = tone==='low' && base!=='day' && py > top + height*.29
        const dx = [0,-w*.65,w*.65,-w,w,-w-12,w+12]
        // Leave the next correction's label clear of the April leader line.
        if (date === '2025-04-08' && hi >= 2026 && !compact) dx.unshift(-w-22)
        if (date === '2026-03-27' && lo === 2021 && !compact) dx.unshift(-30,-20)
        const gaps = compact ? [15,23,30,36,45,55,66,77,90,10,7] : [28,38,47,56,65,74,83,92,101,110,119,128,137,22,17,12,8]
        if (py-top < 65 || bottom-py < 65) gaps.unshift(15,10)
        const preferSide = bounds.century && (date === '2009-03-09' || date === '1987-10-19')
        const sides = below ? [1,-1] : [-1,1]
        const tries = preferSide ? sides.flatMap(side => gaps.map(gap=>[gap,side])) :
          gaps.flatMap(gap => sides.map(side=>[gap,side]))
        outer: for (const [gap,sign] of tries) {
          for (const shift of dx) {
            const ax = Math.min(right-w-1,Math.max(left+w+1,px+shift)), ay = py+sign*(h+gap)
            if (fits(ax,ay,w,h)) { pos=[ax,ay]; break outer }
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
    // Keep the historic annotations horizontal. Periods that do not
    // have room for a title still have a band and a full phase readout.
    if (!shading.checked || full || compact) return
    for (const p of visible) {
      const x1 = xy(Math.max(p.a,begin))[0], x2 = xy(Math.min(p.b,finish))[0]
      const hw = p.title.length*4 + 6
      if (x2-x1 < hw*2 || p.a < begin || p.b > finish) continue
      const ax = (x1+x2)/2, ay = bottom-18
      if (!fits(ax,ay,hw,10)) continue
      occupied.push({x:ax,y:ay,w:hw,h:10})
      svg.push(`<text class="phase-name ${p.kind}" text-anchor="middle" x="${ax}" y="${ay+4}">${p.title}</text>`)
    }
  }

  const inFrame = document.documentElement.hasAttribute('data-chart-only')
  const initialPeriod = !inFrame && periodButtons.find(button => button.getAttribute('aria-pressed') === 'true')
  let lo = initialPeriod ? Number(initialPeriod.dataset.period.split('-')[0]) : firstYear
  let hi = initialPeriod ? Number(initialPeriod.dataset.period.split('-')[1]) : lastYear, active = final, annual = false
  let hitTest, xy, top, bottom, updateCursor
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
    byId('active-date').dataset.iso=d.toISOString().slice(0,10)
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
    updateCursor(i, date, pct)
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
    const left = compact ? 7 : 12
    const axis = annual ? (compact ? 64 : 86) : compact ? (w < 330 ? 67 : 71) : 94
    const right = w - axis - 5
    top = compact ? 13 : 16
    const ribbon = !annual && shading.checked
    bottom = h - (ribbon ? 52 : 39)
    const century = lo === firstYear && hi === lastYear && !annual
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
    const pad = (high - low || 1) * (annual ? .09 : Math.min(.32,Math.max(.14, 63/(height-126))))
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
    // A graduated wash and a thin strip share exactly the same endpoints.
    // This keeps small corrections legible without obscuring the price line.
    const stripY = bottom + 6
    if (ribbon) {
      svg.push(`<rect x="${left}" y="${stripY}" width="${width}" height="6" fill="#e6ebf1" rx="3"/>`)
      for (const p of visible) {
        const x1 = xy(Math.max(begin,p.a))[0], x2 = xy(Math.min(finish,p.b))[0]
        const shade = {bear:'#e24659',bull:'#0ca47c',correction:'#ef9b20'}[p.kind]
        const key = 'dow-phase-' + p.a
        const wash = height * (century ? .22 : .45)
        svg.push(`<linearGradient id="${key}" x2="0" y2="1">
            <stop stop-color="${shade}" stop-opacity="0"/><stop offset="1" stop-color="${shade}" stop-opacity=".12"/>
          </linearGradient>
          <rect x="${x1}" y="${bottom-wash}" width="${x2-x1}" height="${wash}" fill="url(#${key})"/>
          <rect class="shade ${p.kind}" x="${x1}" y="${stripY}" width="${x2-x1}" height="6" rx="${Math.min(1.5,(x2-x1)/2)}"/>`)
      }
    }
    const desired = compact ? 5 : annual ? 7 : 8
    let ticks = []
    if (useLog && max / min > 5) {
      const multiples = max / min > 400 ? (height < 390 ? [1, 3] : [1, 5]) : [1, 2, 5]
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
      if (century && useLog && (tick > max*2 || tick < min*.5)) continue
      if (py > bottom - (ribbon ? 4 : 0) || py < top || lastY - py < 22) continue
      lastY = py
      line(left,py,right,py,tick === 0 ? 'zero' : 'grid')
      const label = tick.toLocaleString('en-US',{maximumFractionDigits:2}) + (annual ? '%' : '')
      svg.push(`<text class="value-tick" data-y="${py}" text-anchor="end" x="${w-6}" y="${py+4}">${label}</text>`)
    }
    // End labels always belong to the actual visible range.
    const step = [1,2,5,10,20,25,50].find(v => width * v / count > (compact ? 47 : 79)) || 50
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
        if (px - labels.at(-1)[1] > (compact ? 44 : 52) && ticksX[1][1] - px > 44) labels.push([yr,px])
      }
      labels.push(ticksX[1])
    }
    for (const [name,px] of labels) {
      line(px,top,px,bottom,'vertical-grid')
      const tx = Math.max(compact ? 16 : 19,px)
      svg.push(`<text class="year-tick" data-x="${tx}" text-anchor="middle" x="${tx}" y="${h-13}">${name}</text>`)
    }
    pins.replaceChildren()
    if (annual) {
      const bw = Math.min(74, band * (band > 6 ? .75 : .83))
      nums.forEach((n, j) => {
        const cx = barX(lo + j), py = Math.min(y(0),y(n))
        svg.push(`<rect class="bar" x="${cx-bw/2}" y="${py}" width="${bw}" height="${Math.max(.65,Math.abs(y(n)-y(0)))}" rx="${Math.min(2,bw/6)}" fill="${n >= 0 ? '#049677' : '#d73c59'}"/>`)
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
      if (century && useLog && shading.checked && recovery > peak1929) {
        const [px,py] = xy(peak1929), [rx] = xy(recovery)
        // Shade only the space between the actual closes and the old high.
        svg.push(`<clipPath id="dow-under-high"><path d="${path}V${top}H${left}Z"/></clipPath>
          <rect x="${px}" y="${py}" width="${rx-px}" height="${bottom-py}" fill="#ee5267" opacity=".12" clip-path="url(#dow-under-high)"/>
          <path d="M${px} ${py}H${rx}" stroke="#b94961" stroke-dasharray="3 3"/>`)
      }
      svg.push(`<defs>
        <linearGradient id="dow-fill" x2="0" y2="1">
          <stop stop-color="#247aff" stop-opacity=".23"/>
          <stop offset=".67" stop-color="#5096ff" stop-opacity=".09"/>
          <stop offset="1" stop-color="#559cff" stop-opacity=".01"/>
        </linearGradient>
      </defs>
      <path d="${path} L${right} ${bottom} H${left}Z" fill="url(#dow-fill)"/>
      <path d="${path}" stroke="#115fdc" stroke-width="${compact ? 1.8 : 2.2}" stroke-linejoin="round" stroke-linecap="round" fill="none"/>`)
      annotate(svg, {left,right,begin,finish,compact,century}, visible)
    }
    const dateWidth = annual ? 52 : compact ? 100 : 118
    svg.push(`<g id="cursor" pointer-events="none" text-anchor="middle">
      <line class="time-line" y1="${top}" y2="${h-31}" stroke="#455973" stroke-dasharray="4 4"/>
      <line class="price-line" x1="${left}" x2="${right+4}" stroke-dasharray="4 4"/>
      <circle r="${compact ? 5 : 6}" stroke="#fff" stroke-width="2.25"/>
      <g class="date-tag">
        <rect width="${dateWidth}" height="25" rx="5" fill="#14283f"/>
        <text x="${dateWidth/2}" y="17"></text>
      </g>
      <g class="value-tag">
        <rect width="${axis}" height="26" rx="6"/>
        <text x="${axis/2}" y="17.5"></text>
      </g>
    </g>`)
    chart.innerHTML = svg.join('')
    // Cache node references once per redraw. Pointer moves only change the
    // crosshair and the two scale labels, never rebuild the daily path.
    const cursor = byId('cursor')
    const vertical = cursor.querySelector('.time-line'), horizontal = cursor.querySelector('.price-line')
    const dot = cursor.querySelector('circle')
    const valueTag = cursor.querySelector('.value-tag'), dateTag = cursor.querySelector('.date-tag')
    const tickY = chart.querySelectorAll('.value-tick'), tickX = chart.querySelectorAll('.year-tick')
    updateCursor = (i, date, pct) => {
      const [px,py] = xy(i)
      const last = i === finish
      const color = annual ? (pct < 0 ? '#b12842' : '#007659') : last ? '#095ccc' : '#14283f'
      const tagLeft = Math.min(Math.max(0,px-dateWidth/2),w-dateWidth)
      vertical.setAttribute('x1',px)
      vertical.setAttribute('x2',px)
      vertical.setAttribute('opacity',last ? 0 : .8)
      horizontal.setAttribute('y1',py)
      horizontal.setAttribute('y2',py)
      horizontal.setAttribute('stroke',color)
      horizontal.setAttribute('opacity',last ? 0 : .68)
      dot.setAttribute('cx',px)
      dot.setAttribute('cy',py)
      dot.setAttribute('fill',color)
      valueTag.setAttribute('transform',`translate(${w-axis} ${py-13})`)
      valueTag.querySelector('rect').setAttribute('fill',color)
      valueTag.querySelector('text').textContent = annual ? percent(pct) : price.format(data[i][1])
      dateTag.setAttribute('opacity',last ? 0 : 1)
      dateTag.setAttribute('transform',`translate(${tagLeft} ${h-30})`)
      dateTag.querySelector('text').textContent = annual ? yearOf(i) : date
      for (const t of tickY) t.setAttribute('opacity',Math.abs(Number(t.dataset.y)-py) < 23 ? 0 : 1)
      for (const t of tickX) t.setAttribute('opacity',!last && Math.abs(Number(t.dataset.x)-tagLeft-dateWidth/2) < dateWidth/2+20 ? 0 : 1)
    }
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
    const story = byId('story-2001'), records = byId('story-records')
    const strip = byId('story-strip')
    const chapters = [...strip.querySelectorAll('[data-chapter]')]
    const stripDefaults = chapters.map(b => ({id:b.dataset.chapter, html:b.innerHTML}))
    // Each chapter owns its period, deep link and original research links.
    const slides = [
      {period:'1920-1940', node:byId('story-1920'), nav:byId('archive-era-links'),
        heading:'The 1929 stock market crash and the Great Depression'},
      {period:'1941-1960', interval:'1940–1960', node:byId('story-1941'), nav:byId('postwar-links'),
        heading:'World War II, the postwar boom and the return to the 1929 high'},
      {period:'1961-1980', interval:'1960–1980', node:byId('story-1961'), nav:byId('inflation-links'),
        heading:'The 1973–74 stock market crash and the Great Inflation'},
      {period:'1981-2000', interval:'1980–2000', node:byId('story-1981'), nav:byId('bull-links'),
        heading:'The 1987 stock market crash and the rise to Dow 10,000'},
      {period:'2001-2010', node:story, nav:byId('story-nav'), heading:'Dot-com crash and 2008 stock market crash'},
      {period:'2011-2020', interval:'2011–2020', node:byId('story-2011'), nav:byId('pandemic-links'),
        heading:'The COVID-19 stock market crash and the recovery to Dow 30,000'},
      {period:'2021-2026', interval:'2021–2026', node:byId('story-2021'), nav:byId('recent-links'),
        heading:'The 2022 bear market and the climb to Dow 50,000'}
    ]
    const storyShowing = () => slides.some(slide => !slide.node.hidden)
    function setIllustration(range) {
      const current=slides.find(slide=>slide.period===lo+'-'+hi)
      const all=lo===firstYear && hi===lastYear
      for(const slide of slides)slide.section.hidden=!all && slide!==current
      root.querySelector('.dow-insight').hidden=!all
      byId('dow-replay').hidden=false
      focus.hidden=all || Boolean(current)
      focus.replaceChildren()
      if(!focus.hidden)drawPeriodStory({focus,range,lo,hi,data,ends,add,visitSession,dateOf,dateFormat,percent})
      if(!focus.hidden){
        const profile=stressEngine.profile(lo,hi)
        if(profile){
          const currentStory=byId('story-selected')
          const before=currentStory.querySelector('.story-chapter,.story-notes')
          before.insertAdjacentHTML('beforebegin',stressEngine.strip(profile,false))
          stressEngine.bindStrip(currentStory.querySelector('.vs'),profile,visitSession)
        }
      }
      const link=byId('story-return')
      link.hidden=false
      link.setAttribute('href',all?'#all-stories':current?'#story-'+lo:'#period-focus')
      link.textContent=all?'All seven stories ↓':range+' story ↓'
      byId('story-crashes').hidden=true
      root.dispatchEvent(new Event('lab-range'))
      return Boolean(current)
    }
    const motion = () => matchMedia('(prefers-reduced-motion:reduce)').matches ? 'instant' : 'smooth'
    const back = document.createElement('button')
    back.type = 'button'
    back.id = 'story-back'
    back.hidden = true
    byId('plot').after(back)
    let origin = null
    function clearReturn() {
      origin = null
      back.hidden = true
    }
    // Restore the selected date to the same reading position even if the
    // chart's height changed when the selected session was displayed.
    back.onclick = () => {
      if (!origin) return
      const {button, top} = origin
      clearReturn()
      button.focus({preventScroll:true})
      const target = Math.max(90,Math.min(top,innerHeight-72))
      window.scrollBy({top:button.getBoundingClientRect().top-target,behavior:motion()})
    }
    const explorer = byId('interactive-dow')
    const observer = new IntersectionObserver(updates=>{
      const entry=updates.at(-1)
      if(!entry.isIntersecting && explorer.getBoundingClientRect().bottom>0 && explorer.getBoundingClientRect().top<innerHeight) return
      if (!origin) return
      if (entry.isIntersecting) {
        origin.seen = true
        back.hidden = false
      } else if (origin.seen) clearReturn()
    })
    observer.observe(explorer)
    function visitSession(button,index) {
      annual = false
      if (!storyShowing()) return jump(index)
      const owner=slides.find(s=>s.node.contains(button))
      if(owner && (yearOf(index)<lo || yearOf(index)>hi)){
        const priorTop=button.getBoundingClientRect().top
        choosePeriod(periodButtons.find(b=>b.dataset.period===owner.period))
        window.scrollBy({top:button.getBoundingClientRect().top-priorTop,behavior:'instant'})
      }
      const chapter = button.closest('.story-chapter')
      const number = chapter?.querySelector('.story-era')?.firstChild.textContent.trim()
      const bounds = explorer.getBoundingClientRect()
      const seen = bounds.top < innerHeight && bounds.bottom > 0
      origin = {button, top:button.getBoundingClientRect().top, seen}
      back.textContent = number ? '↓ Back to section '+number : button.closest('.dow-story') ? '↓ Back to story' : '↓ Back to events'
      observer.takeRecords()
      back.hidden = false
      jump(index,byId('readout'),motion())
    }
    // The article and every event date are readable before enhancement.
    records.hidden = false
    byId('story-instructions').hidden = false
    panel.querySelectorAll('.dow-story span[data-dow-session]').forEach(stamp => {
      const index = indexOfDate(stamp.dataset.dowSession)
      if (index === undefined) return
      const button = document.createElement('button')
      button.type = 'button'
      button.dataset.dowSession = stamp.dataset.dowSession
      button.textContent = stamp.textContent
      button.setAttribute('aria-label','Show '+dateFormat.format(dateOf(index))+' on the Dow chart')
      button.onclick = () => visitSession(button,index)
      stamp.replaceWith(button)
    })
    const setRecords = visible => {
      list.hidden = !visible
      byId('range-note').hidden = !visible || !matches.some(item => item.notes.length)
      records.setAttribute('aria-expanded',String(visible))
    }
    records.onclick = () => setRecords(list.hidden)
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
        button.onclick = () => visitSession(button,index)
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


    // Keep the existing event, archive, sharing and chart handlers on each node.
    const book=byId('all-stories')
    const stressEngine=(function dowStress(raw){
  const fmt=new Intl.DateTimeFormat('en-US',{year:'numeric',month:'short',day:'numeric',timeZone:'UTC'})
  const dec=new Intl.NumberFormat('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})
  const usd=n=>'$'+Math.round(Math.abs(n)).toLocaleString('en-US')
  const sign=n=>n>0?'+':n<0?'−':''
  const move=n=>sign(n)+dec.format(Math.abs(n))
  const pct=n=>move(n)+'%'
  const color=n=>n<0?'vs-red':'vs-green'
  const series=raw.map(([d,v],i)=>{
    const prev=raw[i-1]?.[1]||v
    return {i,ts:d*86400000,y:new Date(d*86400000).getUTCFullYear(),v,pt:v-prev,r:(v/prev-1)*100}
  })
  const dated=r=>fmt.format(r.ts)
  const eraPairs=[[1920,1940],[1941,1960],[1961,1980],[1981,2000],[2001,2010],[2011,2020],[2021,series.at(-1).y]]
  function profile(a,b){
    const s=series.filter(o=>o.y>=a&&o.y<=b)
    if(s.length<20)return
    let worst=s[0],points=s[0],best=s[0],peak=-1,index=-1
    const vols=[]
    for(let j=0;j<s.length;j++){
      const row=s[j]
      if(row.r<worst.r)worst=row
      if(row.pt<points.pt-1e-7)points=row
      if(row.r>best.r)best=row
      if(j<19)continue
      let avg=0,ss=0
      for(let k=j-19;k<=j;k++)avg+=s[k].r/20
      for(let k=j-19;k<=j;k++)ss+=(s[k].r-avg)**2
      const vol=Math.sqrt(ss/19)
      if(vol>peak){peak=vol;index=j}
      vols.push(vol)
    }
    vols.sort((x,y)=>x-y)
    const typical=(vols[Math.floor(vols.length/2)]+vols[Math.floor((vols.length-1)/2)])/2
    const window=s.slice(index-19,index+1)
    const prev=series[window[0].i-1]
    const big=window.filter(r=>Math.abs(r.r)>=2).length
    const net=(window.at(-1).v/prev.v-1)*100
    const title=a===b?String(a):a+'–'+b
    return {a,b,title,worst,points,best,window,peak,typical,prev,net,big}
  }
  const eras=eraPairs.map(([a,b])=>profile(a,b))
  function frame(p,day,single=false){
    const row=single?p.worst:day?p.window[day-1]:p.prev
    const start=single?series[row.i-1]:p.prev
    const share=row.v/start.v
    return {row,share,balance:share*10000,change:(share-1)*10000,net:(share-1)*100}
  }
  const copy={
    1920:'Sixteen of 20 days moved at least 2%.',
    1941:'The wildest stretch came nine years before the worst day.',
    1961:'The biggest swings came during a rally.',
    1981:'Black Monday erased 22.61% in one day.',
    2001:'Two different days set the loss records.',
    2011:'Eighteen of 20 days moved at least 2%.',
    2021:'A 5.50% fall. Three sessions later, a 7.87% jump.'
  }
  function bars(p,day,mini=false,commonScale=0){
    const scale=commonScale||Math.max(...p.window.map(r=>Math.abs(r.r)))
    return p.window.map((r,j)=>{
      const props='class="'+color(r.r)+(j+1===day?' vs-chosen':'')+(j+1>day?' vs-future':'')+'" style="--size:'+Math.max(.65,44*Math.abs(r.r)/scale).toFixed(2)+'%"'
      if(mini)return '<i '+props+'></i>'
      return `<button type="button" ${props} data-day="${j+1}" aria-pressed="${day===j+1}" aria-label="${dated(r)}, ${pct(r.r)}"><i></i></button>`
    }).join('')
  }
  function marker(p,day){
    const f=frame(p,day)
    return `<b>${dated(f.row)}</b><strong class="${color(f.row.r)}">${pct(f.row.r)}</strong><span><small>$10,000 → </small>${usd(f.balance)}</span>`
  }
  function strip(p,known=true){
    const day=p.window.reduce((j,r,i)=>Math.abs(r.r)>Math.abs(p.window[j].r)?i:j,0)+1
    const anchor=known?p.a:'selected'
    const intro=known?copy[p.a]:p.big+' of 20 sessions moved at least 2%.'
    return `<section id="volatility-${anchor}" class="vs" aria-label="${p.title} volatility and daily records">
      <div class="vs-overline">${p.title} <i></i> Most volatile 20 trading days</div>
      <div class="vs-head">${intro}</div>
      <div class="vs-board"><div class="vs-chart">
        <div class="vs-bound"><span>${dated(p.window[0])}</span><strong class="${color(p.net)}">${pct(p.net)} net</strong><span>${dated(p.window.at(-1))}</span></div>
        <div class="vs-plot" role="group" aria-label="Select a day to see the price move and balance">${bars(p,day)}</div>
        <div class="vs-marker" aria-live="polite">${marker(p,day)}</div>
      </div>
      <div class="vs-ranks">
        <div class="vs-vol"><div><span>Peak volatility</span><strong>${dec.format(p.peak)}%</strong></div><div><span>Typical</span><strong>${dec.format(p.typical)}%</strong></div></div>
        <div class="vs-daily">${[['Biggest daily fall',p.worst,pct(p.worst.r)],['Most points lost',p.points,move(p.points.pt)],['Biggest daily gain',p.best,pct(p.best.r)]].map(([label,r,val])=>`<div><div><span>${label}</span><button type="button" data-record="${r.i}" aria-label="Show ${dated(r)} on the main chart">${dated(r)} ↗</button></div><b class="${color(r.r)}">${val}</b></div>`).join('')}</div>
      </div></div>
      <div class="vs-end"><details><summary>How to read this</summary><p>From ${p.title}, we ranked every run of 20 consecutive daily returns by its sample standard deviation. The peak is the highest daily volatility. Typical is the median across those windows. Neither figure is annualized.</p><p>Bars show percentage moves from the previous close. Their scale fits this window. Pick one to see what $10,000 at the close on ${dated(p.prev)} was worth that day. The three daily records cover the entire period. All figures use TNI’s Dow closing levels and exclude dividends.</p></details><a href="#dow-replay" data-compare="${anchor}">Compare eras ↑</a></div>
    </section>`
  }
  function bindStrip(node,p,visit){
    const choices=[...node.querySelectorAll('[data-day]')]
    function show(el){
      const n=+el.dataset.day
      for(const target of choices){
        const choice=target===el
        target.setAttribute('aria-pressed',choice)
        target.classList.toggle('vs-chosen',choice)
        target.classList.toggle('vs-future',+target.dataset.day>n)
        target.tabIndex=choice?0:-1
      }
      node.querySelector('.vs-marker').innerHTML=marker(p,n)
    }
    choices.forEach((el,j)=>{
      el.tabIndex=el.classList.contains('vs-chosen')?0:-1
      el.onclick=()=>show(el)
      el.onpointerenter=e=>{if(e.pointerType==='mouse')show(el)}
      el.onkeydown=e=>{
        const next=choices[j+(e.key==='ArrowLeft'?-1:e.key==='ArrowRight'?1:0)]
        if(next&&next!==el){e.preventDefault();show(next);next.focus()}
      }
    })
    node.querySelectorAll('[data-record]').forEach(b=>b.onclick=()=>visit(b,+b.dataset.record))
  }
  const options=x=>eras.map((e,i)=>'<option value="'+i+'" '+(x===i?'selected':'')+'>'+e.title+'</option>').join('')
  function notes(f){
    const percent=f.share*100
    const count=Math.max(100,Math.ceil(percent-1e-7))
    return Array.from({length:count},(_,j)=>{
      const amount=Math.max(0,Math.min(1,percent-j))
      return '<i class="'+(j>=100?'vr-extra':!amount?'vr-gone':amount<1?'vr-part':'')+'" style="--fill:'+(amount*100).toFixed(1)+'%"></i>'
    }).join('')
  }
  function side(p,i,single,day,commonScale=0){
    const f=frame(p,day,single)
    const change=sign(f.change)+usd(f.change)
    return `<div class="vr-top"><span>${dated(f.row)}</span><b class="${color(f.change)}">${pct(f.net)}</b></div>
      <div class="vr-balance">${usd(f.balance)}</div>
      <div class="vr-unit"><b class="${color(f.change)}">${change}</b><span>${single?move(f.row.pt)+' pts':day?pct(f.row.r)+' that day':'Starting close'}</span></div>
      <div class="vr-cash" aria-hidden="true">${notes(f)}</div>
      ${single?'':`<div class="vr-mini" aria-hidden="true">${bars(p,day,true,commonScale)}</div>`}`
  }
  function verdict(a,b,single,day){
    const l=frame(a,day,single),r=frame(b,day,single)
    const gap=l.balance-r.balance
    if(Math.abs(gap)<.5)return 'Both start at <strong>$10,000</strong>.'
    const worse=gap<0?l:r
    if(single)return 'The '+worse.row.y+' drop cost <strong>'+usd(gap)+' more</strong> on the same $10,000.'
    return 'Day '+day+' &nbsp;·&nbsp; <strong>'+usd(gap)+'</strong> between the two balances.'
  }
  function replay(){
    const L=eras[3],R=eras[5]
    return `<section class="vr" id="dow-replay" aria-labelledby="vr-title">
      <div class="vr-header"><div class="vs-overline"><img alt="" aria-hidden="true" width="25" height="25" src="/favicon.svg">TradingNInvestment <i></i> Dow replay</div><div class="vr-tabs"><button type="button" data-view-mode="single" aria-pressed="true">Worst day</button><button type="button" data-view-mode="replay" aria-pressed="false">20-day replay</button></div></div>
      <h2 id="vr-title">508 points hurt more than 2,997.</h2>
      <div id="vr-deck">Start with $10,000 at the close before each period’s worst day by percentage.</div>
      <div class="vr-compare">${[L,R].map((p,i)=>`<div class="vr-side"><label><span>Period ${i+1}</span><select aria-label="Period ${i+1}" id="vr-${i}">${options(i?5:3)}</select></label><div class="vr-content">${side(p,i,true,20)}</div></div>`).join('')}</div>
      <div id="vr-controller" hidden><button type="button" id="vr-play">▶ Play</button><input type="range" id="vr-seek" min="0" max="20" step="1" value="20" aria-label="Trading day from the beginning of each window"><output id="vr-count" for="vr-seek">20 / 20</output></div>
      <div class="vr-key"><span>Each tile = $100</span><span>Kept</span><span>Lost</span><span id="vr-gained" hidden>Gained</span></div>
      <div id="vr-verdict">${verdict(L,R,true,20)}</div>
      <div class="vs-end"><details><summary>How the replay works</summary>
        <p>In Worst day, each $10,000 balance starts at the previous close. The largest percentage fall can happen on a different day from the largest point loss. The index level changes how much each point is worth.</p>
        <p>In 20-day replay, both balances start fresh at the close before the 20 consecutive trading days with the highest daily volatility in each period. Day 1 aligns those windows by trading session. The small bars show daily percentage changes, on the same scale for both periods. Drag the slider to compare the same step in each window.</p>
        <p>Tiles show $100 each, with fractional tiles at the boundary. Dollars are rounded after calculation from the TNI closing price archive. Dividends and trading costs are excluded.</p></details>
        <a href="#historical-data">Pick your own dates ↓</a></div>
    </section>`
  }
  function bindReplay(){
    const id=s=>document.getElementById('vr-'+s)
    const root=document.getElementById('dow-replay')
    const controls=[id(0),id(1)]
    const panes=[...root.querySelectorAll('.vr-content')]
    const modes=[...root.querySelectorAll('[data-view-mode]')]
    let single=true,day=20,timer
    function stop(){clearInterval(timer);timer=null;id('play').textContent=day===20?'↻ Replay':'▶ Play'}
    function update(){
      const [l,r]=controls.map(el=>eras[+el.value])
      const from=[l,r].map(p=>frame(p,day,single))
      const records=[l,r].map(p=>Math.round(-p.worst.pt))
      const smaller=records[0]<records[1]?0:1
      const counter=[l,r][smaller].worst.r<[l,r][1-smaller].worst.r
      id('title').textContent=!single?'Two eras. Twenty trading days.':counter?records[smaller].toLocaleString('en-US')+' points hurt more than '+records[1-smaller].toLocaleString('en-US')+'.':'Same $10,000. Two different shocks.'
      id('deck').textContent=single?'Start with $10,000 at the close before each period’s worst day by percentage.':'Follow $10,000 through the most volatile 20 trading days in each period.'
      const commonScale=Math.max(...l.window.concat(r.window).map(row=>Math.abs(row.r)))
      for(const [j,p] of [l,r].entries())panes[j].innerHTML=side(p,j,single,day,commonScale)
      id('controller').hidden=single
      id('seek').value=day
      id('count').value=day+' / 20'
      id('gained').hidden=!from.some(f=>f.balance>10000)
      id('verdict').innerHTML=verdict(l,r,single,day)
      modes.forEach((b,i)=>b.setAttribute('aria-pressed',single?i===0:i===1))
      controls.forEach((el,j)=>[...el.options].forEach(o=>o.disabled=o.value===controls[1-j].value))
    }
    const run=()=>{
      if(timer){stop();return}
      if(day===20)day=0
      update()
      id('play').textContent='Ⅱ Pause'
      timer=setInterval(()=>{if(root.hidden||document.hidden||!root.isConnected){stop();return}day++;update();if(day===20)stop()},680)
    }
    modes.forEach((b,j)=>b.onclick=()=>{if(single===(j===0))return;single=j===0;day=20;stop();update();if(!single&&!matchMedia('(prefers-reduced-motion: reduce)').matches)run()})
    controls.forEach(el=>el.onchange=()=>{day=20;stop();update()})
    id('seek').oninput=()=>{day=+id('seek').value;stop();update()}
    id('play').onclick=run
    document.addEventListener('click',e=>{
      const link=e.target.closest('a[href="#dow-replay"]')
      if(!link)return
      const era=eras.findIndex(p=>String(p.a)===link.dataset.compare)
      if(era>=0){
        controls[0].value=String(era)
        controls[1].value=String(era===3?5:3)
        day=20;stop();update()
      }
      if(root.hidden)document.querySelector('#presets [data-span="all"]').click()
      requestAnimationFrame(()=>root.scrollIntoView({block:'start'}))
    })
    update()
  }
  return {eras,strip,bindStrip,profile,replay,bindReplay}
})(data)
    stressEngine.bindReplay()
    for(const profile of stressEngine.eras)stressEngine.bindStrip(byId('volatility-'+profile.a),profile,visitSession)
    const drawPeriodStory=function drawPeriodStory({focus,range,lo,hi,data,ends,add,visitSession,dateOf,dateFormat,percent}) {
  const base=ends.get(lo-1), last=ends.get(hi)
  const level=i=>data[i][1]
  const money=n=>'$'+Math.round(n).toLocaleString('en-US')
  const balance=i=>level(i)*10000/level(base)
  const stamp=i=>dateFormat.format(dateOf(i))
  const span=(a,b)=>data[b][0]-data[a][0]
  const net=(level(last)/level(base)-1)*100
  const count=hi-lo+1
  const word=n=>['Zero','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten'][n] || String(n)
  let top=base, trough=base, minimum=base, maximum=base
  const drops=[], series=[]
  function finish(end) {
    if(top===trough)return
    drops.push({peak:top,low:trough,end,loss:100*(level(trough)/level(top)-1),days:span(top,end??last)})
  }
  for(let i=base;i<=last;i++){
    if(level(i)>=level(top)){
      finish(i)
      top=trough=i
    }
    if(level(i)<level(trough))trough=i
    if(level(i)<level(minimum))minimum=i
    if(level(i)>level(maximum))maximum=i
    series.push({i,value:balance(i),loss:100*(level(i)/level(top)-1)})
  }
  finish(null)
  const deep=drops.reduce((worst,d)=>!worst||d.loss<worst.loss?d:worst,null)
  const major=drops.filter(d=>d.loss<=-10+1e-9)
  const closed=major.filter(d=>d.end!=null)
  const longest=closed.reduce((a,d)=>!a||d.days>a.days?d:a,null)
  const title=add(focus,'div',null,'decade-title')
  const heading=add(title,'h2')
  heading.id='focus-heading'
  add(heading,'span','Dow Jones, '+range)
  heading.append(' '+(lo===2017&&hi===2026?'The COVID crash and the 2022 bear market':'Price returns, declines and recoveries'))
  add(title,'a','View chart ↑').href='#interactive-dow'
  const story=add(focus,'div',null,'dow-story')
  story.id='story-selected'
  const head=add(story,'h3')
  const total=money(balance(last))
  head.append(major.length?word(major.length)+(major.length===1?' sell-off. ':' sell-offs. '):'A $10,000 start. ')
  add(head,'span',net===0?'No change. ':'A '+Math.abs(net).toFixed(2)+'% '+(net>0?'gain.':'loss.'),net<0?'negative':'')
  const dateLink=(parent,i)=>{
    if(i===base){parent.append(stamp(i));return}
    const b=add(parent,'button',stamp(i))
    b.dataset.dowSession=dateOf(i).toISOString().slice(0,10)
    b.type='button'
    b.setAttribute('aria-label','Show '+stamp(i)+' on the Dow chart')
    b.onclick=()=>visitSession(b,i)
  }
  const intro=add(story,'p',null,'story-intro')
  intro.append('A ')
  add(intro,'strong','$10,000')
  intro.append(' investment tracking the Dow from the end of '+(lo-1)+' was worth ')
  add(intro,'strong',total)
  intro.append(' on ')
  dateLink(intro,last)
  intro.append(', excluding dividends. ')
  if(major.length){
    intro.append(major.length===1?'The Dow fell at least 10% once. '+(closed.length?'It regained its high.':'It ended below its previous high.'):
      closed.length===major.length?'The Dow recovered from all '+major.length+' declines of 10% or more.':
      word(closed.length)+' of the '+word(major.length).toLowerCase()+' declines of 10% or more ended in a full recovery.')
  }
  // Both curves use the same trading sessions, with calendar time on the horizontal axis.
  const ink='#0d2439', gray='#3c5368', green='#006e5e', red='#af2141'
  const figure=add(story,'figure',null,'story-figure')
  const img=add(figure,'img')
  img.alt='Dow Jones, '+range+'. Growth of $10,000 to '+total+(deep?'. Largest decline '+percent(deep.loss)+' on '+stamp(deep.low):'')+'. Dividends excluded.'
  const logo=document.querySelector('link[rel="icon"]')?.getAttribute('href')
  function graphic(small){
    const width=small?422:1060, height=small?568:611
    const l=small?20:42,r=width-(small?22:44)
    const top=small?130:140,baseLine=small?276:315,zero=small?350:401, floor=small?414:475
    const scaleHigh=balance(maximum),scaleLow=balance(minimum),depth=deep?-deep.loss:1
    const x=i=>+(l+span(base,i)/span(base,last)*(r-l)).toFixed(1)
    const y=n=>+(baseLine-(baseLine-top)*(n-scaleLow)/(scaleHigh-scaleLow||1)).toFixed(1)
    const z=n=>+(zero-(floor-zero)*n/depth).toFixed(1)
    const line=series.map(p=>x(p.i)+','+y(p.value)).join('L')
    const loss=series.map(p=>x(p.i)+','+z(p.loss)).join('L')
    const text=(a,b,str,size,color=ink,weight=650,align='start')=>'<text x="'+a+'" y="'+b+'" font-size="'+size+'" font-weight="'+weight+'" fill="'+color+'" text-anchor="'+align+'">'+str+'</text>'
    const dot=(a,b,color)=>'<circle cx="'+a+'" cy="'+b+'" r="6" fill="'+color+'" stroke="#fff" stroke-width="2.5"/>'
    const segment=(a,b,c,d,color,dash='')=>'<line x1="'+a+'" y1="'+b+'" x2="'+c+'" y2="'+d+'" stroke="'+color+'" stroke-width="1.4" stroke-dasharray="'+dash+'"/>'
    const label=(a,b,str,size,tone,align)=>'<g stroke="#fff" stroke-width="4" stroke-linejoin="round" paint-order="stroke">'+text(a,b,str,size,tone,720,align)+'</g>'
    let svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+height+'" viewBox="0 0 '+width+' '+height+'"><title>'+img.alt+'</title>'
    svg+='<defs><linearGradient id="teal" x2="0%" y2="100%"><stop stop-color="#08ae90" stop-opacity=".33"/><stop offset="1" stop-color="#08ae90" stop-opacity=".025"/></linearGradient><linearGradient id="rose" x2="0%" y2="100%"><stop stop-color="#e55a74" stop-opacity=".12"/><stop offset="1" stop-color="#d02451" stop-opacity=".48"/></linearGradient></defs>'
    svg+='<rect width="100%" height="100%" fill="white"/><g font-family="Segoe UI, Arial, sans-serif" style="font-variant-numeric:tabular-nums;letter-spacing:-.025em">'
    svg+=text(l,small?33:40,'Dow Jones  ·  '+range,small?19:22,ink,740)
    svg+=text(r,small?33:40,(small?'To ':'Through ')+stamp(last),small?16:19,gray,600,'end')
    svg+=text(l,small?78:91,'$10,000 → '+total,small?(total.length>8?23:total.length>7?26:29):44,ink,750)
    const pill=small?(Math.abs(net)>999?122:106):167
    svg+='<rect x="'+(r-pill)+'" y="'+(small?49:53)+'" rx="22" width="'+pill+'" height="'+(small?36:46)+'" fill="'+(net<0?'#ffedf0':'#dff7f0')+'"/>'
    svg+=text(r-pill/2,small?74:85,percent(net),small?(Math.abs(net)>9999?16:19):26,net<0?red:green,740,'middle')
    svg+=segment(l,small?99:112,r,small?99:112,'#dce6ec')
    // Label calendar intervals at their centers so a March low sits over its own year.
    const steps=Math.min(count,small?5:10)
    for(let k=0;k<steps;k++){
      const year=lo+(steps===1?0:Math.round(k*(count-1)/(steps-1)))
      const a=x(ends.get(year-1)), b=x(ends.get(year))
      const pos=Math.max(l+19,Math.min(r-19,(a+b)/2))
      svg+=segment(pos,top,pos,baseLine,'#e5ecf1')+segment(pos,zero,pos,floor,'#e5ecf1')
      svg+=text(pos,baseLine+26,String(year),small?16:18,gray,600,'middle')
    }
    svg+=segment(l,y(10000),r,y(10000),'#71879c','5 5')
    svg+='<path d="M'+line+'V'+baseLine+'H'+l+'Z" fill="url(#teal)"/><path d="M'+line+'" fill="none" stroke="#007966" stroke-width="'+(small?2.15:2.75)+'" stroke-linejoin="round"/>'
    svg+=dot(l,y(10000),ink)+dot(r,y(balance(last)),green)
    const xa=x(maximum)
    svg+=label(Math.min(r-2,Math.max(l+4,xa)),top-10,'High '+money(scaleHigh),small?17:20,green,xa>width*.65?'end':xa<width*.35?'start':'middle')
    if(deep && x(deep.low)<r-(small?60:75) && x(deep.low)>l+35){
      const a=x(deep.low),b=y(balance(deep.low))
      svg+=dot(a,b,red)
      if(b<baseLine-24)svg+=label(a,b+22,money(balance(deep.low)),small?17:20,red,'middle')
      else if(!small)svg+=label(a,b-14,money(balance(deep.low)),20,red,'middle')
    }
    svg+=text(l,zero-14,'Decline from the previous high',small?18:22,ink,720)
    svg+=segment(l,zero,r,zero,'#93a9b9')
    svg+='<path d="M'+loss+'V'+zero+'H'+l+'Z" fill="url(#rose)"/><path d="M'+loss+'" fill="none" stroke="#c32c4f" stroke-width="'+(small?1.8:2.35)+'" stroke-linejoin="round"/>'
    const placed=[]
    for(const d of drops.slice().sort((a,b)=>a.loss-b.loss)){
      if(d!==deep && (d.loss>-10||placed.length>=(small?3:5)))break
      const a=x(d.low), b=z(d.loss), gap=small?87:115
      const tx=Math.max(l+gap/2,Math.min(r-gap/2,a))
      if(placed.some(t=>Math.abs(tx-t)<gap))continue
      placed.push(tx)
      svg+=segment(a,b,tx,floor+10,'#bd6a80')+dot(a,b,red)
      svg+=label(tx,floor+31,percent(d.loss),small?19:23,red,'middle')
      svg+=text(tx,floor+52,dateOf(d.low).toLocaleDateString('en-US',{timeZone:'UTC',month:'short',year:'numeric'}),small?16:18,gray,600,'middle')
    }
    svg+=segment(l,height-68,r,height-68,'#dce6ec')
    if(logo?.startsWith('data:'))svg+='<image href="'+logo+'" x="'+l+'" y="'+(height-49)+'" width="34" height="34"/>'
    svg+=text(l+43,height-27,'TradingNInvestment',small?16.5:19,ink,730)
    svg+=text(r,height-35,small?'Price return':'Daily closes from '+stamp(base),small?16:17,gray,600,'end')
    svg+=text(r,height-15,'Dividends excluded',small?15:16,gray,600,'end')
    return svg+'</g></svg>'
  }
  const imageURL=small=>'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(graphic(small))
  const picture=document.createElement('picture')
  img.replaceWith(picture)
  const source=add(picture,'source')
  source.media='(max-width: 710px)'
  source.srcset=imageURL(true)
  img.src=imageURL(false)
  picture.append(img)
  const tools=add(story,'div',null,'chart-actions archived-actions')
  const download=add(tools,'button','Download PNG','download')
  download.type='button'
  const status=add(tools,'span')
  status.setAttribute('role','status')
  download.onclick=async()=>{
    download.disabled=true
    try {
      const target=new Image()
      target.src=img.src
      await target.decode()
      const canvas=document.createElement('canvas')
      canvas.width=2*target.naturalWidth
      canvas.height=2*target.naturalHeight
      canvas.getContext('2d').drawImage(target,0,0,canvas.width,canvas.height)
      const link=document.createElement('a')
      link.download='Dow-'+lo+'-'+hi+'.png'
      link.href=canvas.toDataURL('image/png')
      link.click()
    }catch{status.textContent='Unable to export the chart.'}
    finally{download.disabled=false}
  }
  if(deep){
    const chapter=add(story,'section',null,'story-chapter')
    const explanation=add(chapter,'div')
    const compare=longest && deep.end!=null && longest.days>deep.days && longest.loss>deep.loss
    const subtitle=compare?'The deeper fall had the faster recovery':deep.end==null?'The Dow ended below its high':'From peak to recovery in '+deep.days.toLocaleString('en-US')+' days'
    add(explanation,'h4',subtitle)
    const copy=add(explanation,'p')
    copy.append('The Dow fell ')
    add(copy,'strong',Math.abs(deep.loss).toFixed(2)+'%')
    copy.append(' from ')
    dateLink(copy,deep.peak)
    copy.append(' to ')
    dateLink(copy,deep.low)
    copy.append('. ')
    if(deep.end==null)copy.append('At the last close, it was still '+Math.abs(100*(level(last)/level(deep.peak)-1)).toFixed(2)+'% below that peak.')
    else{
      copy.append('It regained its peak on ')
      dateLink(copy,deep.end)
      copy.append(', '+deep.days.toLocaleString('en-US')+' days after the high.')
    }
    if(compare)copy.append(' The '+Math.abs(longest.loss).toFixed(2)+'% drop that began in '+dateOf(longest.peak).getUTCFullYear()+' took '+longest.days.toLocaleString('en-US')+' days to recover.')
    const bars=add(chapter,'figure',null,'recovery-list')
    add(bars,'figcaption','Days from peak to recovery')
    const group=major.length?major:[deep]
    const longestSpan=Math.max(...group.map(d=>d.days))
    for(const d of group){
      const row=add(bars,'div',null,'recovery-row')
      dateLink(row,d.low)
      add(row,'strong',percent(d.loss))
      add(row,'b',d.days.toLocaleString('en-US')+(d.end==null?'+':'')+' days')
      const bar=add(row,'div')
      bar.setAttribute('aria-hidden','true')
      add(bar,'i').style.width=span(d.peak,d.low)/longestSpan*100+'%'
      add(bar,'i').style.width=span(d.low,d.end??last)/longestSpan*100+'%'
    }
    const key=add(bars,'div',null,'recovery-key')
    add(key,'span','Peak to low')
    add(key,'span','After the low')
    add(bars,'small','Choose a low date to see it on the chart.'+(group.some(d=>d.end==null)?' A + means recovery was still pending.':''))
  }
  const method=add(story,'details',null,'story-notes')
  add(method,'summary','How we calculated this')
  add(method,'p','The starting value uses the Dow close on '+stamp(base)+', the last trading day before '+lo+'. Each daily value equals $10,000 multiplied by that day’s close divided by the starting close. Figures exclude dividends, costs, taxes and inflation.')
  add(method,'p','We measure time in calendar days. Each decline starts at the highest closing level reached since the starting date. A recovery ends on the first close at or above that high. We count a decline of at least 10% once, even if the Dow crosses that threshold several times before recovering. The final observation is '+stamp(last)+'.')
  add(focus,'a','Back to the chart ↑','range-return').href='#interactive-dow'
}
    const focus=add(book,'section',null,'complete-period has-story')
    focus.id='period-focus'
    focus.setAttribute('aria-labelledby','focus-heading')
    focus.hidden=true
    records.remove()
    for(const slide of [...slides].reverse()){
      const [startYear,endYear]=slide.period.split('-').map(Number)
      const section=add(book,'section',null,'complete-period has-story')
      section.id='period-'+startYear
      slide.section=section
      const title=add(section,'div',null,'decade-title')
      const heading=add(title,'h2')
      heading.id='headline-'+startYear
      section.setAttribute('aria-labelledby',heading.id)
      add(heading,'span','Dow Jones, '+(slide.interval||slide.period.replace('-','–')))
      heading.append(document.createTextNode(' '+slide.heading))
      const chartLink=add(title,'a','View chart ↑')
      chartLink.href=startYear===2011?'#range-2011-2020':'#era-'+startYear
      chartLink.setAttribute('aria-label','View '+slide.period+' on the Dow chart')
      slide.node.hidden=false
      slide.nav.hidden=false
      section.append(slide.node)
      const items=inRange(entries,startYear,endYear)
      const hasNotes=items.some(item=>item.notes.length)
      const notes=add(slide.node,'details',null,'story-notes period-records')
      add(notes,'summary','All '+items.length+' events'+(hasNotes?' and original notes':''))
      if(hasNotes){
        const note=byId('range-note').cloneNode(true)
        note.removeAttribute('id')
        note.className='record-note'
        note.hidden=false
        const correction=note.querySelector('span')
        correction.removeAttribute('id')
        correction.hidden=!items.some(item=>item.notes.some(n=>n.corrected))
        notes.append(note)
      }
      add(notes,'ol',null,'record-list').replaceChildren(...items.map(row))
      section.append(slide.nav)
      const up=add(section,'a','Back to the chart ↑','range-return')
      up.href='#interactive-dow'
    }
    let lastRange = '', matches = []
    function expand(open) {
      if (open && !list.childElementCount) list.replaceChildren(...matches.map(row))
      body.hidden = !open
      strip.hidden = true
      toggle.setAttribute('aria-expanded',String(open))
      toggle.textContent = open ? 'Hide events' : 'Show events'
    }
    toggle.onclick = () => expand(body.hidden)
    for (const button of strip.querySelectorAll('[data-chapter]')) {
      button.onclick = () => {
        expand(true)
        const heading = byId(button.dataset.chapter)
        heading.tabIndex = -1
        heading.focus({preventScroll:true})
        heading.closest('.story-chapter').scrollIntoView({block:'start',behavior:motion()})
      }
    }
    return () => {
      const range = lo === hi ? String(lo) : lo + '–' + hi
      if (range === lastRange) return
      clearReturn()
      lastRange = range
      const all = lo === firstYear && hi === lastYear
      matches = inRange(entries,lo,hi)
      list.replaceChildren()
      panel.hidden = false
      byId('range-years').textContent = 'Market events, ' + range
      const count = matches.length === 1 ? '1 event' : matches.length + ' events'
      const hint = matches.some(item => sessionIndex(item) !== undefined)
        ? ' Select an underlined date to see it on the chart.' : ''
      byId('range-status').textContent = !matches.length
        ? 'No events in this article match ' + range + '. Try a wider year range.'
        : all ? count + ' in the article. Choose a period above to see its events here.'
        : count + ' in this period.' + hint
      const illustrated = setIllustration(range)
      panel.classList.remove('has-story')
      panel.hidden=illustrated
      byId('market-events-link').setAttribute('href',illustrated?'#decade':'#range-events')
      panel.classList.toggle('full-span',!illustrated)
      byId('range-status').hidden = illustrated
      records.textContent = 'All ' + count + (matches.some(item=>item.notes.length) ? ' and original notes' : '')
      setRecords(!illustrated)
      byId('range-correction').hidden = !matches.some(item => item.notes.some(note => note.corrected))
      toggle.hidden = !matches.length
      expand(false)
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
    byId('current-period').textContent = yearRange.textContent
    byId('current-period').parentElement.setAttribute('aria-label','Change chart period, '+yearRange.textContent)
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
    byId('hint').textContent = annual ? 'Select a bar or step through the years.' : 'Tap or hover to inspect. Use ← → to step by day.'
    if (yearOf(active) < lo || yearOf(active) > hi) active = ends.get(hi)
    if (annual) active = ends.get(yearOf(active))
    summary()
    draw()
  }

  function jump(i,target=root.querySelector('.explorer'),behavior='auto') {
    if (yearOf(i) < lo || yearOf(i) > hi) { lo = firstYear; hi = lastYear; log.checked = true }
    active = i
    refresh()
    chart.focus({preventScroll:true})
    target.scrollIntoView({block:'start',behavior})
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

  if (inFrame) {
    const params = new URLSearchParams(location.search)
    const view = params.get('view')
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
  } else {
    // Reuse the site's own mark, leaving the standalone embed self-contained.
    const logo = new Image(36,36)
    logo.alt = 'TradingNInvestment'
    logo.src = document.querySelector('link[rel="icon"]')?.href || '/favicon.svg'
    byId('figure-head').prepend(logo)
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
      }
    })
  }

  const decades = [...root.querySelectorAll('#story-nav [data-decade]')]
  for (const link of decades) link.hash = link.dataset.decade==='2011-2020' ? 'story-2011' : 'range-'+link.dataset.decade
  function openAnchor() {
    if (!inFrame && location.hash === '#all-stories') {
      if (lo!==firstYear || hi!==lastYear) {
        annual=false
        byId('presets').querySelector('[data-span="all"]').click()
      }
      requestAnimationFrame(()=>byId('all-stories').scrollIntoView({block:'start'}))
      return
    }
    if (!inFrame && location.hash === '#all-years') {
      annual = false
      byId('presets').querySelector('[data-span="all"]').click()
      requestAnimationFrame(()=>byId('interactive-dow').scrollIntoView({block:'start'}))
      return
    }
    const selection = /^#range-([0-9]{4})-([0-9]{4})$/.exec(location.hash)
    if (selection) {
      const [from,to]=selection.slice(1).map(Number)
      if(from<firstYear || from>to || to>lastYear || !ends.has(from) || !ends.has(to))return
      lo = from
      hi = to
      annual = false
      log.checked = hi-lo>=40
      active = ends.get(to)
      refresh()
      byId('interactive-dow').scrollIntoView({block:'start'})
      chart.focus({preventScroll:true})
      return
    }
    const slideMatch = /^#story-(?:method-)?(1920|1941|1961|1981|2001|2011|2021)$/.exec(location.hash)
    if (!inFrame && (slideMatch || location.hash === '#story-method')) {
      const first = slideMatch?.[1] || '2001'
      annual = false
      // 2011 also begins the shorter 2011–2015 archive range.
      const period = periodButtons.find(b=>first==='2011' ? b.dataset.period==='2011-2020' : b.dataset.period.startsWith(first+'-'))
      if (!period) return
      choosePeriod(period)

      const method = location.hash.startsWith('#story-method')
      const target = method ? byId(location.hash.slice(1)) : byId('period-'+first)
      if (method) target.open = true
      requestAnimationFrame(()=>target.scrollIntoView({block:'start'}))
      return
    }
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
  document.querySelectorAll('a[href^="#era-"],a[href^="#story-"],a[href="#all-years"],a[href="#all-stories"],a[data-decade]').forEach(link => link.onclick = () => {
    if (location.hash === link.hash) openAnchor()
  })
  window.addEventListener('hashchange', openAnchor)
  // A manual chart choice supersedes any previously followed article fragment.
  function rememberSelection() {
    const hash=lo===firstYear && hi===lastYear ? '' : '#range-'+lo+'-'+hi
    if(hash===location.hash) return
    try { history.replaceState(history.state,'',location.href.split('#')[0]+hash) }
    catch { /* Sandboxed previews can restrict changes to the URL. */ }
  }
  byId('interactive-dow').addEventListener('click',event=>{
    if(event.isTrusted && event.target.closest('[data-period],[data-span]'))rememberSelection()
  })
  for(const control of [start,end])control.addEventListener('change',rememberSelection)
  openAnchor()
  showEvents()
  refresh()
  new ResizeObserver(draw).observe(plot)
})()
