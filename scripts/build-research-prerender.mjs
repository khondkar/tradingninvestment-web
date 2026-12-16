import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'vite'

// Both static generators use the same entry. Load the site's Vite config in
// both builds so the Nasdaq and Dow history plugins resolve their data.
export async function buildResearchPrerender(root, outDir) {
  await build({
    root,
    configFile: path.join(root, 'vite.config.ts'),
    build: {
      ssr: path.join(root, 'src', 'entry-prerender.tsx'),
      outDir,
      emptyOutDir: true,
      copyPublicDir: false,
    },
  })

  const entry = pathToFileURL(path.join(outDir, 'entry-prerender.js'))
  entry.searchParams.set('t', String(Date.now()))
  return import(entry.href)
}
