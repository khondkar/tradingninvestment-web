// Keep the iframe small. This helper is loaded only on the parent article.
window.setupDowSharing = function setupDowSharing(views) {
  'use strict'
  const byId = id => document.getElementById(id)
  const permalink = 'https://tradingninvestment.com/100-years-dow-jones-industrial-average-djia-events-history-chart/'
  const dialog = byId('embed-dialog')
  const code = byId('embed-code')
  const status = byId('copy-status')
  const visit = 'TradingNInvestment'
  const icon = {
    download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>',
    embed:'<path d="m7 6-6 6 6 6m10-12 6 6-6 6M14 3l-4 18"/>'
  }
  function button(kind, text) {
    const b = document.createElement('button')
    b.type = 'button'
    b.className = kind
    b.innerHTML = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + icon[kind] + '</svg>'
    b.append(text)
    return b
  }
  function showEmbed(item) {
    let snippet
    if (item.image) {
      const a = document.createElement('a')
      a.href = permalink + item.fragment
      a.target = '_blank'
      a.rel = 'noopener'
      const img = new Image()
      img.src = item.source
      img.alt = item.title
      img.style.cssText = 'display:block;max-width:100%;height:auto'
      a.append(img,'Source: '+visit)
      snippet = a.outerHTML
    } else {
      const frame = document.createElement('iframe')
      const url = new URL('embed/chart.html',permalink)
      url.search = new URLSearchParams(item.params)
      frame.src = url.href
      frame.title = item.title + ' • ' + visit
      frame.loading = 'lazy'
      frame.style.cssText = 'width:100%;border:0;display:block'
      frame.height = item.params.view === 'pullback' ? '620' : '860'
      frame.style.height = item.params.view === 'pullback' ? 'clamp(505px, 690px - 18vw, 630px)' : 'clamp(780px, 918px - 15vw, 875px)'
      snippet = frame.outerHTML
    }
    byId('embed-description').textContent = item.title
    code.value = snippet
    status.textContent = ''
    dialog.showModal()
  }
  code.addEventListener('focus', () => code.select())
  byId('copy-code').onclick = async () => {
    try {
      await navigator.clipboard.writeText(code.value)
      status.textContent = 'Code copied'
    } catch {
      code.focus()
      code.select()
      status.textContent = 'Code selected. Use Copy on your device.'
    }
  }
  dialog.onclick = e => {
    if (e.target === dialog) dialog.close()
  }

  function download(href, filename) {
    const link = document.createElement('a')
    link.href = href
    link.download = filename
    document.body.append(link)
    link.click()
    link.remove()
  }

  // Copy computed SVG styles. The serialized graphic is self-contained and
  // needs no external fonts, foreignObject elements or image services.
  function snapshot(item) {
    const {box,svg,draw} = item
    box.classList.add('png-layout')
    try {
      draw()
      const graphic = svg.cloneNode(true)
      graphic.setAttribute('width', svg.clientWidth)
      graphic.setAttribute('height', svg.clientHeight)
      const originals = svg.querySelectorAll('*')
      const props = ['fill','fill-opacity','stroke','stroke-opacity','stroke-width','stroke-linecap',
        'stroke-linejoin','stroke-dasharray','opacity','paint-order','font-size','font-weight','letter-spacing']
      graphic.querySelectorAll('*').forEach((node, i) => {
        const css = getComputedStyle(originals[i])
        for (const prop of props) node.style.setProperty(prop,css.getPropertyValue(prop))
        node.style.fontFamily = 'Arial, sans-serif'
      })
      const labels = [...box.querySelectorAll('#markers button')].map(b => ({
        x:b.offsetLeft, y:b.offsetTop, title:b.firstChild.textContent, value:b.lastChild.textContent,
        color:getComputedStyle(b).color
      }))
      const xml = new XMLSerializer().serializeToString(graphic)
      return {xml, labels, height:svg.clientHeight}
    } finally {
      box.classList.remove('png-layout')
      draw()
    }
  }
  async function makePng(item) {
    const {xml,labels,height} = snapshot(item)
    const img = new Image()
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(xml)
    await img.decode()
    const canvas = document.createElement('canvas')
    canvas.width = 2400
    canvas.height = 2 * (height + 222)
    const ctx = canvas.getContext('2d')
    ctx.scale(2,2)
    const ink = '#132f54'
    ctx.fillStyle = 'white'
    ctx.fillRect(0,0,1200,height+222)
    function write(text, x, y, size, weight, color=ink, align='left', halo=false) {
      ctx.font = weight + ' ' + size + 'px Arial, sans-serif'
      ctx.textAlign = align
      ctx.textBaseline = 'middle'
      if (halo) {
        ctx.lineJoin = 'round'
        ctx.lineWidth = 3
        ctx.strokeStyle = '#ffffffbf'
        ctx.strokeText(text,x,y)
      }
      ctx.fillStyle = color
      ctx.fillText(text,x,y)
    }
    write(visit,40,32,19,700,'#1453a6')
    write('tradingninvestment.com',1160,32,16,500,'#4a607e','right')
    write(item.title,40,76,31,700)
    const {view,shade,log} = item.params
    if (view === 'level' && shade) {
      let x = 42
      for (const key of byId('phase-key').children) {
        if (key.hidden) continue
        const title = key.textContent
        const fill = getComputedStyle(key).getPropertyValue('--swatch').trim()
        ctx.fillStyle = fill
        ctx.fillRect(x,108,16,16)
        write(title,x+22,116,16,600)
        x+=156
      }
    }
    const legend = view==='annual' ? 'Price returns through ' + item.through + ' • Dividends excluded' :
      view==='pullback' ? 'Daily closes through ' + item.through + ' • Dashed line marks a 10% decline' :
      'Daily closes through ' + item.through + ' • ' + (log ? 'Log scale' : 'Linear scale')
    write(legend,1160,116,16,500,'#475e7d','right')
    ctx.drawImage(img,40,136)
    for (const l of labels) {
      write(l.title,40+l.x,126+l.y,16,700,l.color,'center',true)
      write(l.value,40+l.x,146+l.y,14,600,l.color,'center',true)
    }
    ctx.fillStyle = '#eff5fb'
    ctx.fillRect(40,height+150,1120,50)
    write(item.detail,600,height+175,18,600,ink,'center')
    const file = await new Promise(resolve => canvas.toBlob(resolve,'image/png'))
    if (!file) throw Error('PNG export failed')
    const url = URL.createObjectURL(file)
    download(url,item.filename+'.png')
    setTimeout(()=>URL.revokeObjectURL(url),60000)
  }
  function actions(host, getItem, format='PNG') {
    const save = button('download','Download '+format)
    const embed = button('embed','Embed')
    const message = byId('download-status')
    const title = host.id === 'history-actions' ? 'Dow Jones history' : host.id === 'decline-actions' ? 'Dow Jones pullback' : getItem().title
    host.setAttribute('role','group')
    host.setAttribute('aria-label',title+' sharing options')
    save.onclick = async () => {
      save.disabled = true
      message.hidden = true
      try {
        const item = getItem()
        if (item.image) download(item.image.src, item.filename)
        else await makePng(item)
      } catch {
        message.hidden = false
        message.textContent = 'Could not create the image. Open this chart in a browser and try again.'
      } finally {
        save.disabled = false
      }
    }
    embed.onclick = () => showEmbed(getItem())
    host.append(save,embed)
  }

  actions(byId('history-actions'),views.history)
  actions(byId('decline-actions'),views.pullback)
  document.querySelectorAll('#artwork img, #original-research img').forEach(image => {
    const host = document.createElement('div')
    host.className = 'chart-actions archived-actions'
    const source = new URL(image.dataset.source || image.getAttribute('src'),permalink)
    const filename = source.pathname.split('/').pop()
    const format = filename.split('.').pop().toUpperCase()
    const fragment = '#' + (image.dataset.chartAnchor || image.closest('[id]')?.id || 'original-research')
    const parent = image.closest('figure') || image.closest('p') || image.closest('a') || image
    parent.after(host)
    actions(host,()=>({image,title:image.alt,source:source.href,filename,fragment}),format)
  })
}
