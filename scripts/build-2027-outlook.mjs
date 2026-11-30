import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'

const slug = 'sp-500-2027-bull-case'
const compiled = readFileSync('dist/index.html', 'utf8')
const source = readFileSync(slug + '/index.html', 'utf8')
const moduleTag = compiled.match(/<script\b[^>]*type="module"[^>]*src="[^"]+"[^>]*><\/script>/)?.[0]
if (!moduleTag) throw new Error('Missing compiled site entry point')
const dependencies = compiled.match(/<link\b[^>]*rel="(?:stylesheet|modulepreload)"[^>]*>/g) ?? []
const sourceEntry = '<script type="module" src="/src/main.tsx"></script>'
if (!source.includes(sourceEntry)) throw new Error('Missing source site entry point')
mkdirSync('dist/' + slug, { recursive: true })
writeFileSync('dist/' + slug + '/index.html', source.replace(sourceEntry, moduleTag).replace('</head>', dependencies.join('\n') + '\n</head>'))
