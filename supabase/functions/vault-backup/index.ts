/**
 * vault-backup Edge Function (verify_jwt = true). See handler.ts for the contract.
 * Uses the service role only server-side, to call public.vault_backup(); it is never sent to clients.
 */
import { createClient } from 'jsr:@supabase/supabase-js@2';
import { createHandler, type RpcResult } from './handler.ts';
import { publishableKey, secretKey } from '../_shared/keys.ts';

const url = Deno.env.get('SUPABASE_URL')!;
const anonKey = publishableKey();
const admin = createClient(url, secretKey(), { auth: { persistSession: false, autoRefreshToken: false } });

Deno.serve(createHandler({
  getUserId: async authorization => {
    const asUser = createClient(url, anonKey, { global: { headers: { Authorization: authorization } }, auth: { persistSession: false, autoRefreshToken: false } });
    const { data: { user }, error } = await asUser.auth.getUser();
    return error || !user ? null : user.id;
  },
  rpc: async args => {
    const { data, error } = await admin.rpc('vault_backup', args);
    return error ? null : (data as RpcResult);
  },
  log: event => console.log(JSON.stringify(event)),
  now: () => Date.now(),
}));
