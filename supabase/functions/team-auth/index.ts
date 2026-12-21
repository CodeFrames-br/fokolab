// Edge Function team-auth (fokolab)
// signup: dono cria a conta (e-mail + senha) e o estúdio, já confirmado
// login: equipe entra com usuário + PIN de 4 dígitos (o PIN nunca é a senha real)
// change_pin (próprio) · create_member / reset_pin / set_status (dono)
import { createClient } from 'npm:@supabase/supabase-js@2.47.10'

const URL_ = Deno.env.get('SUPABASE_URL')!
const SERVICE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const ANON = Deno.env.get('SUPABASE_ANON_KEY')!
const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

const opts = { auth: { persistSession: false, autoRefreshToken: false } }
const admin = createClient(URL_, SERVICE, opts)
const USER_RE = /^[a-z0-9._-]{3,30}$/
const PIN_RE = /^\d{4}$/
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PLANS = ['conteudo', 'casamento', 'completo']
const norm = (u: unknown) => String(u ?? '').trim().toLowerCase()
const emailOf = (u: string) => `${u}@equipe.fokolab.com.br`

async function rpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  const { data, error } = await admin.rpc(fn, args)
  if (error) throw new Error(error.message)
  return data as T
}
async function signIn(email: string, password: string) {
  const c = createClient(URL_, ANON, opts)
  const { data, error } = await c.auth.signInWithPassword({ email, password })
  return error ? null : data.session
}
async function caller(req: Request) {
  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '')
  if (!token || token === ANON) return null
  const { data } = await admin.auth.getUser(token)
  return data.user ?? null
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return json({ error: 'Método não permitido.' }, 405)
  try {
    const body = await req.json()
    const action = String(body.action ?? '')

    if (action === 'signup') {
      const email = norm(body.email)
      const password = String(body.password ?? '')
      const name = String(body.full_name ?? '').trim()
      const studio = String(body.studio_name ?? '').trim()
      const plan = PLANS.includes(body.plan) ? body.plan : 'completo'
      if (!EMAIL_RE.test(email)) return json({ error: 'Confira o e-mail.' }, 400)
      if (password.length < 8) return json({ error: 'A senha precisa ter pelo menos 8 caracteres.' }, 400)
      if (name.length < 2 || studio.length < 2) return json({ error: 'Preencha seu nome e o nome do estúdio.' }, 400)
      const { data, error } = await admin.auth.admin.createUser({
        email, password, email_confirm: true, user_metadata: { full_name: name },
      })
      if (error || !data.user) {
        const msg = /already|registered|exists/i.test(error?.message ?? '') ? 'Já existe uma conta com esse e-mail. Entre com ela.' : 'Não foi possível criar a conta.'
        return json({ error: msg }, 400)
      }
      try {
        await rpc('create_studio', { p_owner: data.user.id, p_name: studio, p_plan: plan })
      } catch (e) {
        await admin.auth.admin.deleteUser(data.user.id)
        throw e
      }
      return json({ ok: true })
    }

    if (action === 'login') {
      const u = norm(body.username)
      const pin = String(body.pin ?? '')
      if (!USER_RE.test(u) || !PIN_RE.test(pin)) return json({ error: 'Usuário ou PIN incorretos.' }, 401)
      const chk = await rpc<{ email: string | null; password?: string; locked_until?: string }>('pin_login_check', { p_username: u, p_pin: pin })
      if (chk.locked_until) {
        const at = new Date(chk.locked_until).toLocaleTimeString('pt-BR', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit' })
        return json({ error: `Muitas tentativas erradas. Tente de novo às ${at}.` }, 429)
      }
      const session = chk.email && chk.password ? await signIn(chk.email, chk.password) : null
      await rpc('pin_login_result', { p_username: u, p_success: Boolean(session) })
      if (!session) return json({ error: 'Usuário ou PIN incorretos.' }, 401)
      return json({ access_token: session.access_token, refresh_token: session.refresh_token })
    }

    const me = await caller(req)
    if (!me) return json({ error: 'Sessão expirada. Entre de novo.' }, 401)

    if (action === 'change_pin') {
      const cur = String(body.current_pin ?? '')
      const pin = String(body.pin ?? '')
      if (!PIN_RE.test(pin)) return json({ error: 'O novo PIN precisa ter 4 números.' }, 400)
      const curPwd = await rpc<string>('pin_derive', { p_user: me.id, p_pin: cur })
      if (!PIN_RE.test(cur) || !(await signIn(me.email!, curPwd))) return json({ error: 'PIN atual incorreto.' }, 401)
      const pwd = await rpc<string>('pin_derive', { p_user: me.id, p_pin: pin })
      const up = await admin.auth.admin.updateUserById(me.id, { password: pwd })
      if (up.error) throw new Error(up.error.message)
      return json({ ok: true })
    }

    const org = await rpc<string | null>('member_admin_org', { p_user: me.id })
    if (!org) return json({ error: 'Só o dono do estúdio pode fazer isso.' }, 403)

    if (action === 'create_member') {
      const u = norm(body.username)
      const pin = String(body.pin ?? '')
      const name = String(body.full_name ?? '').trim() || u
      if (!USER_RE.test(u)) return json({ error: 'No usuário, use de 3 a 30 letras minúsculas, números, ponto ou hífen.' }, 400)
      if (!PIN_RE.test(pin)) return json({ error: 'O PIN precisa ter 4 números.' }, 400)
      const { data: o } = await admin.from('organizations').select('max_staff').eq('id', org).single()
      const { count } = await admin.from('organization_members').select('id', { count: 'exact', head: true })
        .eq('organization_id', org).eq('role', 'employee')
      if ((count ?? 0) >= (o?.max_staff ?? 2)) return json({ error: 'Limite de acessos da equipe atingido.' }, 400)
      const { data: taken } = await admin.from('profiles').select('id').eq('username', u).maybeSingle()
      if (taken) return json({ error: 'Esse usuário já existe. Escolha outro.' }, 400)
      const { data, error } = await admin.auth.admin.createUser({
        email: emailOf(u), email_confirm: true, password: crypto.randomUUID() + crypto.randomUUID(),
        user_metadata: { full_name: name, username: u },
      })
      if (error || !data.user) throw new Error(error?.message ?? 'Não foi possível criar o acesso.')
      const pwd = await rpc<string>('pin_derive', { p_user: data.user.id, p_pin: pin })
      const up = await admin.auth.admin.updateUserById(data.user.id, { password: pwd })
      const ins = await admin.from('organization_members').insert({ organization_id: org, user_id: data.user.id, role: 'employee' })
      if (up.error || ins.error) { await admin.auth.admin.deleteUser(data.user.id); throw new Error((up.error ?? ins.error)!.message) }
      return json({ ok: true, user_id: data.user.id })
    }

    if (action === 'reset_pin' || action === 'set_status' || action === 'remove_member') {
      const target = String(body.user_id ?? '')
      if (target === me.id) return json({ error: 'Isso não vale para o seu próprio acesso.' }, 400)
      const { data: m } = await admin.from('organization_members').select('user_id').eq('organization_id', org).eq('user_id', target).maybeSingle()
      if (!m) return json({ error: 'Pessoa não encontrada na equipe.' }, 404)
      if (action === 'reset_pin') {
        const pin = String(body.pin ?? '')
        if (!PIN_RE.test(pin)) return json({ error: 'O PIN precisa ter 4 números.' }, 400)
        const pwd = await rpc<string>('pin_derive', { p_user: target, p_pin: pin })
        const up = await admin.auth.admin.updateUserById(target, { password: pwd })
        if (up.error) throw new Error(up.error.message)
      } else if (action === 'set_status') {
        const status = body.status === 'disabled' ? 'disabled' : 'active'
        const { error } = await admin.from('organization_members').update({ status }).eq('organization_id', org).eq('user_id', target)
        if (error) throw new Error(error.message)
      } else {
        const { error } = await admin.auth.admin.deleteUser(target)
        if (error) throw new Error(error.message)
      }
      return json({ ok: true })
    }

    return json({ error: 'Ação desconhecida.' }, 400)
  } catch (e) {
    return json({ error: (e as Error).message }, 500)
  }
})
