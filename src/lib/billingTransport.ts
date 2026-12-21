import { supabase } from './supabase'

const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined) ?? 'https://npvwdzszkucpberaebyq.supabase.co'
const key = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) ?? 'sb_publishable_b0Hqcof7Mb6ScexSqTPWVA_o2gpl0Dk'

export async function teamAuthLike<T>(action: string, payload: Record<string, unknown> = {}): Promise<T> {
  const { data: s } = await supabase.auth.getSession()
  const res = await fetch(`${url}/functions/v1/billing`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: key, Authorization: `Bearer ${s.session?.access_token ?? ''}` },
    body: JSON.stringify({ action, ...payload }),
  })
  const body = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(body.error ?? 'Não foi possível concluir agora.')
  return body as T
}
