import { isAbsolute, join, relative, resolve, sep } from 'node:path'
import { defineConfig, loadEnv, normalizePath } from 'vite'
import { studioAssistMiddleware } from './studio-server/assist.mjs'
import { createStudioCaptcha } from './studio-server/captcha.mjs'
import { generationDevAccess, studioGenerationMiddleware } from './studio-server/generate-site.mjs'
import { studioListShopMiddleware } from './studio-server/list-shops.mjs'
import { studioLoginMiddleware } from './studio-server/login.mjs'
import { studioTrialMiddleware } from './studio-server/trials.mjs'

const dataDirectory = resolve(process.env.STUDIO_TRIAL_DATA_DIR || '.studio-data')
const dataPattern = `${normalizePath(dataDirectory).replace(/([*?\[\]{}()!+@])/g, '\\$1')}/**`
const privateQueries = ['view', 'project', 'page', 'trial', 'guide', 'shop', 'cloud']
const accountUpstream = process.env.STUDIO_ACCOUNT_UPSTREAM
const accountProxy = accountUpstream ? {
  '^/api/studio/(account|callback)(?:\\?|$)': { target: accountUpstream, changeOrigin: true },
  '^/api/studio/projects(?:[/?]|$)': { target: accountUpstream },
} : undefined

function containsPath(directory, candidate) {
  const path = relative(directory, candidate)
  return path === '' || (path !== '..' && !path.startsWith(`..${sep}`) && !isAbsolute(path))
}

function installStudioMiddleware(server) {
  const { publicDir, root, build: { outDir } } = server.config
  if ((publicDir && containsPath(publicDir, dataDirectory)) || containsPath(resolve(root, outDir), dataDirectory)) {
    throw new Error('STUDIO_TRIAL_DATA_DIR must be outside the public and build folders.')
  }
  server.middlewares.use((request, response, next) => {
    const target = request.url ?? '/'
    const queryStart = target.indexOf('?')
    const path = queryStart < 0 ? target : target.slice(0, queryStart)
    const query = new URLSearchParams(queryStart < 0 ? '' : target.slice(queryStart + 1))
    if (target.startsWith('/api/') || privateQueries.some(key => query.has(key))) {
      response.setHeader('X-Robots-Tag', 'noindex, nofollow')
    }
    if (!accountUpstream && request.method === 'GET' && path === '/api/studio/account') {
      response.writeHead(204, { 'Cache-Control': 'no-store' })
      response.end()
      return
    }
    if (!accountUpstream && (path === '/api/studio/projects' || path.startsWith('/api/studio/projects/'))) {
      response.writeHead(503, { 'Cache-Control': 'no-store', 'Content-Type': 'application/json; charset=utf-8' })
      response.end(JSON.stringify({ error: 'project_storage_unavailable', message: 'Хранилище проектов недоступно.' }))
      return
    }
    next()
  })
  const devOrigin = process.env.STUDIO_SITE_DEV_ORIGIN
  const env = loadEnv(server.config.mode, server.config.envDir, 'DDG_CAPTCHA_')
  const captcha = createStudioCaptcha({ siteKey: env.DDG_CAPTCHA_SITE_KEY, privateKey: env.DDG_CAPTCHA_PRIVATE_KEY })
  server.middlewares.use(studioLoginMiddleware({ account: accountUpstream, captcha, allowRequest: generationDevAccess(devOrigin), local: true }))
  server.middlewares.use(studioGenerationMiddleware({ devOrigin, captcha }))
  server.middlewares.use(studioListShopMiddleware(join(dataDirectory, 'list-shops')))
  server.middlewares.use(studioTrialMiddleware(dataDirectory))
  server.middlewares.use(studioAssistMiddleware({ devOrigin, captcha }))
}

export default defineConfig({
  server: {
    host: '127.0.0.1',
    proxy: accountProxy,
    fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/.studio-data/**', dataPattern] },
    watch: { ignored: [dataPattern] },
  },
  preview: { host: '127.0.0.1', proxy: accountProxy },
  plugins: [{
    name: 'devlarion-studio-api',
    configureServer: installStudioMiddleware,
    configurePreviewServer: installStudioMiddleware,
  }],
})
