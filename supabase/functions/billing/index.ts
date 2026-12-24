// fokolab · billing — camada de pagamentos (Asaas)
// Publicada, mas só cria cobranças depois que ASAAS_API_KEY, ASAAS_WEBHOOK_TOKEN e BILLING_ENABLED=true
// forem cadastrados nos segredos da função. Ver docs/ASAAS.md.
//
// Ações (POST com JSON, usuário autenticado como DONO do estúdio):
//   checkout   { period: 'mensal'|'anual', extras, billingType, cpfCnpj }  → cria cliente + assinatura e devolve o link de pagamento do Asaas
//   status     {}                                      → assinatura atual e histórico de cobranças
//   change     { period, extras }                      → altera período/valor da assinatura (cobranças futuras)
//   cancel     {}                                      → cancela a assinatura no Asaas
// Webhook (POST do Asaas com header asaas-access-token): ?webhook=1
//
// Regras de segurança:
//  * valores SEMPRE calculados aqui (PRICES); nada monetário vem do navegador;
//  * credenciais só em variáveis de ambiente da função (nunca no front);
//  * cartão é pago na página segura do Asaas (invoiceUrl): nenhum dado de cartão passa por aqui;
//  * webhook validado pelo token e processado de forma idempotente (billing_events);
//  * BILLING_ENABLED precisa ser 'true' para criar cobranças. Em desenvolvimento use ASAAS_ENV=sandbox.
import { createClient } from 'npm:@supabase/supabase-js@2.47.10'

const ENV = (Deno.env.get('ASAAS_ENV') ?? 'sandbox') === 'production' ? 'production' : 'sandbox'
const API = ENV === 'production' ? 'https://api.asaas.com/v3' : 'https://api-sandbox.asaas.com/v3'
const KEY = Deno.env.get('ASAAS_API_KEY') ?? ''
const HOOK_TOKEN = Deno.env.get('ASAAS_WEBHOOK_TOKEN') ?? ''
const ENABLED = Deno.env.get('BILLING_ENABLED') === 'true'
const SITE = Deno.env.get('PUBLIC_SITE_URL') ?? 'https://fokolab.com.br'

// Espelho de src/config/commercial.ts. Altere os dois juntos.
// Plano único: tudo incluído. Mensal ou anual; acessos de equipe cobrados à parte.
const PLAN_ID = 'completo'
const MONTHLY_CENTS = 8990
const ANNUAL_CENTS = 79990
const SEAT_CENTS = 1990
const SEAT_MAX = 2
const BILLING_TYPES = ['CREDIT_CARD', 'PIX', 'BOLETO', 'UNDEFINED']

const cors = { 'Access-Control-Allow-Origin': SITE, 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' }
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...cors, 'Content-Type': 'application/json' } })
const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } })

const clampSeats = (n: unknown) => Math.max(0, Math.min(SEAT_MAX, Math.floor(Number(n) || 0)))
const price = (period: string, extras: number) => (period === 'anual' ? ANNUAL_CENTS + clampSeats(extras) * SEAT_CENTS * 12 : MONTHLY_CENTS + clampSeats(extras) * SEAT_CENTS)
const toReais = (c: number) => Math.round(c) / 100

async function asaas<T = Record<string, unknown>>(path: string, init: RequestInit = {}): Promise<T> {
  if (!KEY) throw new Error('Asaas não configurado.')
  const r = await fetch(API + path, { ...init, headers: { 'Content-Type': 'application/json', 'User-Agent': 'fokolab', access_token: KEY, ...(init.headers ?? {}) } })
  const body = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error((body as { errors?: { description: string }[] }).errors?.[0]?.description ?? `Asaas ${r.status}`)
  return body as T
}

function safeEqual(a: string, b: string) {
  if (!a || !b || a.length !== b.length) return false
  let x = 0
  for (let i = 0; i < a.length; i++) x |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return x === 0
}

async function ownerOrg(req: Request) {
  const jwt = (req.headers.get('Authorization') ?? '').replace('Bearer ', '')
  const { data } = await admin.auth.getUser(jwt)
  if (!data.user) throw Object.assign(new Error('Entre na sua conta.'), { status: 401 })
  const { data: m } = await admin.from('organization_members').select('organization_id, role, status').eq('user_id', data.user.id).eq('role', 'admin').eq('status', 'active').maybeSingle()
  if (!m) throw Object.assign(new Error('Só o dono do estúdio pode contratar.'), { status: 403 })
  return { user: data.user, orgId: m.organization_id as string }
}

/* ───────── Webhook ───────── */
const ACCESS_BY_EVENT: Record<string, { sub?: string; access?: string }> = {
  PAYMENT_CONFIRMED: { sub: 'active', access: 'active' },
  PAYMENT_RECEIVED: { sub: 'active', access: 'active' },
  PAYMENT_OVERDUE: { sub: 'overdue', access: 'past_due' },
  SUBSCRIPTION_INACTIVATED: { sub: 'inactive', access: 'suspended' },
  SUBSCRIPTION_DELETED: { sub: 'canceled', access: 'canceled' },
}

async function webhook(req: Request) {
  if (!safeEqual(req.headers.get('asaas-access-token') ?? '', HOOK_TOKEN)) return new Response('forbidden', { status: 403 })
  const ev = await req.json().catch(() => null) as { id?: string; event?: string; payment?: Record<string, unknown>; subscription?: Record<string, unknown> } | null
  if (!ev?.id || !ev.event) return new Response('ok') // nada a fazer, mas responde 200 para não travar a fila
  const { error: dup } = await admin.from('billing_events').insert({ id: ev.id, env: ENV, event: ev.event, payload: ev })
  if (dup) return new Response('ok') // já recebido: idempotência
  try {
    const subId = String(ev.payment?.subscription ?? ev.subscription?.id ?? '')
    const { data: sub } = subId ? await admin.from('subscriptions').select('id, organization_id').eq('asaas_subscription_id', subId).maybeSingle() : { data: null }
    if (ev.payment && sub) {
      const p = ev.payment
      await admin.from('billing_payments').upsert({
        asaas_payment_id: String(p.id), organization_id: sub.organization_id, subscription_id: sub.id,
        value_cents: Math.round(Number(p.value ?? 0) * 100), status: String(p.status ?? ''), billing_type: String(p.billingType ?? ''),
        due_date: p.dueDate ?? null, payment_date: p.paymentDate ?? p.clientPaymentDate ?? null, invoice_url: p.invoiceUrl ?? null, updated_at: new Date().toISOString(),
      })
    }
    const map = ACCESS_BY_EVENT[ev.event]
    if (map && sub) {
      if (map.sub) await admin.from('subscriptions').update({ status: map.sub, ...(map.sub === 'canceled' ? { canceled_at: new Date().toISOString() } : {}) }).eq('id', sub.id)
      if (map.access) await admin.from('organizations').update({ access_status: map.access }).eq('id', sub.organization_id)
    }
    await admin.from('billing_events').update({ processed_at: new Date().toISOString() }).eq('id', ev.id)
  } catch (e) {
    await admin.from('billing_events').update({ error: String((e as Error).message).slice(0, 500) }).eq('id', ev.id)
  }
  return new Response('ok')
}

/* ───────── Ações do dono ───────── */
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (new URL(req.url).searchParams.get('webhook') === '1') return webhook(req)
  try {
    const { orgId, user } = await ownerOrg(req)
    const body = await req.json().catch(() => ({})) as Record<string, unknown>
    const action = String(body.action ?? '')

    if (action === 'status') {
      const { data: sub } = await admin.from('subscriptions').select('*').eq('organization_id', orgId).order('created_at', { ascending: false }).limit(1).maybeSingle()
      const { data: payments } = await admin.from('billing_payments').select('*').eq('organization_id', orgId).order('due_date', { ascending: false }).limit(24)
      return json({ env: ENV, enabled: ENABLED, subscription: sub, payments })
    }

    if (!ENABLED) return json({ error: 'A contratação online ainda não está disponível.' }, 503)

    const plan = PLAN_ID
    const period = body.period === 'anual' ? 'anual' : 'mensal'
    const cycle = period === 'anual' ? 'YEARLY' : 'MONTHLY'
    const extras = clampSeats(body.extras)
    const value = price(period, extras)
    const description = `fokolab ${period}${extras ? ` + ${extras} acesso(s) de equipe` : ''}`

    if (action === 'checkout') {
      const billingType = BILLING_TYPES.includes(String(body.billingType)) ? String(body.billingType) : 'UNDEFINED'
      const cpfCnpj = String(body.cpfCnpj ?? '').replace(/\D/g, '')
      if (cpfCnpj.length !== 11 && cpfCnpj.length !== 14) return json({ error: 'Informe um CPF ou CNPJ válido.' }, 400)
      const { data: open } = await admin.from('subscriptions').select('id, status').eq('organization_id', orgId).in('status', ['pending', 'active', 'overdue']).maybeSingle()
      if (open?.status === 'pending') {
        // Assinatura criada e ainda não paga: devolve o mesmo link de pagamento em vez de criar outra.
        const { data: p } = await admin.from('billing_payments').select('invoice_url').eq('subscription_id', open.id).order('due_date', { ascending: true }).limit(1).maybeSingle()
        if (p?.invoice_url) return json({ paymentUrl: p.invoice_url, value_cents: value })
      }
      if (open) return json({ error: 'Este estúdio já tem uma assinatura em andamento.' }, 409)
      let { data: cust } = await admin.from('billing_customers').select('asaas_customer_id').eq('organization_id', orgId).eq('env', ENV).maybeSingle()
      if (!cust) {
        const { data: org } = await admin.from('organizations').select('name').eq('id', orgId).single()
        const c = await asaas<{ id: string }>('/customers', { method: 'POST', body: JSON.stringify({ name: org?.name ?? user.email, email: user.email, cpfCnpj, externalReference: orgId }) })
        await admin.from('billing_customers').insert({ organization_id: orgId, env: ENV, asaas_customer_id: c.id })
        cust = { asaas_customer_id: c.id }
      }
      const nextDueDate = new Date(Date.now() + 864e5).toISOString().slice(0, 10)
      const s = await asaas<{ id: string }>('/subscriptions', { method: 'POST', body: JSON.stringify({ customer: cust.asaas_customer_id, billingType, value: toReais(value), nextDueDate, cycle, description, externalReference: orgId }) })
      const { data: row } = await admin.from('subscriptions').insert({ organization_id: orgId, env: ENV, asaas_subscription_id: s.id, plan, extras, value_cents: value, billing_type: billingType, cycle, status: 'pending', next_due_date: nextDueDate }).select().single()
      const pays = await asaas<{ data: { id: string; invoiceUrl: string; value: number; status: string; dueDate: string }[] }>(`/subscriptions/${s.id}/payments`)
      const first = pays.data?.[0]
      if (first && row) await admin.from('billing_payments').upsert({ asaas_payment_id: first.id, organization_id: orgId, subscription_id: row.id, value_cents: Math.round(first.value * 100), status: first.status, billing_type: billingType, due_date: first.dueDate, invoice_url: first.invoiceUrl })
      return json({ paymentUrl: first?.invoiceUrl ?? null, value_cents: value })
    }

    const { data: sub } = await admin.from('subscriptions').select('*').eq('organization_id', orgId).in('status', ['pending', 'active', 'overdue']).maybeSingle()
    if (!sub) return json({ error: 'Nenhuma assinatura ativa.' }, 404)

    if (action === 'change') {
      await asaas(`/subscriptions/${sub.asaas_subscription_id}`, { method: 'POST', body: JSON.stringify({ value: toReais(value), description, updatePendingPayments: true }) })
      await asaas(`/subscriptions/${sub.asaas_subscription_id}`, { method: 'POST', body: JSON.stringify({ cycle }) })
      await admin.from('subscriptions').update({ extras, cycle, value_cents: value }).eq('id', sub.id)
      return json({ ok: true, value_cents: value })
    }
    if (action === 'cancel') {
      await asaas(`/subscriptions/${sub.asaas_subscription_id}`, { method: 'DELETE' })
      await admin.from('subscriptions').update({ status: 'canceled', canceled_at: new Date().toISOString() }).eq('id', sub.id)
      return json({ ok: true })
    }
    return json({ error: 'Ação inválida.' }, 400)
  } catch (e) {
    const err = e as Error & { status?: number }
    return json({ error: err.message }, err.status ?? 500)
  }
})
