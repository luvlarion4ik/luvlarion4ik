import { ArrowLeft, Asterisk, Clock3 } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { StudioProject } from './project'
import StudioProjectPreview from './StudioProjectPreview'
import './studio-editor.css'

type TrialResponse = { id: string; expiresAt: string; project: StudioProject; product?: 'site' | 'mini'; leadEnabled?: boolean }
type TrialPage = { status: 'loading' } | { status: 'ready'; trial: TrialResponse } | { status: 'expired' | 'missing' | 'error' }

const formatMoscowTime = new Intl.DateTimeFormat('ru-RU', {
  dateStyle: 'long',
  timeStyle: 'short',
  timeZone: 'Europe/Moscow',
})

export function formatTrialExpiry(value: string) {
  return `${formatMoscowTime.format(new Date(value))} мск`
}

const notice = {
  missing: { title: 'Пробный сайт не найден', detail: 'Проверьте ссылку или попросите автора проекта прислать новую.' },
  expired: { title: 'Пробный период закончился', detail: 'Автор проекта может создать новую ссылку в редакторе.' },
  error: { title: 'Не удалось открыть пробный сайт', detail: 'Обновите страницу или проверьте, доступен ли сервер студии.' },
}

export default function StudioTrial({ id }: { id: string }) {
  const [page, setPage] = useState<TrialPage>({ status: 'loading' })
  const deadline = page.status === 'ready' ? page.trial.expiresAt : null
  const label = page.status === 'ready' && page.trial.product === 'mini' ? 'Пробный Mini App' : 'Пробный сайт'

  useEffect(() => {
    const controller = new AbortController()
    async function getTrial() {
      setPage({ status: 'loading' })
      try {
        const response = await fetch(`/api/studio/trials/${encodeURIComponent(id)}`, { signal: controller.signal })
        if (response.status === 404 || response.status === 410) {
          setPage({ status: response.status === 404 ? 'missing' : 'expired' })
          return
        }
        if (!response.ok) throw new Error('Trial response failed')
        const trial = await response.json() as TrialResponse
        if (!trial.project?.name || !Number.isFinite(Date.parse(trial.expiresAt))) throw new Error('Trial response is invalid')
        if (!controller.signal.aborted) setPage(Date.parse(trial.expiresAt) <= Date.now() ? { status: 'expired' } : { status: 'ready', trial })
      } catch {
        if (!controller.signal.aborted) setPage({ status: 'error' })
      }
    }
    void getTrial()
    return () => controller.abort()
  }, [id])

  useEffect(() => {
    if (!deadline) return
    const timeout = window.setTimeout(() => setPage({ status: 'expired' }), Math.max(0, Date.parse(deadline) - Date.now()))
    return () => window.clearTimeout(timeout)
  }, [deadline])

  useEffect(() => {
    document.title = page.status === 'ready' ? `${page.trial.project.name} · ${label}` : 'Пробный проект · DevLarion Studio'
  }, [page, label])

  return (
    <main className="sx-trial" data-product={page.status === 'ready' ? page.trial.product : undefined}>
      <header className="sx-trial-top">
        <a className="sx-editor-brand" href="/"><span className="sx-symbol"><Asterisk size={23} /></span> DevLarion Studio</a>
        <p><Clock3 size={16} /> {deadline ? `${label} до ${formatTrialExpiry(deadline)}` : 'Пробный проект'}</p>
      </header>
      {page.status === 'loading' && <div className="sx-trial-notice" role="status">Открываем пробную версию…</div>}
      {page.status === 'ready' && <div className="sx-trial-site"><StudioProjectPreview project={page.trial.project} product={page.trial.product} mode={page.trial.leadEnabled ? 'live' : 'demo'} trialId={page.trial.id} /></div>}
      {page.status !== 'loading' && page.status !== 'ready' && (
        <section className="sx-trial-notice">
          <span className="sx-symbol"><Clock3 size={24} /></span>
          <h1>{notice[page.status].title}</h1>
          <p>{notice[page.status].detail}</p>
          <a className="sx-button sx-button-quiet" href="/"><ArrowLeft size={17} /> В студию</a>
        </section>
      )}
    </main>
  )
}
