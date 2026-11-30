import { useCallback, useEffect, useRef, useState } from 'react'
import type { StudioProject } from './project'
import type { StudioProduct, StudioSession } from './workflow'
import { studioUuid } from './studioUuid'

export type StudioTab = 'page' | 'style' | 'promo'
export type Trial = { id: string; expiresAt: string; leadEnabled?: boolean }
export type TrialLinks = { site: Trial | null; mini: Trial | null }
export type CloudDraft = {
  project: StudioProject
  session: StudioSession
  product: StudioProduct
  tab: StudioTab
  trials?: TrialLinks
  reviewing?: boolean
}
export type CloudProject = { id: string; version: number; updatedAt: string; draft: CloudDraft }

export const studioProjectId = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
const endpoint = '/api/studio/projects'
const saveDelay = 450

type SaveState = { kind: 'local' | 'saved' | 'pending' | 'saving' | 'creating' }
  | { kind: 'error'; message: string }
  | { kind: 'conflict'; current: CloudProject }

export class CloudProjectError extends Error {
  constructor(readonly status: number, message: string, readonly current?: CloudProject) {
    super(message)
  }
}

function asProject(value: unknown): CloudProject | undefined {
  const record = value as Partial<CloudProject> | null
  if (!record || typeof record.id !== 'string' || !studioProjectId.test(record.id) || !Number.isSafeInteger(record.version)
    || typeof record.updatedAt !== 'string' || !record.draft?.project || !record.draft?.session) return undefined
  return record as CloudProject
}

export async function requestCloudProject(path = '', init?: RequestInit): Promise<CloudProject> {
  const response = await fetch(endpoint + path, { ...init, cache: 'no-store' })
  const data = await response.json().catch(() => null)
  if (!response.ok) {
    throw new CloudProjectError(response.status, typeof data?.message === 'string' ? data.message : 'Не удалось связаться с кабинетом.', asProject(data?.current))
  }
  const project = asProject(data)
  if (!project) throw new CloudProjectError(502, 'Кабинет вернул неполные данные проекта.')
  return project
}

export function useStudioProjectSync(initial: CloudProject | null) {
  const confirmed = useRef(initial)
  const [projectId, setProjectId] = useState(initial?.id ?? null)
  const pending = useRef<CloudDraft | null>(null)
  const creating = useRef<{ id: string; draft: CloudDraft } | null>(null)
  const [status, setStatus] = useState<SaveState>(initial ? { kind: 'saved' } : { kind: 'local' })
  const conflict = useRef<CloudProject | null>(null)
  const inFlight = useRef(false)
  const mounted = useRef(false)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  const flush = useCallback(async (): Promise<void> => {
    clearTimeout(timer.current)
    if (conflict.current || inFlight.current || (!creating.current && (!confirmed.current || !pending.current))) return
    const create = creating.current
    const snapshot = create?.draft ?? pending.current
    const target = create ? { path: '', method: 'POST', args: { id: create.id } }
      : confirmed.current && { path: `/${confirmed.current.id}`, method: 'PUT', args: { version: confirmed.current.version } }
    if (!target || !snapshot) return
    const request = { ...target.args, draft: snapshot }
    const body = JSON.stringify(request)
    inFlight.current = true
    setStatus({ kind: create ? 'creating' : 'saving' })
    let sendNext = false
    try {
      const record = await requestCloudProject(target.path, {
        method: target.method,
        headers: { 'Content-Type': 'application/json' },
        body,
        keepalive: new Blob([body]).size <= 50 * 1024,
      })
      if (!mounted.current) return
      confirmed.current = record
      if (create) {
        creating.current = null
        setProjectId(record.id)
        window.history.replaceState(null, '', `/?view=editor&cloud=${record.id}`)
      }
      if (create && JSON.stringify(record.draft) !== JSON.stringify(snapshot)) {
        conflict.current = record
        setStatus({ kind: 'conflict', current: record })
        return
      }
      if (pending.current === snapshot) pending.current = null
      sendNext = Boolean(pending.current)
      setStatus({ kind: sendNext ? 'pending' : 'saved' })
    } catch (error) {
      if (!mounted.current) return
      if (error instanceof CloudProjectError && error.status === 409 && error.current) {
        if (!create && JSON.stringify(error.current.draft) === JSON.stringify(snapshot)) {
          confirmed.current = error.current
          if (pending.current === snapshot) pending.current = null
          sendNext = Boolean(pending.current)
          setStatus({ kind: sendNext ? 'pending' : 'saved' })
        } else {
          conflict.current = error.current
          setStatus({ kind: 'conflict', current: error.current })
        }
      } else {
        setStatus({ kind: 'error', message: error instanceof CloudProjectError ? error.message : 'Связь прервалась. Правки остались в этой вкладке.' })
      }
    } finally {
      inFlight.current = false
      if (sendNext && mounted.current) timer.current = setTimeout(() => { void flush() }, saveDelay)
    }
  }, [])

  useEffect(() => {
    mounted.current = true
    function confirmLeave(event: BeforeUnloadEvent) {
      if (!pending.current && !creating.current) return
      event.preventDefault()
      event.returnValue = ''
    }
    function flushOnHide() {
      if (document.visibilityState === 'hidden') void flush()
    }
    window.addEventListener('beforeunload', confirmLeave)
    window.addEventListener('online', flush)
    document.addEventListener('visibilitychange', flushOnHide)
    return () => {
      mounted.current = false
      clearTimeout(timer.current)
      window.removeEventListener('beforeunload', confirmLeave)
      window.removeEventListener('online', flush)
      document.removeEventListener('visibilitychange', flushOnHide)
    }
  }, [flush])

  function queue(draft: CloudDraft) {
    if (!confirmed.current && !creating.current) return
    pending.current = draft
    if (conflict.current || inFlight.current) return
    setStatus({ kind: 'pending' })
    clearTimeout(timer.current)
    timer.current = setTimeout(() => { void flush() }, saveDelay)
  }

  const create = useCallback((draft: CloudDraft) => {
    if (inFlight.current) return
    conflict.current = null
    if (!creating.current) {
      const url = new URL(window.location.href)
      const previous = url.searchParams.get('save')
      const id = !confirmed.current && previous && studioProjectId.test(previous) ? previous : studioUuid()
      creating.current = { id, draft }
      if (!confirmed.current) {
        url.searchParams.set('save', id)
        window.history.replaceState(null, '', url.pathname + url.search + url.hash)
      }
    }
    pending.current = draft
    void flush()
  }, [flush])

  function useLatest(): CloudDraft | undefined {
    const latest = conflict.current
    if (!latest || !window.confirm('Открыть более свежую версию из кабинета? Несохранённые правки в этой вкладке будут сброшены.')) return
    conflict.current = null
    pending.current = null
    confirmed.current = latest
    setStatus({ kind: 'saved' })
    return latest.draft
  }

  return { projectId, status, create, queue, flush, useLatest }
}
