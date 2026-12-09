/**
 * vault-backup — create, read, update and delete the end-to-end encrypted backup.
 * Pure request handling with injected dependencies, so it is unit-tested without Deno or a network.
 *
 * Request:  POST { action: 'head'|'get'|'put'|'delete', lookup_id, auth_token, ciphertext?, expected_version? }
 *           Authorization: Bearer <Supabase access token>  (an anonymous session is enough)
 * The caller's JWT is verified twice: by the platform (verify_jwt) and here with auth.getUser().
 * The user id from the token is used only for rate limiting; it is never taken from the request body.
 * auth_token is hashed here (SHA-256) and only the hash reaches the database. Bodies are never logged.
 */
export const MAX_CIPHERTEXT = 8 * 1024 * 1024;
const MAX_BODY = MAX_CIPHERTEXT + 4096;

export type RpcResult = { status: 'ok' | 'not_found' | 'conflict' | 'rate_limited' | 'invalid'; [k: string]: unknown };
export type Deps = {
  getUserId: (authorization: string) => Promise<string | null>;
  rpc: (args: { p_action: string; p_user: string; p_lookup: string; p_auth_hash: string; p_ciphertext: string | null; p_expected_version: number | null }) => Promise<RpcResult | null>;
  log: (event: Record<string, unknown>) => void;
  now: () => number;
};

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...extra } });

export async function sha256Hex(s: string): Promise<string> {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return Array.from(new Uint8Array(d), b => b.toString(16).padStart(2, '0')).join('');
}
const sizeBand = (n: number) => (n < 64 * 1024 ? '<64K' : n < 1024 * 1024 ? '<1M' : '>=1M');

export function createHandler(deps: Deps) {
  return async (req: Request): Promise<Response> => {
    if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
    if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);
    const started = deps.now();
    const done = (res: Response, action = '-', size = 0) => { deps.log({ event: 'vault_backup', action, status: res.status, ms: deps.now() - started, size: sizeBand(size) }); return res; };

    const authorization = req.headers.get('Authorization') ?? '';
    if (!/^Bearer\s+\S+$/.test(authorization)) return done(json({ error: 'unauthorized' }, 401));
    const declared = Number(req.headers.get('Content-Length') ?? '0');
    if (declared > MAX_BODY) return done(json({ error: 'too_large' }, 413));

    let userId: string | null = null;
    try { userId = await deps.getUserId(authorization); } catch { userId = null; }
    if (!userId) return done(json({ error: 'unauthorized' }, 401));

    let text: string;
    try { text = await req.text(); } catch { return done(json({ error: 'bad_request' }, 400)); }
    if (text.length > MAX_BODY) return done(json({ error: 'too_large' }, 413));
    let body: any;
    try { body = JSON.parse(text); } catch { return done(json({ error: 'bad_request' }, 400)); }

    const action = body?.action;
    if (!['head', 'get', 'put', 'delete'].includes(action)) return done(json({ error: 'bad_request' }, 400));
    const lookup = body.lookup_id, token = body.auth_token;
    if (typeof lookup !== 'string' || !/^[0-9a-f]{64}$/.test(lookup)) return done(json({ error: 'bad_request' }, 400), action);
    if (typeof token !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(token)) return done(json({ error: 'bad_request' }, 400), action);
    const ev = body.expected_version;
    if (ev !== undefined && ev !== null && !(Number.isSafeInteger(ev) && ev >= 0)) return done(json({ error: 'bad_request' }, 400), action);
    let ciphertext: string | null = null;
    if (action === 'put') {
      ciphertext = body.ciphertext;
      if (typeof ciphertext !== 'string' || !/^v1\.[A-Za-z0-9+/=]+\.[A-Za-z0-9+/=]+$/.test(ciphertext)) return done(json({ error: 'bad_request' }, 400), action);
      if (ciphertext.length > MAX_CIPHERTEXT) return done(json({ error: 'too_large' }, 413), action);
    }

    let r: RpcResult | null = null;
    try {
      r = await deps.rpc({ p_action: action, p_user: userId, p_lookup: lookup, p_auth_hash: await sha256Hex(token), p_ciphertext: ciphertext, p_expected_version: ev ?? null });
    } catch { r = null; }
    const size = ciphertext?.length ?? (typeof r?.ciphertext === 'string' ? (r.ciphertext as string).length : 0);
    if (!r) return done(json({ error: 'unavailable' }, 503), action, size);

    switch (r.status) {
      case 'ok': return done(json(r), action, size);
      case 'not_found': return done(json({ status: 'not_found' }, 404), action);
      case 'conflict': return done(json({ status: 'conflict', version: r.version ?? null, updated_at: r.updated_at ?? null }, 409), action, size);
      case 'rate_limited': {
        const retry = Number(r.retry_after) > 0 ? String(r.retry_after) : '600';
        return done(json({ status: 'rate_limited', retry_after: Number(retry) }, 429, { 'Retry-After': retry }), action);
      }
      case 'invalid': return done(json({ error: 'bad_request' }, 400), action, size);
      default: return done(json({ error: 'unavailable' }, 503), action, size);
    }
  };
}
