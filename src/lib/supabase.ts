import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL ?? 'https://npvwdzszkucpberaebyq.supabase.co'
// Chave pública (publishable): pode ficar no navegador; o acesso é protegido pelas regras do banco (RLS).
const key = import.meta.env.VITE_SUPABASE_ANON_KEY ?? 'sb_publishable_b0Hqcof7Mb6ScexSqTPWVA_o2gpl0Dk'

export const supabase = createClient(url, key, {
  auth: { persistSession: true, autoRefreshToken: true, storageKey: 'fokolab-auth' },
})

export async function teamAuth<T = Record<string, unknown>>(action: string, payload: Record<string, unknown> = {}): Promise<T> {
  const { data: s } = await supabase.auth.getSession()
  const res = await fetch(`${url}/functions/v1/team-auth`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: key, Authorization: `Bearer ${s.session?.access_token ?? key}` },
    body: JSON.stringify({ action, ...payload }),
  })
  const body = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(body.error ?? 'Algo deu errado. Tente de novo.')
  return body as T
}
