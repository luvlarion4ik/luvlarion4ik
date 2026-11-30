import { useEffect, useState } from 'react'

export const cabinetUrl = 'https://devlarion.ru/account/'
export const developerContactUrl = 'https://t.me/LuvLarion4ik'

type Account = { authenticated: false } | { authenticated: true; displayName?: string; supportUrl?: string }

function supportLink(value: unknown) {
  if (typeof value !== 'string') return undefined
  try {
    const url = new URL(value)
    const loopback = (host: string) => ['localhost', '127.0.0.1', '[::1]'].includes(host)
    const local = url.protocol === 'http:' && loopback(url.hostname) && loopback(window.location.hostname)
    if ((url.origin === 'https://devlarion.ru' || local) && !url.username && !url.password && url.pathname === '/account/' && !url.search && url.hash === '#t=chat') return url.href
  } catch { /* An invalid or unrelated link is ignored. */ }
}

export function useStudioAccount() {
  const [account, setAccount] = useState<Account | null>(null)

  useEffect(() => {
    let controller: AbortController | undefined
    async function checkAccount() {
      controller?.abort()
      controller = new AbortController()
      const { signal } = controller
      try {
        const response = await fetch('/api/studio/account', { cache: 'no-store', signal })
        const value = response.ok && response.headers.get('content-type')?.includes('application/json') ? await response.json() : null
        if (signal.aborted) return
        if (value?.authenticated === true) {
          setAccount({ authenticated: true, displayName: typeof value.displayName === 'string' ? value.displayName.trim().slice(0, 80) : undefined, supportUrl: supportLink(value.supportUrl) })
        } else if (value?.authenticated === false) {
          setAccount({ authenticated: false })
        } else {
          setAccount(null)
        }
      } catch {
        if (!signal.aborted) setAccount(null)
      }
    }
    function restoreAccount(event: PageTransitionEvent) {
      if (event.persisted) void checkAccount()
    }
    void checkAccount()
    window.addEventListener('pageshow', restoreAccount)
    window.addEventListener('focus', checkAccount)
    return () => {
      controller?.abort()
      window.removeEventListener('pageshow', restoreAccount)
      window.removeEventListener('focus', checkAccount)
    }
  }, [])

  const returnTo = typeof window === 'undefined' ? '/' : `${window.location.pathname}${window.location.search}${window.location.hash}`
  const verifiedCabinet = account?.authenticated && account.supportUrl ? new URL('/account/', account.supportUrl).href : cabinetUrl
  const loginHref = `/api/studio/login?${new URLSearchParams({ return: returnTo })}`
  return {
    authenticated: account?.authenticated,
    loginHref,
    projectsHref: `${verifiedCabinet}#studio-projects`,
    displayName: account?.authenticated ? account.displayName : undefined,
    supportUrl: account?.authenticated ? account.supportUrl : undefined,
    href: account?.authenticated === true ? verifiedCabinet : loginHref,
    label: account?.authenticated === false ? 'Войти через DevLarion' : 'Личный кабинет',
  }
}
