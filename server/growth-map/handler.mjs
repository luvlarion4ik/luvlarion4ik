// Growth Map AI endpoint. Platform-neutral: a Web-standard Request in, a Response out.
// server.mjs runs it on plain Node 22, worker.mjs on Cloudflare Workers.
import { catalog } from './data.mjs';
import { analyzeSystem, parseSystem, guidedChecks } from './prompts.mjs';
import { cleanAnalyze, cleanParse, extractJson } from './validate.mjs';
import { CaptchaError } from './captcha.mjs';

const BODY_LIMIT = 20000;
const LIMITS = { '/analyze': 6, '/parse': 20 }; // per IP per hour
const CAPTCHA_WINDOW = 60000;
const CAPTCHA_PER_IP = 12;
const CAPTCHA_TOTAL = 120;

export function createHandler({ now = () => Date.now(), fetchImpl = (...args) => fetch(...args), log = line => console.log(line), captchaForHost } = {}) {
  const buckets = new Map();
  let day = { stamp: '', count: 0 };
  let captchaWindow = { start: -1, hits: 0, byIp: new Map() };

  const origins = env => String(env.ALLOWED_ORIGINS || '').split(',').map(item => item.trim().replace(/\/+$/, '')).filter(Boolean);
  const cors = (env, origin, captcha) => origin && origins(env).includes(origin) ? {
    'access-control-allow-origin': origin, 'access-control-allow-methods': 'POST, GET, OPTIONS',
    'access-control-allow-headers': captcha ? 'content-type, x-studio-captcha' : 'content-type',
    'access-control-max-age': '86400', vary: 'Origin',
  } : {};
  const reply = (body, status, headers = {}) => new Response(JSON.stringify(body), {
    status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers },
  });

  function limited(path, ip, env) {
    const time = now();
    const stamp = new Date(time).toISOString().slice(0, 10);
    if (day.stamp !== stamp) day = { stamp, count: 0 };
    if (day.count >= Number(env.DAILY_LIMIT || 400)) return true;
    const key = path + '|' + ip;
    const hits = (buckets.get(key) || []).filter(at => time - at < 3600000);
    if (hits.length >= LIMITS[path]) { buckets.set(key, hits); return true; }
    hits.push(time);
    buckets.set(key, hits);
    day.count += 1;
    if (buckets.size > 5000) for (const [k, v] of buckets) if (!v.some(at => time - at < 3600000)) buckets.delete(k);
    return false;
  }

  async function complete(env, messages, maxTokens, signal) {
    const base = String(env.CLODEX_BASE_URL || 'https://clodex.xyz/v1').replace(/\/+$/, '');
    const send = async body => {
      const response = await fetchImpl(base + '/chat/completions', {
        method: 'POST',
        headers: { authorization: 'Bearer ' + env.CLODEX_API_KEY, 'content-type': 'application/json' },
        body: JSON.stringify(body), signal,
      });
      const data = await response.json().catch(() => ({}));
      return { status: response.status, data };
    };
    let first = await send({ model: env.GM_MODEL, messages, max_tokens: maxTokens, reasoning_effort: 'low', response_format: { type: 'json_object' } });
    if (first.status === 400) first = await send({ model: env.GM_MODEL, messages, max_completion_tokens: maxTokens });
    if (first.status !== 200) throw Object.assign(new Error('provider ' + first.status), { code: first.status });
    const content = first.data?.choices?.[0]?.message?.content;
    return { content, usage: first.data?.usage };
  }

  async function analyze(env, input, signal) {
    const lang = ['en', 'de', 'fr', 'es'].includes(input.lang) ? input.lang : 'ru';
    const { signals: observed, flow, locationMetrics } = input.brief ?? {};
    const focus = lang === 'ru' && Array.isArray(observed) && observed.length === 1 && typeof observed[0] === 'string' &&
      Object.hasOwn(guidedChecks, observed[0]) && !locationMetrics && flow?.traffic === 'some' ? observed[0] : null;
    // A broad category id (e.g. "repair") is ambiguous. Use the actual trade,
    // such as custom furniture, from the same catalogue as the review screen.
    const category = catalog.categories.find(item => item.id === input.brief?.category);
    const niche = category?.niches.find(item => item.id === input.brief.niche);
    const context = { ...input.brief, category: niche?.title ?? category?.title ?? input.brief?.category };
    const user = `<brief>${JSON.stringify(context)}</brief>`;
    const messages = [{ role: 'system', content: analyzeSystem({ catalog }, lang, { now: input.variants?.now }, focus) }, { role: 'user', content: user }];
    let last;
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const { content, usage } = await complete(env, messages, 1100, signal);
      try {
        let answer = extractJson(content);
        if (focus) {
          const { measure, compare } = guidedChecks[focus];
          if (typeof answer.headline !== 'string' || typeof answer.action !== 'string' ||
              answer.action.trim().length < 15 || !answer.headline.trim() || /[\d{}]/.test(answer.headline + answer.action)) {
            throw new Error('нужны вопрос и конкретное действие без чисел');
          }
          answer = { headline: answer.headline, reasons: [measure, answer.action, compare] };
        }
        const { result, problems } = cleanAnalyze(answer, input, catalog, { drop: attempt === 1 });
        if (!problems.length || attempt === 1) return { result, usage, retried: attempt > 0 };
        last = problems.join('; ');
      } catch (error) {
        last = error.message;
      }
      messages.push({ role: 'assistant', content: String(content ?? '') },
        { role: 'user', content: `Ответ не прошёл проверку: ${last}. Верни исправленный JSON целиком; не пиши числа или метки.` });
    }
    throw new Error('invalid answer: ' + last);
  }

  async function parse(env, input, signal) {
    const text = String(input.text ?? '').slice(0, 2000);
    if (!text.trim()) throw Object.assign(new Error('empty'), { code: 400 });
    const messages = [{ role: 'system', content: parseSystem({ catalog }) }, { role: 'user', content: `<brief>${text}</brief>` }];
    const { content, usage } = await complete(env, messages, 1200, signal);
    return { result: cleanParse(extractJson(content), catalog), usage };
  }

  return async function handle(request, env = {}, ip = '') {
    const started = now();
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, '') || '/';
    const origin = request.headers.get('origin') || '';
    // On the VPS, server.mjs builds the URL from the original Host header.
    const captcha = captchaForHost?.(url.hostname);
    const headers = cors(env, origin, captcha);
    const finish = (body, status, extra = {}) => {
      log(JSON.stringify({ at: new Date(started).toISOString(), path, status, ms: now() - started, model: env.GM_MODEL, ...extra }));
      return reply(body, status, headers);
    };

    if (request.method === 'OPTIONS') return new Response(null, { status: headers['access-control-allow-origin'] ? 204 : 403, headers });
    if (request.method === 'GET' && (path === '/health' || path === '/')) {
      return reply({ ok: true, configured: Boolean(env.CLODEX_API_KEY && env.GM_MODEL), model: env.GM_MODEL || null }, 200, headers);
    }
    if (request.method !== 'POST' || !LIMITS[path]) return finish({ error: 'not_found' }, 404);
    if (!headers['access-control-allow-origin']) return finish({ error: 'forbidden_origin' }, 403);
    if (!env.CLODEX_API_KEY || !env.GM_MODEL) return finish({ error: 'not_configured' }, 503);
    if (captcha) {
      try {
        captcha.requireToken(request);
        // Keep verification retries separate from the paid AI allowance.
        const windowStart = started - started % CAPTCHA_WINDOW;
        if (captchaWindow.start !== windowStart) captchaWindow = { start: windowStart, hits: 0, byIp: new Map() };
        const address = ip || 'unknown';
        const hits = captchaWindow.byIp.get(address) || 0;
        if (hits >= CAPTCHA_PER_IP || captchaWindow.hits >= CAPTCHA_TOTAL) {
          const retryAfter = Math.ceil((windowStart + CAPTCHA_WINDOW - started) / 1000);
          return reply({ code: 'captcha_rate_limited', error: 'Слишком много попыток проверки. Попробуйте позже.' }, 429,
            { ...headers, 'retry-after': String(retryAfter) });
        }
        captchaWindow.hits += 1;
        captchaWindow.byIp.set(address, hits + 1);
        await captcha.verify(request, request.signal);
      } catch (error) {
        if (error instanceof CaptchaError) return reply(error.body, error.status, headers);
        throw error;
      }
    }
    if (limited(path, ip || 'unknown', env)) return finish({ error: 'rate_limited' }, 429);

    const raw = await request.text();
    if (raw.length > BODY_LIMIT) return finish({ error: 'too_large' }, 413);
    let input;
    try { input = JSON.parse(raw); } catch { return finish({ error: 'bad_json' }, 400); }

    try {
      // Share the request deadline across provider and validation retries.
      const signal = AbortSignal.timeout(Number(env.TIMEOUT_MS || 25000));
      const { result, usage, retried } = path === '/analyze' ? await analyze(env, input, signal) : await parse(env, input, signal);
      return finish(result, 200, { usage, retried });
    } catch (error) {
      const status = error.code === 400 ? 400 : 502;
      return finish({ error: status === 400 ? 'bad_request' : 'unavailable' }, status, { reason: String(error.message).slice(0, 160) });
    }
  };
}
