import { useCallback, useEffect, useState } from 'react'
import { CircleAlert, RefreshCw } from 'lucide-react'
import './trial-leads-panel.css'

type Lead = { id: string; name: string; contact: string; message: string; createdAt: string }
type Result = { status: 'loading' | 'ready' | 'error'; leads: Lead[]; message?: string }

const dateFormat = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'medium', timeStyle: 'short' })

export default function TrialLeadsPanel({ trialId }: { trialId: string }) {
  const [result, setResult] = useState<Result>({ status: 'loading', leads: [] })
  const [refreshKey, setRefreshKey] = useState(0)
  const refresh = useCallback(() => setRefreshKey(value => value + 1), [])

  useEffect(() => {
    const controller = new AbortController()
    let active = true
    async function load() {
      setResult(previous => ({ ...previous, status: 'loading', message: undefined }))
      try {
        const response = await fetch(`/api/studio/trials/${encodeURIComponent(trialId)}/leads`, { signal: controller.signal, cache: 'no-store' })
        const body = await response.json().catch(() => ({}))
        if (!response.ok) throw new Error(response.status === 403 ? 'Откройте кабинет в том же браузере, где создавали пробную ссылку.' : body.error || 'Не удалось загрузить заявки.')
        if (active) setResult({ status: 'ready', leads: Array.isArray(body.leads) ? body.leads : [] })
      } catch (error) {
        if (!active || controller.signal.aborted) return
        setResult(previous => ({ ...previous, status: 'error', message: error instanceof Error ? error.message : 'Проверьте соединение и попробуйте снова.' }))
      }
    }
    void load()
    return () => { active = false; controller.abort() }
  }, [trialId, refreshKey])

  return (
    <section className="sx-trial-leads" aria-labelledby="sx-trial-leads-title">
      <header><div><p>Входящие с пробного сайта</p><h2 id="sx-trial-leads-title">Заявки <span>{result.leads.length}</span></h2></div><button type="button" onClick={refresh} aria-label="Обновить заявки" disabled={result.status === 'loading'}><RefreshCw size={16} /> Обновить</button></header>
      {result.status === 'loading' && <p role="status">Загружаем заявки…</p>}
      {result.status === 'error' && <div className="sx-trial-leads-error" role="alert"><CircleAlert size={18} /><p>{result.message}</p><button type="button" onClick={refresh}>Повторить</button></div>}
      {result.status === 'ready' && result.leads.length === 0 && <p>Пока заявок нет. Отправьте пробную заявку со страницы сайта, чтобы проверить путь целиком.</p>}
      {result.status === 'ready' && result.leads.length > 0 && <ul>{result.leads.map(lead => <li key={lead.id}><div><strong>{lead.name}</strong><time dateTime={lead.createdAt}>{dateFormat.format(new Date(lead.createdAt))}</time></div><a href={lead.contact.startsWith('@') ? `https://t.me/${lead.contact.slice(1)}` : `tel:${lead.contact}`}>{lead.contact}</a>{lead.message && <p>{lead.message}</p>}</li>)}</ul>}
    </section>
  )
}
