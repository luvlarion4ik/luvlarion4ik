import { lazy, Suspense, useState } from 'react'
import StudioHome from './studio/StudioHome'
import { StudioCaptchaProvider } from './studio/StudioCaptcha'

const ListStorefront = lazy(() => import('./studio/ListStorefront'))
const ListCabinet = lazy(() => import('./studio/ListCabinet'))
const StudioEditor = lazy(() => import('./studio/StudioEditor'))
const StudioTrial = lazy(() => import('./studio/StudioTrial'))
const LegacyEditor = lazy(() => import('./LegacyEditor'))
const StudioLogin = lazy(() => import('./studio/StudioLogin'))
const AppBuilder = lazy(() => import('./studio/AppBuilder'))

export default function App() {
  const [params] = useState(() => new URLSearchParams(typeof window === 'undefined' ? '' : window.location.search))
  const shopId = params.get('shop')
  const trialId = params.get('trial')
  let page
  if (shopId !== null) page = <ListStorefront id={shopId} />
  else if (params.get('view') === 'login') page = <StudioLogin returnTo={params.get('return') ?? '/'} />
  else if (params.get('view') === 'apps') page = <AppBuilder />
  else if (params.get('view') === 'list-cabinet') page = <ListCabinet />
  else if (trialId) page = <StudioTrial id={trialId} />
  else if (params.get('view') === 'editor' && !params.has('project')) page = <StudioEditor />
  else if (params.has('project') || params.has('view') || params.has('page')) page = <LegacyEditor params={params} />
  else page = <StudioHome />

  return <StudioCaptchaProvider><Suspense fallback={<p className="ds-route-loading" role="status">Открываем студию…</p>}>{page}</Suspense></StudioCaptchaProvider>
}
