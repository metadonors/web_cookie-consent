// Registro dei consensi: riceve le scelte inviate da consent.js e le conserva come prova (GDPR art. 7.1).
// Uso in un sito Astro, src/pages/api/consent.ts:
//
//   import { createConsentHandler } from '@metadonors/consent/server';
//   import { CONSENT_LOG_URL, CONSENT_LOG_TOKEN } from 'astro:env/server';
//   export const prerender = false;
//   const handler = createConsentHandler({ site: 'metadonors.it', sinkUrl: CONSENT_LOG_URL, sinkToken: CONSENT_LOG_TOKEN });
//   export const POST = handler;
//   export const OPTIONS = handler;
//
// Cosa si salva: ID anonimo del consenso, scelte, versione del banner, azione, pagina, data,
// IP troncato (ultimo blocco a zero) e user agent. Nessun dato che identifichi la persona.
// Destinazione: sinkUrl (POST JSON, es. webhook n8n verso un database); se manca, una riga JSON
// nei log della funzione Vercel, che però non sono un archivio durevole.

const ID = /^[0-9a-f-]{8,40}$/i;
const ACTIONS = ['accept', 'reject', 'save', 'close'];
const MAX_BODY = 2000;

/** @param {string | null | undefined} ip */
function truncateIp(ip) {
  if (!ip) return '';
  if (ip.startsWith('::ffff:')) ip = ip.slice(7);
  if (ip.includes(':')) return ip.split(':').filter(Boolean).slice(0, 3).join(':') + '::';
  const p = ip.split('.');
  return p.length === 4 ? `${p[0]}.${p[1]}.${p[2]}.0` : '';
}

/**
 * @param {{ site: string, sinkUrl?: string, sinkToken?: string, allowedOrigins?: string[] }} opts
 *   allowedOrigins: origini di altri siti (es. la community su Circle) che possono scrivere qui.
 */
export function createConsentHandler(opts) {
  const allowed = opts.allowedOrigins ?? [];

  /** @param {{ request: Request, clientAddress?: string }} ctx */
  return async function handler(ctx) {
    const { request } = ctx;
    const origin = request.headers.get('origin') ?? '';
    const cors = allowed.includes(origin)
      ? { 'access-control-allow-origin': origin, 'access-control-allow-methods': 'POST', 'access-control-allow-headers': 'content-type', vary: 'origin' }
      : {};

    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (request.method !== 'POST') return new Response(null, { status: 405, headers: cors });

    const raw = await request.text();
    if (raw.length > MAX_BODY) return new Response(null, { status: 413, headers: cors });
    let b;
    try {
      b = JSON.parse(raw);
    } catch {
      return new Response(null, { status: 400, headers: cors });
    }
    const bit = (/** @type {unknown} */ x) => (x === 1 || x === 0 ? x : null);
    if (!b || !ID.test(String(b.id)) || !ACTIONS.includes(b.action) || bit(b.a) === null || bit(b.m) === null) {
      return new Response(null, { status: 400, headers: cors });
    }

    let ip = ctx.clientAddress;
    if (!ip) ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
    const record = {
      ts: new Date().toISOString(),
      site: opts.site,
      origin: origin || null,
      id: String(b.id),
      version: String(b.v ?? '').slice(0, 40),
      action: b.action,
      preferences: bit(b.p) ?? 0,
      analytics: b.a,
      marketing: b.m,
      url: String(b.url ?? '').slice(0, 300),
      ip: truncateIp(ip),
      ua: (request.headers.get('user-agent') ?? '').slice(0, 300),
    };

    if (opts.sinkUrl) {
      try {
        const res = await fetch(opts.sinkUrl, {
          method: 'POST',
          headers: { 'content-type': 'application/json', ...(opts.sinkToken ? { authorization: `Bearer ${opts.sinkToken}` } : {}) },
          body: JSON.stringify(record),
          signal: AbortSignal.timeout(5000),
        });
        if (!res.ok) console.error('consent: sink HTTP', res.status, JSON.stringify(record));
      } catch (e) {
        console.error('consent: sink non raggiungibile', String(e), JSON.stringify(record));
      }
    } else {
      console.log('consent', JSON.stringify(record));
    }
    return new Response(null, { status: 204, headers: cors });
  };
}
