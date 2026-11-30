import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { createServer } from 'vite'

const root = fileURLToPath(new URL('..', import.meta.url))
const output = resolve(root, 'dist/index.html')
const placeholder = '<div id="root"></div>'
const html = await readFile(output, 'utf8')

if (!html.includes(placeholder)) throw new Error('Missing Studio prerender root in dist/index.html.')

const server = await createServer({
  root,
  configFile: false,
  mode: 'production',
  appType: 'custom',
  cacheDir: 'node_modules/.cache/studio-prerender',
  optimizeDeps: { noDiscovery: true, include: [] },
  server: { middlewareMode: true, watch: null, hmr: false },
})

try {
  const { default: App } = await server.ssrLoadModule('/src/App.tsx')
  const markup = renderToString(createElement(App))
  await writeFile(output, html.replace(placeholder, () => `<div id="root" data-prerendered="true">${markup}</div>`))
  console.log('Prerendered the public Studio homepage in dist/index.html.')
} finally {
  await server.close()
}
