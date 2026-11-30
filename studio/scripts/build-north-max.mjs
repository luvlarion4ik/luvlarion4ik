import { copyFile, mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'
import { build } from 'vite'

const root = fileURLToPath(new URL('..', import.meta.url))
const directory = process.argv[2] ?? 'dist-north-max'
if (directory !== 'dist' && directory !== 'dist-north-max') throw new Error('Unsupported output directory')

const outDir = resolve(root, directory)
const publicDir = resolve(root, 'public')
await build({
  configFile: false,
  base: './',
  root: resolve(root, 'deploy/north-max'),
  publicDir,
  build: { outDir, emptyOutDir: true, copyPublicDir: false },
})
await mkdir(resolve(outDir, 'media'), { recursive: true })
const media = ['city', 'tomyam', 'bao', 'salad'].map(name => `media/${name}.webp`)
const assets = ['north-max.svg', ...media]
await Promise.all(assets.map(asset => copyFile(resolve(publicDir, asset), resolve(outDir, asset))))
