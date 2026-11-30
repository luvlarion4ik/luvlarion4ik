// Studio's routes share this process with the cabinet but use their own loopback listener.
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { handleStudioProjects, isStudioProjectsPath } from './studio-projects.mjs';

const LOGIN_SECONDS = 10 * 60;
const CODE_MS = 60_000;
const SESSION_SECONDS = 12 * 3600;
const MAX_PENDING = 2000;
const MAX_SESSIONS = 10000;
const opaque = /^[A-Za-z0-9_-]{43}$/;
const token = () => randomBytes(32).toString('base64url');
const digest = value => createHash('sha256').update(value).digest('base64url');
/** Stable, non-reversible id that Studio uses to recognise a cabinet client. */
export const studioAccountId = clientId => digest('studio-account:' + clientId).slice(0, 32);
const headers = {
  'Cache-Control': 'no-store',
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
  'X-Robots-Tag': 'noindex, nofollow',
};

function returnPath(value) {
  // The current Studio entry points all use "/" with query and fragment routing.
  return value && value.length <= 2048 && /^\/(?:[?#]|$)/.test(value) && !/[\\\s\x00-\x1f\x7f]/.test(value)
    ? value
    : '/';
}

function cookieValue(req, name) {
  const prefix = name + '=';
  const part = (req.headers.cookie || '').split(';').map(item => item.trim()).find(item => item.startsWith(prefix));
  const value = part?.slice(prefix.length);
  return opaque.test(value || '') ? value : '';
}

export function createStudioAccount({ origin, cabinetUrl, dev, findClient, projectStore, clock = Date.now }) {
  const studio = new URL(origin);
  const allowedProtocol = studio.protocol === 'https:' || (dev && studio.protocol === 'http:');
  if (studio.origin !== origin || !allowedProtocol || studio.hostname === cabinetUrl.hostname) {
    throw new Error('PORTAL_STUDIO_ORIGIN must use a separate host and HTTPS (HTTP is allowed in development). Omit the trailing slash.');
  }
  const pending = new Map();
  const sessions = new Map();
  const prefix = dev ? '' : '__Host-';
  const verifierName = prefix + 'dl_studio_verifier';
  const pendingName = prefix + 'dl_studio_pending';
  const sessionName = prefix + 'dl_studio';
  const loginUrl = new URL('/api/studio/login', studio);
  const supportUrl = new URL('#t=chat', cabinetUrl).href;

  function cookie(name, value, maxAge) {
    return `${name}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${dev ? '' : '; Secure'}`;
  }

  function reply(res, status, payload, extra = {}) {
    res.writeHead(status, { ...headers, 'Content-Type': 'application/json; charset=utf-8', ...extra });
    res.end(JSON.stringify(payload));
  }

  function redirect(res, destination, setCookie) {
    res.writeHead(303, { ...headers, Location: destination.href, ...(setCookie && { 'Set-Cookie': setCookie }) });
    res.end();
  }

  function prune() {
    const now = clock();
    for (const [challenge, entry] of pending) {
      if ((entry.codeExpires || entry.expires) <= now) pending.delete(challenge);
    }
    for (const [key, entry] of sessions) {
      if (entry.expires <= now) sessions.delete(key);
    }
  }

  function pendingEntry(challenge) {
    const entry = pending.get(challenge);
    if (!entry || (entry.codeExpires || entry.expires) <= clock()) return null;
    return entry;
  }

  function continuation(req) {
    const challenge = cookieValue(req, pendingName);
    const entry = pendingEntry(challenge);
    return entry && !entry.code ? challenge : '';
  }

  function authorize(res, challenge, me) {
    const entry = pendingEntry(challenge);
    const clearPending = cookie(pendingName, '', 0);
    if (!entry || entry.code || me?.session.via === 'admin') return redirect(res, cabinetUrl, clearPending);
    if (!me) return redirect(res, cabinetUrl, cookie(pendingName, challenge, LOGIN_SECONDS));

    const code = token();
    entry.code = digest(code);
    entry.codeExpires = Math.min(entry.expires, clock() + CODE_MS);
    entry.portalToken = me.token;
    const callback = new URL('/api/studio/callback', studio);
    callback.searchParams.set('code', code);
    return redirect(res, callback, clearPending);
  }

  function currentClient(key) {
    const entry = sessions.get(key);
    const me = entry && entry.expires > clock() ? findClient(entry.portalToken) : null;
    if (me && me.session.via !== 'admin') return me;
    sessions.delete(key);
    return null;
  }

  async function studioHandler(req, res) {
    const url = new URL(req.url, studio);
    if (projectStore && isStudioProjectsPath(url.pathname)) {
      const key = cookieValue(req, sessionName);
      return handleStudioProjects({ req, res, path: url.pathname, site: studio, currentClient: () => currentClient(key), store: projectStore, reply });
    }
    if (req.method !== 'GET') return reply(res, 405, { error: 'method_not_allowed' }, { Allow: 'GET' });

    if (url.pathname === '/api/studio/account') {
      const key = cookieValue(req, sessionName);
      const me = currentClient(key);
      if (!me) return reply(res, 200, { authenticated: false }, key ? { 'Set-Cookie': cookie(sessionName, '', 0) } : {});
      const displayName = typeof me.client.name === 'string' ? me.client.name.trim().slice(0, 80) : '';
      return reply(res, 200, { authenticated: true, accountId: studioAccountId(me.client.id), ...(displayName && { displayName }), supportUrl });
    }

    if (url.pathname === loginUrl.pathname) {
      if (pending.size >= MAX_PENDING) prune();
      if (pending.size >= MAX_PENDING) return reply(res, 503, { error: 'studio_login_unavailable' });
      const verifier = token();
      const challenge = digest(verifier);
      pending.set(challenge, { expires: clock() + LOGIN_SECONDS * 1000, returnTo: returnPath(url.searchParams.get('return')) });
      const target = new URL('studio/authorize', cabinetUrl);
      target.searchParams.set('challenge', challenge);
      return redirect(res, target, cookie(verifierName, verifier, LOGIN_SECONDS));
    }

    if (url.pathname === '/api/studio/callback') {
      const verifier = cookieValue(req, verifierName);
      const challenge = verifier && digest(verifier);
      const code = url.searchParams.get('code') || '';
      const entry = pendingEntry(challenge);
      if (!entry?.code || !opaque.test(code) || !timingSafeEqual(Buffer.from(digest(code)), Buffer.from(entry.code))) {
        res.writeHead(400, { ...headers, 'Content-Type': 'text/html; charset=utf-8', 'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'" });
        return res.end('<!doctype html><html lang="ru"><meta charset="utf-8"><title>Вход в DevLarion Studio</title><p>Ссылка для входа недействительна или истекла.</p><a href="/api/studio/login">Войти в DevLarion Studio</a></html>');
      }
      pending.delete(challenge);
      const me = findClient(entry.portalToken);
      const clearVerifier = cookie(verifierName, '', 0);
      if (!me || me.session.via === 'admin') return redirect(res, studio, clearVerifier);
      if (sessions.size >= MAX_SESSIONS) prune();
      sessions.delete(cookieValue(req, sessionName));
      if (sessions.size >= MAX_SESSIONS) return reply(res, 503, { error: 'studio_login_unavailable' }, { 'Set-Cookie': clearVerifier });

      const session = token();
      const lifetime = Math.min(SESSION_SECONDS, Math.floor((me.session.expires - clock()) / 1000));
      if (lifetime <= 0) return redirect(res, studio, clearVerifier);
      sessions.set(session, { portalToken: me.token, expires: clock() + lifetime * 1000 });
      return redirect(res, new URL(entry.returnTo, studio), [clearVerifier, cookie(sessionName, session, lifetime)]);
    }

    return reply(res, 404, { error: 'not_found' });
  }

  return { authorize, continuation, loginUrl, prune, studioHandler };
}
