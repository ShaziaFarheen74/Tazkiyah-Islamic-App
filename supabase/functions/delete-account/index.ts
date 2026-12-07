// Deletes the caller's account. Their encrypted backup and usage rows go with it (ON DELETE CASCADE).
import { createClient } from 'jsr:@supabase/supabase-js@2';
import { corsHeaders, json } from '../_shared/cors.ts';
import { publishableKey, secretKey } from '../_shared/keys.ts';

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  const auth = req.headers.get('Authorization');
  if (!auth) return json({ error: 'Not signed in' }, 401);

  const url = Deno.env.get('SUPABASE_URL')!;
  const asUser = createClient(url, publishableKey(), { global: { headers: { Authorization: auth } } });
  const { data: { user }, error } = await asUser.auth.getUser();
  if (error || !user) return json({ error: 'Not signed in' }, 401);

  const admin = createClient(url, secretKey(), { auth: { persistSession: false } });
  const del = await admin.auth.admin.deleteUser(user.id);
  if (del.error) { console.error('delete-account failed', del.error.status); return json({ error: 'Could not delete the account. Please try again.' }, 500); }
  return json({ ok: true });
});
