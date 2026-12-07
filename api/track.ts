/**
 * Vercel Function: receives usage counts from the app and stores them in Supabase.
 *
 * Adds where the request came from (country, region, city) from Vercel's own location headers,
 * and a rough device name from the user agent. The IP address itself is never stored.
 * Needs three environment variables on Vercel: EXPO_PUBLIC_SUPABASE_URL,
 * EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY and USAGE_INGEST_KEY (matches private.settings in the database).
 */

const MAX_BODY = 32_000;

function header(req: Request, name: string): string | null {
  const v = req.headers.get(name);
  if (!v) return null;
  try { return decodeURIComponent(v); } catch { return v; }
}

export function deviceFrom(ua: string): string {
  if (/iPhone/i.test(ua)) return 'iPhone';
  if (/iPad/i.test(ua)) return 'iPad';
  if (/Android/i.test(ua)) return /Mobile/i.test(ua) ? 'Android phone' : 'Android tablet';
  if (/Macintosh|Mac OS X/i.test(ua)) return 'Mac';
  if (/Windows/i.test(ua)) return 'Windows';
  if (/CrOS/i.test(ua)) return 'Chromebook';
  if (/Linux/i.test(ua)) return 'Linux';
  return 'Other';
}

/** The phone apps say which platform they run on; their user agent is a networking library, not a browser. */
const appDevice = (platform: unknown) => (platform === 'ios' ? 'iPhone app' : platform === 'android' ? 'Android app' : null);

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

export async function POST(req: Request): Promise<Response> {
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
  const anon = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
  const key = process.env.USAGE_INGEST_KEY;
  if (!url || !anon || !key) return json(503, { error: 'not configured' });

  const text = await req.text();
  if (text.length > MAX_BODY) return json(413, { error: 'too large' });
  let body: { install?: Record<string, unknown>; events?: unknown };
  try { body = JSON.parse(text); } catch { return json(400, { error: 'bad json' }); }
  const install = body.install ?? {};
  if (typeof install.id !== 'string' || !UUID.test(install.id)) return json(400, { error: 'bad install' });
  const events = (Array.isArray(body.events) ? body.events : [])
    .filter((e): e is Record<string, unknown> => !!e && typeof e === 'object' && typeof (e as any).name === 'string')
    .slice(0, 100)
    .map(e => ({
      name: String(e.name).slice(0, 40),
      screen: typeof e.screen === 'string' ? e.screen.slice(0, 80) : null,
      at: typeof e.at === 'string' && !Number.isNaN(Date.parse(e.at)) ? e.at : new Date().toISOString(),
    }));
  if (!events.length) return json(200, { stored: 0 });

  const geo = {
    country: header(req, 'x-vercel-ip-country'),
    region: header(req, 'x-vercel-ip-country-region'),
    city: header(req, 'x-vercel-ip-city'),
    device: appDevice(install.platform) ?? deviceFrom(req.headers.get('user-agent') ?? ''),
  };
  const res = await fetch(`${url}/rest/v1/rpc/ingest_usage`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', apikey: anon, authorization: `Bearer ${anon}` },
    body: JSON.stringify({ p_key: key, p_install: { id: install.id, name: install.name, platform: install.platform, appVersion: install.appVersion }, p_events: events, p_geo: geo }),
  });
  if (!res.ok) return json(502, { error: 'store failed' });
  return json(200, { stored: await res.json() });
}
