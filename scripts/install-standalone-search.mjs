import fs from 'node:fs'
import path from 'node:path'

import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { createServer } from 'vite'

const vite = await createServer({
  appType: 'custom', logLevel: 'error',
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
})
let Navigation
try {
  Navigation = (await vite.ssrLoadModule('/src/components/PublicNavigation.tsx')).default
} finally {
  await vite.close()
}

const root = 'dist'
const manifest = JSON.parse(fs.readFileSync(path.join(root,'.vite/manifest.json'),'utf8'))
const entry = manifest['src/site-search-entry.tsx']
// Vite can move the styles into a shared HomeSearch chunk.
const seen = new Set()
function stylesFor(chunk) {
  if (!chunk || seen.has(chunk)) return []
  seen.add(chunk)
  return [...(chunk.imports ?? []).flatMap(id => stylesFor(manifest[id])), ...(chunk.css ?? [])]
}
const styles = [...new Set(stylesFor(entry))].map(file => '<link rel="stylesheet" href="/'+file+'">').join('')
const script = '<script type="module" src="/'+entry.file+'"></script>'
// Include standalone and prerendered pages, independently of their hydration strategy.
function visit(dir) {
  for (const file of fs.readdirSync(dir,{withFileTypes:true})) {
    const target = path.join(dir,file.name)
    if (file.isDirectory()) {
      if (file.name !== 'embed') visit(target)
      continue
    }
    if (file.name !== 'index.html') continue
    const html = fs.readFileSync(target,'utf8')
    // The homepage opens this same search component from its masthead.
    if (html.includes(script) || html.includes('class="tni-redesign"')) continue
    const pathname = '/' + path.relative(root,dir).split(path.sep).join('/') + '/'
    const markup = renderToString(createElement(Navigation, { pathname }))
    fs.writeFileSync(target,html.replace('</head>',styles+script+'</head>')
      .replace(/<body[^>]*>/i, tag => tag+'<div id="tni-public-nav">'+markup+'</div>'))
  }
}
visit(root)
